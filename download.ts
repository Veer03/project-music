import { spawn } from "child_process";
import ffmpegPath from "ffmpeg-static";
import cliProgress from "cli-progress";
import chalk from "chalk";
import ora from "ora";
import os from "os";
import inquirer from "inquirer";
import { getConfig } from "./config.js";
import { ytDlpPath } from "./setup.js";

export interface DownloadResult {
  success: boolean;
  filePath?: string;
}

export async function downloadSong(song: string, silent = false): Promise<void> {
  const spinner = silent
    ? null
    : ora({
        text: chalk.yellow(`Searching for "${song}"...`),
        color: "magenta",
      }).start();

  return new Promise((resolve, reject) => {
    const bar = new cliProgress.SingleBar({
      format: chalk.magenta(
        "  Downloading |{bar}| {percentage}% | {eta}s remaining",
      ),
      barCompleteChar: "█",
      barIncompleteChar: "░",
      hideCursor: true,
    });

    const { outputDir, quality } = getConfig();

    let barStarted = false;
    let songPath: string | null = null;

    const dl = spawn(ytDlpPath, [
      `ytsearch1:${song}`,
      "--js-runtimes",
      "node",
      "-x",
      "--audio-format",
      "mp3",
      "--audio-quality",
      quality,
      "-o",
      `${outputDir}/%(title)s.mp3`,
      "--no-playlist",
      "--ffmpeg-location",
      ffmpegPath as unknown as string,
    ]);

    dl.stdout.on("data", (data: Buffer) => {
      const line = data.toString();

      if (line.includes("[ExtractAudio] Destination:")) {
        songPath = line.split("Destination:")[1].trim();
      }

      if (
        line.includes("[download]") &&
        line.includes("%") &&
        !barStarted &&
        !silent
      ) {
        if (spinner) spinner.succeed(chalk.green(`Found: ${song}`));
        bar.start(100, 0);
        barStarted = true;
      }

      const match = line.match(/(\d+\.?\d*)%/);
      if (match && barStarted) {
        bar.update(parseFloat(match[1]));
      }
    });

    dl.stderr.on("data", () => {
      // stderr may contain progress info; ignore unless needed
    });

    dl.on("close", async (code: number | null) => {
      if (barStarted) {
        bar.update(100);
        bar.stop();
      } else {
        if (spinner) spinner.stop();
      }

      if (code === 0) {
        if (!silent) {
          console.log(chalk.green(`\n  ✅ Saved to music folder!\n`));

          const { play } = await inquirer.prompt([
            {
              type: "confirm",
              name: "play",
              message: chalk.cyan("  Play now?"),
              default: false,
            },
          ]);

          if (play && songPath) {
            await openFile(songPath);
            console.log(chalk.magenta(`\n  🎵 Playing: ${songPath}\n`));
          }
        }
        resolve();
      } else {
        if (!silent) console.log(chalk.red("\n  ❌ Failed!\n"));
        reject(new Error(`Download failed with code ${code}`));
      }
    });

    dl.on("error", (err: Error) => {
      if (spinner) spinner.stop();
      if (!silent) console.log(chalk.red("\n  ❌ Failed!\n"));
      reject(err);
    });
  });
}

async function openFile(filePath: string): Promise<void> {
  const platform = os.platform();

  if (platform === "win32") {
    // `start` is a cmd.exe builtin; use cmd /c with argument array to avoid shell injection
    spawn("cmd", ["/c", "start", "", "", filePath], {
      stdio: "ignore",
      detached: true,
    }).unref();
  } else if (platform === "darwin") {
    spawn("open", [filePath], {
      stdio: "ignore",
      detached: true,
    }).unref();
  } else {
    spawn("xdg-open", [filePath], {
      stdio: "ignore",
      detached: true,
    }).unref();
  }
}
