import fs from "fs";
import path from "path";
import os from "os";

export interface AudiofyConfig {
  outputDir: string;
  quality: "0" | "5" | "9";
}

const DEFAULT_CONFIG: AudiofyConfig = {
  outputDir: "./music",
  quality: "0",
};

const AUDIOFY_DIR = path.join(os.homedir(), ".audiofy");
const CONFIG_FILE = path.join(AUDIOFY_DIR, "config.json");

// Migrate from old CWD-relative config.json if it exists and user config doesn't
function migrateLegacyConfig(): void {
  const legacyPath = path.join(process.cwd(), "config.json");
  try {
    if (fs.existsSync(legacyPath) && !fs.existsSync(CONFIG_FILE)) {
      const legacy = JSON.parse(fs.readFileSync(legacyPath, "utf-8"));
      if (legacy && typeof legacy.outputDir === "string") {
        saveConfig(legacy);
      }
    }
  } catch {
    // ignore migration errors
  }
}

export function getConfig(): AudiofyConfig {
  try {
    if (!fs.existsSync(CONFIG_FILE)) {
      migrateLegacyConfig();
      // After migration, re-check if config was written
      if (fs.existsSync(CONFIG_FILE)) {
        const raw = fs.readFileSync(CONFIG_FILE, "utf-8");
        const parsed = JSON.parse(raw);
        return { ...DEFAULT_CONFIG, ...parsed };
      }
      return { ...DEFAULT_CONFIG };
    }
    const raw = fs.readFileSync(CONFIG_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_CONFIG, ...parsed };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveConfig(config: Partial<AudiofyConfig>): AudiofyConfig {
  try {
    if (!fs.existsSync(AUDIOFY_DIR)) {
      fs.mkdirSync(AUDIOFY_DIR, { recursive: true });
    }
    // Read existing config directly to avoid triggering migration recursively
    let current: AudiofyConfig = { ...DEFAULT_CONFIG };
    try {
      if (fs.existsSync(CONFIG_FILE)) {
        const raw = fs.readFileSync(CONFIG_FILE, "utf-8");
        current = { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
      }
    } catch {
      // fall back to defaults
    }
    const updated: AudiofyConfig = { ...current, ...config };
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(updated, null, 2));
    return updated;
  } catch {
    return getConfig();
  }
}
