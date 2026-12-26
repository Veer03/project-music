# Audiofy 🎵

> Download quality audio/music from YouTube straight from your terminal.

[![npm version](https://img.shields.io/npm/v/audiofy)](https://www.npmjs.com/package/audiofy)
[![downloads](https://img.shields.io/npm/dw/audiofy)](https://www.npmjs.com/package/audiofy)
[![license](https://img.shields.io/npm/l/audiofy)](https://github.com/veerp/audiofy/blob/main/LICENSE)
[![CI](https://github.com/veerp/audiofy/actions/workflows/ci.yml/badge.svg)](https://github.com/veerp/audiofy/actions)

![demo](https://raw.githubusercontent.com/veerp/audiofy/main/demo.gif)

## Install

```bash
npm install -g audiofy
```

## What's New in v2.0

- **TypeScript** — Fully rewritten in TypeScript with strict types and typecheck.
- **CLI flags** — Download directly from the command line: `--song`, `--url`, `--output`, `--quality`, `--no-logo`.
- **User-level config** — Settings now live in `~/.audiofy/config.json` (auto-migrated from v1.x).
- **Security** — Fixed a command-injection vulnerability in the "Play now" feature.
- **Tests & CI** — Added Vitest unit tests, ESLint, Prettier, and GitHub Actions CI.
- **MIT License** — Added `LICENSE` file.

## Usage

### Interactive mode (default)

Just run `audiofy` and pick from the menu:

```bash
audiofy
```

### Direct download (CLI flags)

```bash
# Download a single song
audiofy --song "Artist - Song Title"

# Download a YouTube playlist
audiofy --url "https://youtube.com/playlist?list=..."

# Set save directory
audiofy --song "Song Name" --output "/path/to/music"

# Set audio quality (0 = 320k, 5 = 192k, 9 = 128k)
audiofy --song "Song Name" --quality 0

# Skip startup animation
audiofy --song "Song Name" --no-logo
```

## Requirements

- [Node.js (>=18)](https://nodejs.org)
- ffmpeg (bundled via `ffmpeg-static`)

## Features

- 🎵 Download a single song by name
- 📋 Download a list of songs (comma or newline separated)
- 🔗 Download a YouTube playlist by URL
- 📁 Custom save location (via `--output` flag or Settings)
- 🎚️ Adjustable MP3 quality (320k/192k/128k)
- ⚡ yt-dlp auto-downloads on first run and self-updates daily
- 🖥️ Windows, Mac, Linux supported
- 🎨 Colorful CLI with spinners and progress bars
- ▶️ "Play now?" prompt after single downloads

## Configuration

Settings are stored in your user config directory:

- **Windows:** `%USERPROFILE%\.audiofy\config.json`
- **macOS/Linux:** `~/.audiofy/config.json`

```json
{
  "outputDir": "./music",
  "quality": "0"
}
```

### Migration from v1.x

In v1.x, config was stored in a CWD-relative `config.json`. v2.0+ migrates your existing settings automatically on first run and stores them in `~/.audiofy/config.json`.

## CLI Options

| Option | Description |
|--------|-------------|
| `-s, --song <name>` | Download a single song by name |
| `-u, --url <url>` | Download a YouTube playlist by URL |
| `-o, --output <dir>` | Set save directory |
| `-q, --quality <level>` | Audio quality: 0 = 320k, 5 = 192k, 9 = 128k |
| `--no-logo` | Skip startup animation |
| `-V, --version` | Show version number |
| `-h, --help` | Show help |

## Troubleshooting

**yt-dlp fails to download on first run**
- Check your internet connection. The binary is downloaded from GitHub Releases.
- On some networks, GitHub may be rate-limited. Try again later.

**"ffmpeg not found" error**
- ffmpeg is bundled via `ffmpeg-static`. If you see this error, try `npm install -g audiofy` again or install ffmpeg manually and add it to your PATH.

**Permission errors on save**
- Make sure the save directory exists and is writable. Use `--output` to specify a different path.

**Config not saving**
- Config is stored in `~/.audiofy/config.json`. Check that this directory is writable.
- To reset, delete `~/.audiofy/config.json` and restart audiofy.

**Songs not playing**
- The "Play now?" feature uses your OS default media player. Make sure you have a media player installed.

## Development

```bash
git clone https://github.com/veerp/audiofy.git
cd audiofy
npm install        # install dependencies
npm run dev        # run with tsx (no build needed)
npm run build      # compile TypeScript to dist/
npm run typecheck  # run tsc typecheck
npm run lint       # run ESLint
npm test           # run Vitest tests
```

## Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Make your changes
4. Run `npm run typecheck && npm run lint && npm test`
5. Submit a pull request

## Changelog

See [CHANGELOG.md](./CHANGELOG.md) for version history.

## License

MIT — see [LICENSE](./LICENSE) for details.