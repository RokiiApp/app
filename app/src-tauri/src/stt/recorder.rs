//! The microphone, read from the recording command of the desktop: no audio
//! library to build against.

use std::io::{ErrorKind, Read};
use std::process::{Child, Command, Stdio};
use std::sync::mpsc;

/// Commands writing mono 16 kHz f32 samples to stdout, the preferred first
const COMMANDS: &[(&str, &[&str])] = &[
    ("parec", &["--raw", "--rate=16000", "--channels=1", "--format=float32le", "--latency-msec=100"]),
    ("arecord", &["-q", "-t", "raw", "-f", "FLOAT_LE", "-r", "16000", "-c", "1", "--buffer-time=200000"]),
    ("pw-record", &["--rate=16000", "--channels=1", "--format=f32", "-"]),
];

pub struct Recorder {
    child: Child,
    /// Closed once the recording command ends
    pub samples: mpsc::Receiver<Vec<f32>>,
}

impl Recorder {
    pub fn start() -> Result<Recorder, String> {
        for (program, args) in COMMANDS {
            let spawned = Command::new(program)
                .args(*args)
                .stdin(Stdio::null())
                .stdout(Stdio::piped())
                .stderr(Stdio::inherit())
                .spawn();

            let mut child = match spawned {
                Ok(child) => child,
                Err(error) if error.kind() == ErrorKind::NotFound => continue,
                Err(error) => return Err(format!("Cannot record with {program}: {error}")),
            };

            let stdout = child.stdout.take().ok_or("Recorder without output")?;
            let (sender, samples) = mpsc::channel();
            std::thread::spawn(move || read_samples(stdout, sender));
            return Ok(Recorder { child, samples });
        }

        Err("No recording command found: install alsa-utils".to_string())
    }

    /// Stops recording. The samples already read can still be received.
    pub fn stop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

impl Drop for Recorder {
    fn drop(&mut self) {
        self.stop();
    }
}

fn read_samples(mut source: impl Read, sender: mpsc::Sender<Vec<f32>>) {
    let mut buffer = [0u8; 6400];
    // A read may end in the middle of a sample
    let mut length = 0;
    while let Ok(read @ 1..) = source.read(&mut buffer[length..]) {
        length += read;
        let whole = length - length % 4;
        let samples = buffer[..whole]
            .chunks_exact(4)
            .map(|bytes| f32::from_le_bytes([bytes[0], bytes[1], bytes[2], bytes[3]]))
            .collect();
        if sender.send(samples).is_err() {
            return;
        }
        buffer.copy_within(whole..length, 0);
        length -= whole;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn samples_split_between_reads_are_kept_whole() {
        let bytes: Vec<u8> = [0.5f32, -0.25].iter().flat_map(|s| s.to_le_bytes()).collect();
        let (sender, receiver) = mpsc::channel();
        read_samples(bytes[..3].chain(&bytes[3..]), sender);
        assert_eq!(receiver.iter().flatten().collect::<Vec<_>>(), [0.5, -0.25]);
    }
}
