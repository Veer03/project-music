import {
  existsSync,
  createWriteStream,
  chmodSync,
  mkdirSync,
  statSync,
  readFileSync,
  writeFileSync,
} from "fs";
import https from "https";
import { execFile } from "child_process";
import { promisify } from "util";
import path from "path";
import os from "os";

const execFileAsync = promisify(execFile);

// save yt-dlp in user home directory — always has write permissions
const homeDir = os.homedir();
const ytDlpDir = path.join(homeDir, ".audiofy");

// detect OS — win32 = all windows (32 and 64 bit), anything else = mac/linux
const isWindows = os.platform() === "win32";
const ytDlpFile = isWindows ? "yt-dlp.exe" : "yt-dlp";
const ytDlpUrl = isWindows
  ? "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe"
  : "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp";

export const ytDlpPath = path.join(ytDlpDir, ytDlpFile);

// small metadata file to track when we last checked for updates —
// keeps this module self-contained instead of depending on config.js
const metaPath = path.join(ytDlpDir, "meta.json");
const UPDATE_CHECK_INTERVAL = 24 * 60 * 60 * 1000; // once a day

function readMeta() {
  if (!existsSync(metaPath)) return {};
  try {
    return JSON.parse(readFileSync(metaPath, "utf8"));
  } catch {
    return {}; // corrupt/missing file — just treat as no history
  }
}

function writeMeta(meta) {
  try {
    writeFileSync(metaPath, JSON.stringify(meta, null, 2));
  } catch {
    // non-critical — if this fails we just re-check next run
  }
}

// downloads (or re-downloads) the yt-dlp binary, following github's redirect
function downloadBinary(url) {
  return new Promise((resolve, reject) => {
    const download = (url) => {
      https
        .get(url, (res) => {
          if (res.statusCode === 301 || res.statusCode === 302) {
            download(res.headers.location);
            return;
          }

          const file = createWriteStream(ytDlpPath);
          res.pipe(file);

          file.on("finish", () => {
            chmodSync(ytDlpPath, 0o755); // make executable on mac/linux
            resolve();
          });

          file.on("error", reject);
        })
        .on("error", reject);
    };

    download(url);
  });
}

// fetches the latest release tag name from github's API (e.g. "2025.08.11")
function fetchLatestTag() {
  return new Promise((resolve, reject) => {
    https
      .get(
        "https://api.github.com/repos/yt-dlp/yt-dlp/releases/latest",
        { headers: { "User-Agent": "audiofy-cli" } }, // github requires a UA header
        (res) => {
          let data = "";
          res.on("data", (chunk) => (data += chunk));
          res.on("end", () => {
            try {
              const json = JSON.parse(data);
              resolve(json.tag_name);
            } catch (err) {
              reject(err);
            }
          });
        },
      )
      .on("error", reject);
  });
}

// gets the version string reported by the local binary, e.g. "2025.06.09"
async function getLocalVersion() {
  try {
    const { stdout } = await execFileAsync(ytDlpPath, ["--version"]);
    return stdout.trim();
  } catch {
    return null; // binary missing/corrupt/unreadable
  }
}

export async function ensureYtDlp() {
  // check if already exists AND is not 0MB (corrupt)
  const alreadyInstalled =
    existsSync(ytDlpPath) && statSync(ytDlpPath).size > 0;

  if (!alreadyInstalled) {
    // create .audiofy folder in home dir if it doesnt exist
    if (!existsSync(ytDlpDir)) {
      mkdirSync(ytDlpDir, { recursive: true });
    }

    console.log("⬇️  Downloading yt-dlp (first time only)...");
    await downloadBinary(ytDlpUrl);
    console.log("✅ yt-dlp ready!\n");

    writeMeta({ ...readMeta(), lastUpdateCheck: Date.now() });
    return ytDlpPath;
  }

  // already installed — check for updates, but only once a day
  await maybeUpdateYtDlp();
  return ytDlpPath;
}

// checks github for a newer yt-dlp release and silently updates if needed.
// never throws — a failed check should never break the actual download flow.
export async function maybeUpdateYtDlp() {
  const meta = readMeta();
  const now = Date.now();

  if (
    meta.lastUpdateCheck &&
    now - meta.lastUpdateCheck < UPDATE_CHECK_INTERVAL
  ) {
    return; // checked recently, skip
  }

  try {
    const [localVersion, latestTag] = await Promise.all([
      getLocalVersion(),
      fetchLatestTag(),
    ]);

    // record the check regardless of outcome, so we don't re-check until tomorrow
    writeMeta({ ...meta, lastUpdateCheck: now });

    if (!localVersion || !latestTag) return; // couldn't determine — skip silently

    if (localVersion !== latestTag) {
      console.log(`⬆️  Updating yt-dlp (${localVersion} → ${latestTag})...`);
      await downloadBinary(ytDlpUrl);
      console.log("✅ yt-dlp updated!\n");
    }
  } catch {
    // network hiccup, rate limit, etc — fail silently, don't block the CLI
  }
}
