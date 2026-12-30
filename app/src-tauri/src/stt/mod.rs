//! Speech to text with TinyASR, on this computer: audio never leaves it.
//!
//! `stt_transcribe` records the microphone and lasts as long as the session,
//! sending the text as it is heard. `stt_stop` ends it, and it then returns the
//! final text. Only one session records at a time: a new one stops the previous.
//!
//! The models of a language are downloaded the first time it is used.

mod models;
mod recorder;
mod transcript;

use recorder::Recorder;
use serde::Serialize;
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::RecvTimeoutError;
use std::sync::{Arc, Mutex, MutexGuard};
use std::time::{Duration, Instant};
use tauri::ipc::Channel;
use tauri::{AppHandle, Manager, State};
use transcript::Transcript;

/// A forgotten session does not record forever
const MAX_DURATION: Duration = Duration::from_secs(120);

#[derive(Clone, Serialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum SttEvent {
    /// The models are downloading, `progress` from 0 to 1
    Downloading { progress: f32 },
    /// The microphone is recording
    Listening,
    /// `text` is everything heard so far, and `committed` the part which is final
    Text { text: String, committed: String },
}

/// The stop flag of each session
#[derive(Default)]
pub struct SttState(Mutex<HashMap<String, Arc<AtomicBool>>>);

impl SttState {
    fn sessions(&self) -> MutexGuard<'_, HashMap<String, Arc<AtomicBool>>> {
        self.0.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
    }

    /// Registers a session, stopping the other ones
    fn begin(&self, id: &str) -> Arc<AtomicBool> {
        let mut sessions = self.sessions();
        let stop = sessions.entry(id.to_owned()).or_default().clone();
        for (other, flag) in sessions.iter() {
            if other != id {
                flag.store(true, Ordering::Relaxed);
            }
        }
        stop
    }

    /// Also works if the session did not begin yet
    fn stop(&self, id: &str) {
        self.sessions().entry(id.to_owned()).or_default().store(true, Ordering::Relaxed);
    }

    pub fn stop_all(&self) {
        for flag in self.sessions().values() {
            flag.store(true, Ordering::Relaxed);
        }
    }
}

#[tauri::command]
pub async fn stt_transcribe(
    app: AppHandle,
    state: State<'_, SttState>,
    session_id: String,
    language: String,
    on_event: Channel<SttEvent>,
) -> Result<String, String> {
    let stop = state.begin(&session_id);
    let result = run(&app, &language, stop, on_event).await;
    state.sessions().remove(&session_id);
    result
}

#[tauri::command]
pub fn stt_stop(state: State<'_, SttState>, session_id: String) {
    state.stop(&session_id);
}

#[tauri::command]
pub fn stt_stop_all(state: State<'_, SttState>) {
    state.stop_all();
}

async fn run(
    app: &AppHandle,
    language: &str,
    stop: Arc<AtomicBool>,
    events: Channel<SttEvent>,
) -> Result<String, String> {
    let (language, pack) = models::recognizer_for(language);
    let directory = app.path().app_data_dir().map_err(|e| e.to_string())?.join("stt");

    let files = [pack, &models::VAD];
    let missing: Vec<_> = files.into_iter().filter(|file| !file.path(&directory).exists()).collect();
    let total: u64 = missing.iter().map(|file| file.size).sum();
    let (mut received, mut percent) = (0, None);
    for file in missing {
        let downloaded = file
            .download(&directory, &stop, |bytes| {
                received += bytes;
                let now = received * 100 / total;
                if percent != Some(now) {
                    percent = Some(now);
                    let _ = events.send(SttEvent::Downloading { progress: now as f32 / 100.0 });
                }
            })
            .await?;
        if !downloaded {
            return Ok(String::new());
        }
    }

    let asr: PathBuf = pack.path(&directory);
    let vad = models::VAD.path(&directory);
    tauri::async_runtime::spawn_blocking(move || transcribe(&asr, &vad, &language, &stop, &events))
        .await
        .map_err(|e| e.to_string())?
}

/// Records and recognizes until `stop` is set. Blocking.
fn transcribe(
    asr: &Path,
    vad: &Path,
    language: &str,
    stop: &AtomicBool,
    events: &Channel<SttEvent>,
) -> Result<String, String> {
    if stop.load(Ordering::Relaxed) {
        return Ok(String::new());
    }

    // Records while the models load, so that the first words are not lost
    let mut recorder = Recorder::start()?;
    let _ = events.send(SttEvent::Listening);
    let started = Instant::now();

    let mut models = tinyasr::Models::load_file(asr, vad).map_err(str::to_owned)?;
    models.set_threads(2);
    let mut session = tinyasr::Session::new(&models, language, Default::default())?;

    let mut transcript = Transcript::default();
    let send = |transcript: &mut Transcript, heard| {
        if transcript.apply(heard) {
            let _ = events.send(SttEvent::Text { text: transcript.text(), committed: transcript.committed() });
        }
    };

    let mut recorded = false;
    let mut stopped = false;
    loop {
        if !stopped && (stop.load(Ordering::Relaxed) || started.elapsed() >= MAX_DURATION) {
            stopped = true;
            // What was recorded before is still recognized
            recorder.stop();
        }
        match recorder.samples.recv_timeout(Duration::from_millis(50)) {
            Ok(samples) => {
                recorded = true;
                send(&mut transcript, session.push(&samples));
            }
            Err(RecvTimeoutError::Timeout) => {}
            Err(RecvTimeoutError::Disconnected) => break,
        }
    }

    if !recorded && !stopped {
        return Err("Cannot record: is a microphone connected?".to_string());
    }
    send(&mut transcript, session.finish());
    Ok(transcript.text())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_session_stops_the_other_ones() {
        let state = SttState::default();
        let first = state.begin("first");
        let second = state.begin("second");
        assert!(first.load(Ordering::Relaxed));
        assert!(!second.load(Ordering::Relaxed));
    }

    #[test]
    fn a_session_stopped_before_it_began_stays_stopped() {
        let state = SttState::default();
        state.stop("early");
        assert!(state.begin("early").load(Ordering::Relaxed));
    }
}
