//! The models of TinyASR: which one reads a language, and their download.

use flate2::read::GzDecoder;
use sha2::{Digest, Sha256};
use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use tauri_plugin_http::reqwest;

/// Pinned, so that the checksums below keep matching
const REPOSITORY: &str = "https://huggingface.co/TelegramMessenger/TinyASR/resolve/0b8ad96c026b90e3d47e20fa2b3d7b0c87a68239/models";

/// A gzipped file of the repository
pub struct ModelFile {
    pub name: &'static str,
    pub sha256: &'static str,
    pub size: u64,
}

pub const VAD: ModelFile = ModelFile { name: "silero_vad.onnx.gz", sha256: "4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13", size: 1936861 };

/// One recognizer for each group of languages, named after them
const PACKS: &[ModelFile] = &[
    ModelFile { name: "am.tzf.gz", sha256: "51a75b6df8bdc1b1d220015c5a9849499dfe63b8e1c59b7e9d4fa5777f6bb827", size: 36730123 },
    ModelFile { name: "ar.tzf.gz", sha256: "ab77dcb6a17fd2b4b0d0ecf1534f6b1147ab28dbabcd6e5a4c4340bdd5eeb4e3", size: 31288180 },
    ModelFile { name: "be.tzf.gz", sha256: "550c75a2e67f7d9a8f9a294a30d174ea3d4e6823035ce7905581f034c406f744", size: 36771925 },
    ModelFile { name: "bg-sr-hr-bs-sl-mk.tzf.gz", sha256: "5a0818f88129b4ca15a6e5684901329a056661d9b8b8025d69ac8bb242d9d189", size: 36792910 },
    ModelFile { name: "bn.tzf.gz", sha256: "acf676cdf33b97072f83224a5af7af105f1a4d86d7e448b6a4afc5d387cba791", size: 35834382 },
    ModelFile { name: "el.tzf.gz", sha256: "d3f8672c1908d2bcc34c92ee33b32ea89deea0c0e94559b923d5b4a7f3cc2361", size: 35845004 },
    ModelFile { name: "en-es-it-pt.tzf.gz", sha256: "7f2dcfcf16abd076769291aff538afa48ae08697c1ec69b90c7b9896f28b2e20", size: 32201841 },
    ModelFile { name: "en-fa.tzf.gz", sha256: "026ec5da9f9eede7619f2c18e1fe2766a389dd6368f998572d2edc7cb9e36411", size: 30111631 },
    ModelFile { name: "en-km.tzf.gz", sha256: "3c967ecf85208ef859f8610084df306b844f01a82f072aeda1413f960774d590", size: 30127841 },
    ModelFile { name: "en-ru-uk.tzf.gz", sha256: "5215d4e6c90b9c119f1267862d83833ba5b6ea9c28c5df4ebefe4265e26f2f53", size: 33400935 },
    ModelFile { name: "fa.tzf.gz", sha256: "88dce8f9af55e337f325834222808017fe5764a35e5a8ac52375b4779808e71f", size: 35815690 },
    ModelFile { name: "fr-de.tzf.gz", sha256: "bad824503ae2250abab9004e36e863746e540209e01200a2294314e185a6b226", size: 32274593 },
    ModelFile { name: "gu-bn-pa-si-or-as.tzf.gz", sha256: "5199fb8981ed019731d7baa1b078043607814b9c10ee76f0ef741a4583d9c83d", size: 38290793 },
    ModelFile { name: "he.tzf.gz", sha256: "dcda824d137c690816796803af6dfccaab82beb3a1d9387e446803b12aa2d365", size: 37799563 },
    ModelFile { name: "hi-mr-ur.tzf.gz", sha256: "e3e961db0dfb0fc7508b70015280a1e7aae97d5a458840ca08b7d475e59a94ed", size: 31845582 },
    ModelFile { name: "hu-fi-et.tzf.gz", sha256: "1a9748a89206e1dd0d34111d36e9c26e6ce81118da9258287601adcaaebca353", size: 37774766 },
    ModelFile { name: "id-ms.tzf.gz", sha256: "5f4dc3a9a59b4ffbac3dfcef3cbd487c1859cb3967f38c1400e7a85230ae7eac", size: 31307736 },
    ModelFile { name: "ja.tzf.gz", sha256: "a45ae9ceefd835f445129186d305162ee40a2c7603b2c8bd762e4a51cbb303d7", size: 38764152 },
    ModelFile { name: "ka-hy.tzf.gz", sha256: "28977ea8f4dae34968e1bc8f717dc8c34773fdbad97e5991c4fa369e22e5d73b", size: 36813389 },
    ModelFile { name: "kk-ky.tzf.gz", sha256: "9af0bc3bb49824d7c5e02a9f81118b19d5d8984af75479a8ab18e8e0ccc7bd12", size: 37766858 },
    ModelFile { name: "ko.tzf.gz", sha256: "90628502ceb88b0d06f7d47a0d01f2a2c5be7ff5df940050c8a58837396a24f0", size: 37771646 },
    ModelFile { name: "ku.tzf.gz", sha256: "142e1985f19571e75761fecd7d40d27d67f6c21090e4245cdebbb28205b08ae8", size: 36787158 },
    ModelFile { name: "lt-lv.tzf.gz", sha256: "908d833e27a77289c20ff114b9567e45836d33eb7b79af037df649906b7d6991", size: 36807639 },
    ModelFile { name: "mn.tzf.gz", sha256: "4ad0c074a4996f2e7de27a96504b5967fb53dc218b1c701c7c7b34d87f50f295", size: 36715471 },
    ModelFile { name: "my.tzf.gz", sha256: "d0deec7b8c745e5f66424c3b98e745d300b0c5f881372a040216dfcbdffda7ce", size: 35838550 },
    ModelFile { name: "nl-sv-no-da-is-af.tzf.gz", sha256: "f3953e13b986071c11fc333ae6d9ca973fc0a67e9364fb5203e4ac7082e8d234", size: 38278216 },
    ModelFile { name: "pl-cs-sk.tzf.gz", sha256: "66ecf9a7b787e9dc77e8b1eb56357e38f309101ea8c531825b34961f8da891fd", size: 31813763 },
    ModelFile { name: "ro-sq.tzf.gz", sha256: "3ded1e7a2330cf38ebabbf1521d90f91ab6f3c32fbf01be009910fc190546d91", size: 36809390 },
    ModelFile { name: "ta-te-kn-ml.tzf.gz", sha256: "650a602c38c3472f0edc7aed79419fa059dc1b8887dc2e49e2333503add04853", size: 38749394 },
    ModelFile { name: "tg.tzf.gz", sha256: "362f72d70df36b7c7dfeb78b440165d2c3035468dcb39eed0997aa371ebe2f69", size: 36742394 },
    ModelFile { name: "th-lo.tzf.gz", sha256: "0293cfe94a3a344c308365e348570427d6436f7bcc737da961d69eedc4c2b7d8", size: 36804870 },
    ModelFile { name: "tk.tzf.gz", sha256: "17c8a03f92f6a80f3d20536fea81b685b8fe801f7b2226c767cf0f27fb27c967", size: 36778359 },
    ModelFile { name: "tr-az.tzf.gz", sha256: "8c24de3262e4615cb0734a32be7ebf9e48eaddf60d9a9bfd4f95d16bb0691a78", size: 31313496 },
    ModelFile { name: "tt-ba.tzf.gz", sha256: "3417ec872ce7cd9fff0935534a01d788d05b66d5c3e1b6c84f2b46d020442052", size: 37754681 },
    ModelFile { name: "uz.tzf.gz", sha256: "28593eb4d94907077162a508c3953913e25ee1ae7e1c49888812e86e4a955546", size: 34192838 },
    ModelFile { name: "vi.tzf.gz", sha256: "57435cb0ccc03aabd571b15fe550dcb5474f7abc75d4e7f541aaa7d5cf6d25fe", size: 36794068 },
    ModelFile { name: "yue.tzf.gz", sha256: "8e7cce5aed5c546930259bb7f0eb5073b72194c2a403775b5b30e00c32fec29e", size: 39728127 },
    ModelFile { name: "zh.tzf.gz", sha256: "533cd1ccf30fc6f4e0308dfa81f80f0323bacc51a927c1850a24e7a8e176bb59", size: 37248428 },
];

