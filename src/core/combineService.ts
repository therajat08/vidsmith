import { spawn } from "child_process";
import { probeFile, getDuration, classifyMedia, getAudioCodec, ProbeResult } from "../ffmpeg/probe";
import { getPreset, Preset } from "../ffmpeg/presets";
import { buildCombineFilter, buildInputArgs, CombineInput } from "../ffmpeg/filters";
import { log, success, error, verbose } from "../utils/logger";

export interface CombineOptions {
  video?: string;
  images?: string[];
  audio?: string;
  imageDuration?: number;
  output: string;
  preset?: string;
  audioBitrate?: string;
  onProgress?: (percent: number) => void;
}

interface ParsedInput {
  type: "video" | "audio" | "image";
  path: string;
  duration?: number;
  probe: ProbeResult;
}

async function parseInputs(options: CombineOptions): Promise<ParsedInput[]> {
  const inputs: ParsedInput[] = [];
  const imageDuration = options.imageDuration ?? 5;

  if (options.video) {
    const probe = await probeFile(options.video);
    const mediaType = classifyMedia(probe);
    inputs.push({ type: mediaType, path: options.video, probe });
  }

  if (options.images) {
    for (const imgPath of options.images) {
      const probe = await probeFile(imgPath);
      const mediaType = classifyMedia(probe);
      inputs.push({ type: mediaType, path: imgPath, duration: imageDuration, probe });
    }
  }

  if (options.audio) {
    const probe = await probeFile(options.audio);
    const mediaType = classifyMedia(probe);
    inputs.push({ type: mediaType, path: options.audio, probe });
  }

  return inputs;
}

function getTotalDuration(parsedInputs: ParsedInput[], imageDuration: number): number {
  let total = 0;

  for (const input of parsedInputs) {
    if (input.type === "video") {
      total += getDuration(input.probe);
    } else if (input.type === "image") {
      total += imageDuration;
    }
  }

  // If no video/images, use audio duration
  if (total === 0) {
    const audioInput = parsedInputs.find((i) => i.type === "audio");
    if (audioInput) {
      total = getDuration(audioInput.probe);
    }
  }

  return total;
}

function buildFfmpegArgs(
  parsedInputs: ParsedInput[],
  preset: Preset,
  options: CombineOptions
): {
  args: string[];
  totalDuration: number;
} {
  const imageDuration = options.imageDuration ?? 5;
  const combineInputs: CombineInput[] = parsedInputs.map((i) => ({
    type: i.type,
    path: i.path,
    duration: i.duration,
  }));

  const { filterComplex } = buildCombineFilter(combineInputs, preset, imageDuration);
  const inputArgs = buildInputArgs(combineInputs, imageDuration);

  const videos = parsedInputs.filter((i) => i.type === "video" || i.type === "image");
  const audios = parsedInputs.filter((i) => i.type === "audio");
  const totalDuration = getTotalDuration(parsedInputs, imageDuration);

  const args: string[] = [];

  // Input args (loop flags + -i)
  args.push(...inputArgs);

  // Determine audio codec strategy per plan §9:
  // - If source is already AAC: -c:a copy
  // - Lossless source (wav, flac): 320k default
  // - Lossy source (mp3, etc.): 192k default
  let audioCodec = preset.audioCodec;
  let audioBitrate = options.audioBitrate || preset.audioBitrate;
  let audioCopy = false;

  if (audios.length === 1) {
    const audioProbe = audios[0].probe;
    const codec = getAudioCodec(audioProbe);
    if (codec === "aac") {
      audioCopy = true;
    } else if (codec === "pcm_s16le" || codec === "pcm_s24le" || codec === "flac") {
      audioBitrate = options.audioBitrate || "320k";
    }
  }

  // Video codec options
  const isStillImage = videos.length === 0; // pure image input
  args.push("-c:v", preset.videoCodec);
  if (isStillImage) {
    args.push("-tune", "stillimage");
    args.push("-framerate", "1");
  }

  args.push("-pix_fmt", preset.pixelFormat);
  args.push("-b:v", preset.videoBitrate);

  // Audio
  if (audios.length > 0) {
    if (audioCopy) {
      args.push("-c:a", "copy");
    } else {
      args.push("-c:a", audioCodec);
      args.push("-b:a", audioBitrate);
    }
  }

  // Use shortest for image+audio patterns (end when audio ends)
  if (videos.length === 0 && audios.length > 0) {
    args.push("-shortest");
  }

  // Map audio stream
  if (audios.length === 1) {
    const audioIdx = parsedInputs.findIndex((i) => i.type === "audio");
    args.push("-map", `${audioIdx}:a`);
  }

  // Map video output
  if (filterComplex) {
    args.push("-filter_complex", filterComplex);
    args.push("-map", "[outv]");
  } else {
    const videoIdx = parsedInputs.findIndex((i) => i.type === "video" || i.type === "image");
    if (videoIdx >= 0) {
      args.push("-map", `${videoIdx}:v`);
    }
  }

  // Progress output
  args.push("-progress", "pipe:1");
  args.push("-nostats");
  args.push("-y");

  // Output file
  args.push(options.output);

  return { args, totalDuration };
}

function parseProgressLine(line: string): number | null {
  // ffmpeg -progress output: "out_time_us=12345678" or "out_time=00:00:05.123"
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

export async function combine(options: CombineOptions): Promise<void> {
  const preset = getPreset(options.preset ?? "youtube-1080p");

  log("Probing input files...");
  const parsedInputs = await parseInputs(options);

  const { args, totalDuration } = buildFfmpegArgs(parsedInputs, preset, options);

  verbose(`ffmpeg args: ${args.join(" ")}`);
  verbose(`Estimated total duration: ${totalDuration.toFixed(2)}s`);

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
        // Extract last few lines of stderr for error info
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