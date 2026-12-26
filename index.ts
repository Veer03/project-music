#!/usr/bin/env node
import fs from "fs";
import chalk from "chalk";
import figlet from "figlet";
import boxen from "boxen";
import inquirer from "inquirer";
import { Command } from "commander";
import { downloadSong } from "./download.js";
import { getConfig, saveConfig } from "./config.js";
import { downloadList, downloadYoutubePlaylist } from "./playlist.js";
import { ensureYtDlp } from "./setup.js";

await ensureYtDlp();

// ── LOGO ──────────────────────────────────────────────────

const welcomeLines = figlet
  .textSync("Welcome to", { font: "Slant" })
  .split("\n");

const dotLines = figlet.textSync(" .", { font: "Slant" }).split("\n");

function showLogo(): void {
  console.log(chalk.blue.bold(welcomeLines.join("\n")));

  let currentLines = [...welcomeLines];

  for (let i = 0; i < 3; i++) {
    currentLines = currentLines.map(
      (line, index) => line + (dotLines[index] || ""),
    );

    process.stdout.moveCursor(0, -welcomeLines.length);
    process.stdout.clearScreenDown();
    console.log(chalk.blue.bold(currentLines.join("\n")));
  }

  const logo = figlet.textSync("  Audiofy  !", { font: "Larry 3D" });
  console.log(chalk.magenta.bold(logo));

  const tagline = boxen(
    chalk.white("  🎵  Your Audio. Your terminal. Your rules."),
    {
      padding: 0.7,
      margin: 0,
      borderStyle: "arrow",
      borderColor: "magenta",
    },
  );
  console.log(tagline);
}

// ── CLI FLAGS ─────────────────────────────────────────────

const program = new Command();

program
  .name("audiofy")
  .description("Download quality audio/music from YouTube straight from your terminal")
  .version("2.0.0")
  .option(
    "-s, --song <name>",
    "Download a single song by name (e.g. 'artist - song title')",
  )
  .option(
    "-u, --url <url>",
    "Download a YouTube playlist by URL",
  )
  .option(
    "-o, --output <dir>",
    "Set the save directory for downloaded audio",
  )
  .option(
    "-q, --quality <level>",
    "Audio quality: 0 = 320k (best), 5 = 192k (good), 9 = 128k (small)",
  )
  .option("--no-logo", "Skip the startup animation")
  .parse(process.argv);

const options = program.opts();

// Apply config overrides from flags
if (options.output) {
  saveConfig({ outputDir: options.output });
}
if (options.quality && ["0", "5", "9"].includes(options.quality)) {
  saveConfig({ quality: options.quality as "0" | "5" | "9" });
}

// ── FLAG-BASED MODE ───────────────────────────────────────

async function runFlagMode(): Promise<void> {
  if (options.noLogo !== false) {
    showLogo();
  }

  if (options.song) {
    await downloadSong(options.song);
    return;
  }

  if (options.url) {
    await downloadYoutubePlaylist(options.url);
    return;
  }

  // No valid flag, fall through to interactive
  await runInteractive();
}

// ── INTERACTIVE MODE ──────────────────────────────────────

async function mainMenu(): Promise<void> {
  const { action } = await inquirer.prompt([
    {
      type: "list",
      name: "action",
      message: chalk.cyan("What do you want to do?"),
      choices: [
        { name: "🎵  Download a song", value: "song" },
        { name: "📋  Download a playlist", value: "playlist" },
        { name: "⚙️   Settings", value: "settings" },
        { name: "❌  Exit", value: "exit" },
      ],
    },
  ]);

  if (action === "exit") {
    console.log(chalk.magentaBright.italic("\n  later!, captain:) \n"));
    process.exit(0);
  }

  if (action === "song") await handleDownload();
  if (action === "playlist") await handlePlaylist();
  if (action === "settings") await handleSettings();
}

async function handleSettings(): Promise<void> {
  const { option } = await inquirer.prompt([
    {
      type: "list",
      name: "option",
      message: chalk.cyan("Settings:"),
      choices: [
        { name: "📁  Change save location", value: "location" },
        { name: "🎵  Change audio quality", value: "quality" },
        { name: "⬅️   Back", value: "back" },
      ],
    },
  ]);

  if (option === "back") {
    await mainMenu();
    return;
  }

  if (option === "location") {
    const { outputDir } = await inquirer.prompt([
      {
        type: "input",
        name: "outputDir",
        message: chalk.cyan("Enter new save location:"),
        default: getConfig().outputDir,
        validate: (input: string) => {
          if (!fs.existsSync(input)) {
            return `Path does not exist: ${input}`;
          }
          return true;
        },
      },
    ]);

    saveConfig({ ...getConfig(), outputDir });
    console.log(chalk.green(`\n  ✅ Saved to: ${outputDir}\n`));
    await handleSettings();
  }

  if (option === "quality") {
    const { quality } = await inquirer.prompt([
      {
        type: "list",
        name: "quality",
        message: chalk.cyan("Select audio quality:"),
        choices: [
          { name: "🔥  320k (Best)", value: "0" },
          { name: "⚡  192k (Good)", value: "5" },
          { name: "💾  128k (Small)", value: "9" },
        ],
      },
    ]);

    saveConfig({ ...getConfig(), quality });
    console.log(chalk.green("\n  ✅ Quality updated!\n"));
    await handleSettings();
  }
}

async function handleDownload(): Promise<void> {
  const { songName } = await inquirer.prompt([
    {
      type: "input",
      name: "songName",
      message: chalk.cyan("Enter song name + artist:"),
      validate: (input: string) =>
        input.length > 0 || "Please enter a song name",
    },
  ]);

  await downloadSong(songName);
  await mainMenu();
}

async function handlePlaylist(): Promise<void> {
  const { method } = await inquirer.prompt([
    {
      type: "list",
      name: "method",
      message: chalk.cyan("How do you want to download?"),
      choices: [
        { name: "📝  Paste a song list", value: "list" },
        { name: "🔗  YouTube playlist URL", value: "url" },
        { name: "⬅️   Back", value: "back" },
      ],
    },
  ]);

  if (method === "back") {
    await mainMenu();
    return;
  }
  if (method === "list") await handleList();
  if (method === "url") await handleYoutubePlaylist();
}

async function handleList(): Promise<void> {
  const { input } = await inquirer.prompt([
    {
      type: "input",
      name: "input",
      message: chalk.cyan("Paste songs (comma or newline separated):"),
      validate: (i: string) => i.length > 0 || "Please enter at least one song",
    },
  ]);

  await downloadList(input);
  await mainMenu();
}

async function handleYoutubePlaylist(): Promise<void> {
  const { url } = await inquirer.prompt([
    {
      type: "input",
      name: "url",
      message: chalk.cyan("Paste YouTube playlist URL:"),
      validate: (i: string) =>
        i.includes("youtube.com") || "Please enter a valid YouTube URL",
    },
  ]);

  await downloadYoutubePlaylist(url);
  await mainMenu();
}

// ── START ─────────────────────────────────────────────────

async function runInteractive(): Promise<void> {
  if (options.noLogo !== false) {
    // skip logo
  } else {
    showLogo();
  }
  await mainMenu();
}

function hasFlags(): boolean {
  return Boolean(options.song || options.url || options.output || options.quality);
}

async function main(): Promise<void> {
  if (hasFlags()) {
    await runFlagMode();
  } else {
    await runInteractive();
  }
}

main().catch((err: Error) => {
  console.error(chalk.red(`\n  ❌ ${err.message}\n`));
  process.exit(1);
});