/// The recognizer of a language: its own one if there is one, else the first which has it
pub fn pack_for(language: &str) -> Option<&'static ModelFile> {
    let languages = |pack: &'static ModelFile| pack.name.trim_end_matches(".tzf.gz").split('-');
    PACKS
        .iter()
        .find(|pack| pack.name.strip_suffix(".tzf.gz") == Some(language))
        .or_else(|| PACKS.iter().find(|pack| languages(pack).any(|code| code == language)))
}

/// The language and recognizer of a locale such as "es-ES", English if there is none
pub fn recognizer_for(locale: &str) -> (String, &'static ModelFile) {
    let code = locale.split(['-', '_']).next().unwrap_or_default().to_ascii_lowercase();
    // Both written forms of Norwegian are spoken the same
    let code = if code == "nb" || code == "nn" { "no".to_string() } else { code };
    match pack_for(&code) {
        Some(pack) => (code, pack),
        None => ("en".to_string(), pack_for("en").expect("there is an English recognizer")),
    }
}

impl ModelFile {
    /// Where the file is kept, unzipped. A new version gets a new name.
    pub fn path(&self, directory: &Path) -> PathBuf {
        let name = self.name.trim_end_matches(".gz");
        directory.join(format!("{}-{name}", &self.sha256[..12]))
    }

