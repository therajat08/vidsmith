import { spawn } from "child_process";
import { probeFile, getDuration, classifyMedia } from "../ffmpeg/probe";
import { getPreset, Preset } from "../ffmpeg/presets";
import { log, success, error, verbose } from "../utils/logger";

export interface LoopOptions {
  input: string;
  duration: number;
  output: string;
  preset?: string;
  onProgress?: (percent: number) => void;
}

function buildLoopFfmpegArgs(
  inputPath: string,
  targetDuration: number,
  sourceDuration: number,
  mediaType: "video" | "audio",
  preset: Preset,
  outputPath: string
): string[] {
  const args: string[] = [];

  // Determine output format from extension
  const outputExt = outputPath.split(".").pop()?.toLowerCase() || "mp4";
  const isAudioOnlyOutput = mediaType === "audio" && outputExt !== "mp4";

  // Audio-only output formats: use libmp3lame for mp3, copy for others
  const audioCodec = isAudioOnlyOutput
    ? outputExt === "mp3"
      ? "libmp3lame"
      : preset.audioCodec
    : preset.audioCodec;

  if (sourceDuration >= targetDuration) {
    // Trim: just cut at target duration
    args.push("-i", inputPath);
    args.push("-t", String(targetDuration));

    if (mediaType === "video") {
      args.push("-c:v", preset.videoCodec);
      args.push("-pix_fmt", preset.pixelFormat);
      args.push("-b:v", preset.videoBitrate);
      args.push("-c:a", preset.audioCodec);
      args.push("-b:a", preset.audioBitrate);
    } else {
      args.push("-c:a", audioCodec);
      args.push("-b:a", preset.audioBitrate);
    }
  } else {
    // Loop: use stream_loop
    // Calculate how many times to loop to reach at least targetDuration
    const loopCount = Math.ceil(targetDuration / sourceDuration) - 1;

    args.push("-stream_loop", String(loopCount));
    args.push("-i", inputPath);
    args.push("-t", String(targetDuration));

    if (mediaType === "video") {
      args.push("-c:v", preset.videoCodec);
      args.push("-pix_fmt", preset.pixelFormat);
      args.push("-b:v", preset.videoBitrate);
      args.push("-c:a", preset.audioCodec);
      args.push("-b:a", preset.audioBitrate);
    } else {
      args.push("-c:a", audioCodec);
      args.push("-b:a", preset.audioBitrate);
    }
  }

  // Progress output
  args.push("-progress", "pipe:1");
  args.push("-nostats");
  args.push("-y");

  args.push(outputPath);
  return args;
}

function parseProgressLine(line: string): number | null {
  if (line.startsWith("out_time=")) {
    const timeStr = line.slice("out_time=".length).trim();
    const parts = timeStr.split(":");
    if (parts.length === 3) {
      const hours = parseFloat(parts[0]);
      const minutes = parseFloat(parts[1]);
      const seconds = parseFloat(parts[2]);
      return hours * 3600 + minutes * 60 + seconds;
    }
  }
  if (line.startsWith("out_time_us=")) {
    const us = parseFloat(line.slice("out_time_us=".length).trim());
    return us / 1_000_000;
  }
  return null;
}

export async function loop(options: LoopOptions): Promise<void> {
  const preset = getPreset(options.preset ?? "youtube-1080p");

  log("Probing input file...");
  const probe = await probeFile(options.input);
  const sourceDuration = getDuration(probe);
  const mediaType = classifyMedia(probe);

  verbose(`Source duration: ${sourceDuration.toFixed(2)}s`);
  verbose(`Target duration: ${options.duration.toFixed(2)}s`);
  verbose(`Media type: ${mediaType}`);

  if (sourceDuration >= options.duration) {
    log(`Trimming ${mediaType} from ${sourceDuration.toFixed(1)}s to ${options.duration}s`);
  } else {
    const loops = Math.ceil(options.duration / sourceDuration);
    log(`Looping ${mediaType} ${loops}x (${sourceDuration.toFixed(1)}s each) to reach ${options.duration}s`);
  }

  if (mediaType === "image") {
    throw new Error("Loop command does not support image inputs. Use combine instead.");
  }

  const args = buildLoopFfmpegArgs(
    options.input,
    options.duration,
    sourceDuration,
    mediaType,
    preset,
    options.output
  );

  const totalDuration = options.duration;

  verbose(`ffmpeg args: ${args.join(" ")}`);

  log("Running ffmpeg...");

  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", args, {
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stderr = "";
    let lastPercent = 0;

    child.stdout?.on("data", (data: Buffer) => {
      const lines = data.toString().split("\n");
      for (const line of lines) {
        const seconds = parseProgressLine(line);
        if (seconds !== null && totalDuration > 0) {
          const percent = Math.min(Math.round((seconds / totalDuration) * 100), 100);
          if (percent !== lastPercent) {
            lastPercent = percent;
            if (options.onProgress) {
              options.onProgress(percent);
            }
          }
        }
      }
    });

    child.stderr?.on("data", (data: Buffer) => {
      stderr += data.toString();
    });

    child.on("error", (err: Error) => {
      error(`Failed to start ffmpeg: ${err.message}`);
      reject(err);
    });

    child.on("close", (code: number | null) => {
      if (code === 0) {
        success(`Output written to: ${options.output}`);
        resolve();
      } else {
        const stderrLines = stderr.trim().split("\n");
        const lastLines = stderrLines.slice(-5).join("\n");
        error(`ffmpeg exited with code ${code}`);
        if (lastLines) {
          log(`\nLast ffmpeg output:\n${lastLines}`);
        }
        reject(new Error(`ffmpeg exited with code ${code}`));
      }
    });
  });
}