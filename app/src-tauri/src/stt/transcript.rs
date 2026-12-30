//! The text of a session, from the events of TinyASR.

use tinyasr::{Event, Word};

#[derive(Default)]
pub struct Transcript {
    committed: Vec<Word>,
    pending: Vec<Word>,
}

impl Transcript {
    /// `true` if the text changed
    pub fn apply(&mut self, events: Vec<Event>) -> bool {
        let mut changed = false;
        for event in events {
            match event {
                Event::Commit(words) => {
                    self.committed.extend(words);
                    self.pending.clear();
                }
                Event::Replace(words) => {
                    self.committed = words;
                    self.pending.clear();
                }
                Event::Partial { mut open, tail } => {
                    open.extend(tail);
                    self.pending = open;
                }
                Event::Eou { .. } => continue,
            }
            changed = true;
        }
        changed
    }

    /// The words which will not change anymore
    pub fn committed(&self) -> String {
        join(self.committed.iter())
    }

    /// Everything heard so far
    pub fn text(&self) -> String {
        join(self.committed.iter().chain(&self.pending))
    }
}

fn join<'a>(words: impl Iterator<Item = &'a Word>) -> String {
    words.fold(String::new(), |mut text, word| {
        if !text.is_empty() && !word.join {
            text.push(' ');
        }
        text.push_str(&word.text);
        text
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn word(text: &str) -> Word {
        Word { text: text.into(), start: 0.0, end: 0.0, join: false }
    }

    #[test]
    fn partial_words_are_replaced_and_committed_ones_stay() {
        let mut transcript = Transcript::default();
        transcript.apply(vec![Event::Partial { open: vec![], tail: vec![word("helo")] }]);
        assert_eq!(transcript.text(), "helo");

        transcript.apply(vec![Event::Commit(vec![word("Hello.")])]);
        transcript.apply(vec![Event::Partial { open: vec![word("How")], tail: vec![word("are")] }]);
        assert_eq!(transcript.committed(), "Hello.");
        assert_eq!(transcript.text(), "Hello. How are");
        assert!(!transcript.apply(vec![Event::Eou { at: 1.0, p: 0.9 }]));
    }
}