    /// Downloads, verifies and unzips the file. `false` if `cancel` was set.
    pub async fn download(
        &self,
        directory: &Path,
        cancel: &AtomicBool,
        mut on_bytes: impl FnMut(u64),
    ) -> Result<bool, String> {
        let failed = |error: &dyn std::fmt::Display| format!("Cannot download the speech model: {error}");

        let mut response = reqwest::get(format!("{REPOSITORY}/{}", self.name))
            .await
            .and_then(reqwest::Response::error_for_status)
            .map_err(|e| failed(&e))?;

        let mut compressed = Vec::with_capacity(self.size as usize);
        while let Some(chunk) = response.chunk().await.map_err(|e| failed(&e))? {
            if cancel.load(Ordering::Relaxed) {
                return Ok(false);
            }
            compressed.extend_from_slice(&chunk);
            if compressed.len() as u64 > self.size {
                return Err(failed(&"the file is larger than expected"));
            }
            on_bytes(chunk.len() as u64);
        }

        self.save(&compressed, directory).map_err(|e| failed(&e))?;
        Ok(true)
    }

    fn save(&self, compressed: &[u8], directory: &Path) -> io::Result<()> {
        let digest: String = Sha256::digest(compressed).iter().map(|byte| format!("{byte:02x}")).collect();
        if digest != self.sha256 {
            return Err(io::Error::other("the checksum does not match"));
        }

        fs::create_dir_all(directory)?;
        let path = self.path(directory);
        // Renamed once complete, so that a file which exists is a whole one
        let partial = path.with_extension("part");
        io::copy(&mut GzDecoder::new(compressed), &mut fs::File::create(&partial)?)?;
        fs::rename(partial, path)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_language_gets_its_recognizer() {
        let name = |language| pack_for(language).map(|pack| pack.name);
        assert_eq!(name("en"), Some("en-es-it-pt.tzf.gz"));
        assert_eq!(name("fa"), Some("fa.tzf.gz"));
        assert_eq!(name("de"), Some("fr-de.tzf.gz"));
        assert_eq!(name("xx"), None);
        assert_eq!(name(""), None);
    }

    #[test]
    fn a_locale_gets_its_language_and_english_by_default() {
        let language = |locale| recognizer_for(locale).0;
        assert_eq!(language("es-ES"), "es");
        assert_eq!(language("nb-NO"), "no");
        assert_eq!(language("xx"), "en");
        assert_eq!(language(""), "en");
    }

    #[test]
    fn a_file_with_another_checksum_is_refused() {
        assert!(VAD.save(b"not the model", Path::new("/nonexistent")).is_err());
    }
}
