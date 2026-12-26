import { getConfig } from "./config.js";
import { downloadSong } from "./download.js";
import chalk from "chalk";
import { spawn, execSync } from "child_process";
import ffmpegPath from "ffmpeg-static";
import ora from "ora";
import { ytDlpPath } from "./setup.js";

export interface PlaylistResult {
  total: number;
  completed: number;
  failed: string[];
}

async function downloadWithUI(
  songs: string[],
  downloadFn: (song: string, silent: boolean) => Promise<void>,
): Promise<PlaylistResult> {
  const total = songs.length;
  const failed: string[] = [];

  for (let i = 0; i < songs.length; i++) {
    const spinner = ora({
      text: chalk.yellow(`[${i + 1}/${total}] Downloading: ${songs[i]}...`),
      color: "magenta",
    }).start();

    try {
      await downloadFn(songs[i], true);
      spinner.succeed(chalk.green(`[${i + 1}/${total}] ✅ ${songs[i]}`));
    } catch {
      spinner.fail(chalk.red(`[${i + 1}/${total}] ❌ ${songs[i]}`));
      failed.push(songs[i]);
    }
  }

  console.log(
    chalk.green(`\n  ✅ ${total - failed.length}/${total} songs downloaded!`),
  );
  if (failed.length > 0) {
    console.log(chalk.red(`  ❌ Failed: ${failed.join(", ")}\n`));
  } else {
    console.log();
  }

  return { total, completed: total - failed.length, failed };
}

export async function downloadList(input: string): Promise<void> {
  const songs = input
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  if (songs.length === 0) {
    console.log(chalk.yellow("\n  No songs found in input.\n"));
    return;
  }

  console.log(chalk.cyan(`\n  Found ${songs.length} songs!\n`));

  await downloadWithUI(songs, downloadSong);
}

export async function downloadYoutubePlaylist(url: string): Promise<void> {
  const { outputDir, quality } = getConfig();

  console.log(chalk.cyan("\n  Fetching playlist info...\n"));

  let titles: string[];
  try {
    const output = execSync(
      `"${ytDlpPath}" --flat-playlist --print title --js-runtimes node "${url}"`,
      { encoding: "utf8", maxBuffer: 50 * 1024 * 1024 },
    );
    titles = output
      .trim()
      .split("\n")
      .filter((s) => s.length > 0);
  } catch (err) {
    console.log(
      chalk.red(`\n  ❌ Failed to fetch playlist info: ${(err as Error).message}\n`),
    );
    return;
  }

  if (titles.length === 0) {
    console.log(chalk.yellow("\n  No songs found in playlist.\n"));
    return;
  }

  console.log(chalk.cyan(`  Found ${titles.length} songs!\n`));

  const total = titles.length;
  let completed = 0;

  const spinner = ora({
    text: chalk.yellow(`[1/${total}] Starting...`),
    color: "magenta",
  }).start();

  const dl = spawn(ytDlpPath, [
    url,
    "--js-runtimes",
    "node",
    "-x",
    "--audio-format",
    "mp3",
    "--audio-quality",
    quality,
    "-o",
    `${outputDir}/%(title)s.mp3`,
    "--ffmpeg-location",
    ffmpegPath as unknown as string,
  ]);

  dl.stdout.on("data", (data: Buffer) => {
    const line = data.toString();

    if (line.includes("[download] Downloading item")) {
      const match = line.match(/item (\d+) of (\d+)/);
      if (match) {
        const current = parseInt(match[1], 10);
        completed = current;
        spinner.text = chalk.yellow(
          `[${current}/${total}] Downloading song ${current}...`,
        );
      }
    }
  });

  dl.stderr.on("data", (data: Buffer) => {
    const line = data.toString();
    if (line.includes("%")) {
      spinner.text = chalk.yellow(`[${completed}/${total}] ${line.trim()}`);
    }
  });

  return new Promise<void>((resolve, reject) => {
    dl.on("close", (code: number | null) => {
      spinner.stop();

      if (code === 0) {
        console.log(chalk.green(`\n  ✅ All ${total} songs downloaded!\n`));
        resolve();
      } else {
        console.log(chalk.red("\n  ❌ Failed!\n"));
        reject(new Error(`Playlist download failed with code ${code}`));
      }
    });

    dl.on("error", (err: Error) => {
      spinner.stop();
      console.log(chalk.red("\n  ❌ Failed!\n"));
      reject(err);
    });
  });
}
