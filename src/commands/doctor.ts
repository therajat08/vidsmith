import { spawnFfmpeg, spawnFfprobe } from "../ffmpeg/spawn";
import { log, success, error, warn } from "../utils/logger";

export async function doctor(): Promise<void> {
  log("vidsmith doctor — checking ffmpeg installation...\n");

  let ffmpegOk = false;
  let ffprobeOk = false;

  // Check ffmpeg
  try {
    const result = await spawnFfmpeg(["-version"]);
    if (result.code === 0) {
      const firstLine = result.stdout.split("\n")[0] || result.stderr.split("\n")[0] || "";
      success(`ffmpeg: found (${firstLine.trim()})`);
      ffmpegOk = true;
    } else {
      error("ffmpeg: returned non-zero exit code");
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    error(`ffmpeg: not found — ${message}`);
  }

  // Check ffprobe
  try {
    const result = await spawnFfprobe(["-version"]);
    if (result.code === 0) {
      const firstLine = result.stdout.split("\n")[0] || result.stderr.split("\n")[0] || "";
      success(`ffprobe: found (${firstLine.trim()})`);
      ffprobeOk = true;
    } else {
      error("ffprobe: returned non-zero exit code");
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    error(`ffprobe: not found — ${message}`);
  }

  console.log("");

  if (ffmpegOk && ffprobeOk) {
    success("All checks passed. vidsmith is ready to use.");
  } else {
    warn("Some checks failed.");
    console.log("\nInstallation instructions:");
    console.log("  macOS:      brew install ffmpeg");
    console.log("  Ubuntu:     sudo apt install ffmpeg");
    console.log("  Fedora:     sudo dnf install ffmpeg");
    console.log("  Arch:       sudo pacman -S ffmpeg");
    console.log("  Windows:    https://www.gyan.dev/ffmpeg/builds/");
    process.exit(1);
  }
}