# Plan: README & npm presentation improvements + build/publish checklist

**Repo:** `C:\Users\veerp\Documents\project-unc-music\the-unc-project\project-music`
**Plan file:** `.kilo/plans/1798260961853-audiofy-refactor.md` (appended)

## Goal
Improve the README for npm presentation (simple language, good badges, screenshots, troubleshooting, contributing) and document the build/publish process.

## Issues found in current README

1. **`demo.gif` uses relative path** — won't render on npm. Needs absolute GitHub URL or removal.
2. **Node.js link formatting** — `[nodejs.org](https://nodejs.org)` should be `[Node.js (>=18)](https://nodejs.org)`.
3. **No troubleshooting section** — common issues (yt-dlp download fail, ffmpeg missing, permission errors).
4. **No "What's new in v2.0"** — users upgrading from v1.x need to know changes.
5. **No contributing section** — open source best practice.
6. **No "Play now?" feature mention** — single download asks to play; not documented.
7. **No screenshots/GIF of interactive mode** — only a demo gif.
8. **Missing npm keywords** — could add "cli-tool", "yt-dlp", "ffmpeg".
9. **No changelog link** — `CHANGELOG.md` should be created and linked.

## Ordered task list

1. Fix `demo.gif` path to absolute GitHub raw URL (or add a screenshot).
2. Fix Node.js requirements link formatting.
3. Add "What's New in v2.0" section (TypeScript, CLI flags, config location, security fix).
4. Add "Play now?" feature to features list.
5. Add Troubleshooting section (yt-dlp download, ffmpeg, permissions, config reset).
6. Add Contributing section (fork → branch → PR, run tests/lint before PR).
7. Create `CHANGELOG.md` with v2.0.0 and v1.2.3 entries; link from README.
8. Add npm `files` field to package.json to ensure only dist/ and metadata are published.
9. Update npm keywords (add "cli-tool", "yt-dlp", "ffmpeg", "youtube-downloader").
10. Bump version to 2.0.0 (already done in package.json).
11. Verify README renders correctly: `npm pack` then inspect the tarball, or use a markdown preview.
12. Build: `npm run build` (produces dist/).
13. Publish: `npm publish` (or push a `v2.0.0` tag to trigger CI auto-publish).

## Build & publish checklist

```bash
# 1. Verify everything passes
npm run typecheck
npm run lint
npm test
npm run build

# 2. Verify package contents
npm pack --dry-run

# 3. Publish manually (or push tag for CI)
npm publish --access public

# 4. Verify on npm
npm view audiofy
```

## Validation
- README renders correctly on npm (no broken images/links)
- `npm pack --dry-run` shows only intended files (dist/, package.json, readme.md, LICENSE, CHANGELOG.md)
- `npm publish` succeeds

## Out of scope
- Actual publishing (requires npm auth + explicit user action)
- Creating new screenshots (user should provide)
