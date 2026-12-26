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

const homeDir = os.homedir();
const ytDlpDir = path.join(homeDir, ".audiofy");

const isWindows = os.platform() === "win32";
const ytDlpFile = isWindows ? "yt-dlp.exe" : "yt-dlp";
const ytDlpUrl = isWindows
  ? "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe"
  : "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp";

export const ytDlpPath = path.join(ytDlpDir, ytDlpFile);

const metaPath = path.join(ytDlpDir, "meta.json");
const UPDATE_CHECK_INTERVAL = 24 * 60 * 60 * 1000;

interface MetaData {
  lastUpdateCheck?: number;
}

function readMeta(): MetaData {
  if (!existsSync(metaPath)) return {};
  try {
    return JSON.parse(readFileSync(metaPath, "utf8"));
  } catch {
    return {};
  }
}

function writeMeta(meta: MetaData): void {
  try {
    writeFileSync(metaPath, JSON.stringify(meta, null, 2));
  } catch {
    // non-critical
  }
}

function downloadBinary(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const download = (downloadUrl: string) => {
      https
        .get(downloadUrl, (res) => {
          if (res.statusCode === 301 || res.statusCode === 302) {
            download(res.headers.location as string);
            return;
          }

          const file = createWriteStream(ytDlpPath);
          res.pipe(file);

          file.on("finish", () => {
            chmodSync(ytDlpPath, 0o755);
            resolve();
          });

          file.on("error", reject);
        })
        .on("error", reject);
    };

    download(url);
  });
}

function fetchLatestTag(): Promise<string> {
  return new Promise((resolve, reject) => {
    https
      .get(
        "https://api.github.com/repos/yt-dlp/yt-dlp/releases/latest",
        { headers: { "User-Agent": "audiofy-cli" } },
        (res) => {
          let data = "";
          res.on("data", (chunk: string) => (data += chunk));
          res.on("end", () => {
            try {
              const json = JSON.parse(data);
              resolve(json.tag_name as string);
            } catch (err) {
              reject(err);
            }
          });
        },
      )
      .on("error", reject);
  });
}

async function getLocalVersion(): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync(ytDlpPath, ["--version"]);
    return stdout.trim();
  } catch {
    return null;
  }
}

export async function ensureYtDlp(): Promise<string> {
  const alreadyInstalled =
    existsSync(ytDlpPath) && statSync(ytDlpPath).size > 0;

  if (!alreadyInstalled) {
    if (!existsSync(ytDlpDir)) {
      mkdirSync(ytDlpDir, { recursive: true });
    }

    console.log("⬇️  Downloading yt-dlp (first time only)...");
    await downloadBinary(ytDlpUrl);
    console.log("✅ yt-dlp ready!\n");

    writeMeta({ ...readMeta(), lastUpdateCheck: Date.now() });
    return ytDlpPath;
  }

  await maybeUpdateYtDlp();
  return ytDlpPath;
}

export async function maybeUpdateYtDlp(): Promise<void> {
  const meta = readMeta();
  const now = Date.now();

  if (
    meta.lastUpdateCheck &&
    now - meta.lastUpdateCheck < UPDATE_CHECK_INTERVAL
  ) {
    return;
  }

  try {
    const [localVersion, latestTag] = await Promise.all([
      getLocalVersion(),
      fetchLatestTag(),
    ]);

    writeMeta({ ...meta, lastUpdateCheck: now });

    if (!localVersion || !latestTag) return;

    if (localVersion !== latestTag) {
      console.log(`⬆️  Updating yt-dlp (${localVersion} → ${latestTag})...`);
      await downloadBinary(ytDlpUrl);
      console.log("✅ yt-dlp updated!\n");
    }
  } catch {
    // fail silently
  }
}
