# Changelog

All notable changes to this project will be documented in this file.

## [2.0.0] - 2026-12-26

### Added
- TypeScript rewrite with strict types and typecheck
- CLI flags: `--song`, `--url`, `--output`, `--quality`, `--no-logo`, `--help`
- Vitest unit tests (config, playlist input splitting)
- ESLint + Prettier configuration
- GitHub Actions CI workflow (lint → test → build → publish on tag)
- MIT LICENSE file
- CHANGELOG.md
- "Play now?" prompt after single downloads
- Troubleshooting and Contributing sections in README

### Changed
- Config now stored in `~/.audiofy/config.json` (user-level, auto-migrated from v1.x)
- `package.json` updated: engines, preferGlobal, exports, repository, bugs, homepage
- README rewritten for npm presentation

### Fixed
- Command injection vulnerability in "Play now?" feature (exec → spawn with arg arrays)
- Corrupt config file handling (graceful fallback to defaults)
- Silent error swallowing in download/playlist flows

### Removed
- CWD-relative `config.json` (migrated to user-level)

## [1.2.3] - Previous release

### Features
- Download single songs, song lists, and YouTube playlists
- Interactive CLI with spinners and progress bars
- yt-dlp auto-download and self-update
- Adjustable MP3 quality (320k/192k/128k)
- Custom save location via Settings
- Windows, Mac, Linux support
