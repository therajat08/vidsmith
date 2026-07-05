import { spawnFfprobe } from "./spawn";

export interface StreamInfo {
  index: number;
  codec_type: "video" | "audio" | "subtitle" | "data" | "attachment";
  codec_name: string;
  width?: number;
  height?: number;
  duration?: string;
  sample_rate?: string;
  channels?: number;
  r_frame_rate?: string;
}

export interface ProbeResult {
  streams: StreamInfo[];
  format: {
    filename: string;
    format_name: string;
    duration: string;
    size: string;
    bit_rate: string;
  };
}

export type MediaType = "video" | "audio" | "image";

export function classifyMedia(probe: ProbeResult): MediaType {
  const hasVideo = probe.streams.some((s) => s.codec_type === "video");
  const hasAudio = probe.streams.some((s) => s.codec_type === "audio");

  if (hasVideo) {
    const videoStream = probe.streams.find((s) => s.codec_type === "video")!;
    const duration = parseFloat(probe.format.duration || "0");
    const fps = parseFps(videoStream.r_frame_rate || "0/1");

    // Image: single frame or very short duration with still-image codec
    if (
      duration < 0.1 ||
      fps <= 1 ||
      videoStream.codec_name === "mjpeg" ||
      videoStream.codec_name === "png" ||
      videoStream.codec_name === "webp"
    ) {
      return "image";
    }
    return "video";
  }

  if (hasAudio) {
    return "audio";
  }

  // Fallback: check format name for image formats
  const formatName = probe.format.format_name.toLowerCase();
  if (
    formatName.includes("image2") ||
    formatName.includes("png") ||
    formatName.includes("jpeg") ||
    formatName.includes("webp")
  ) {
    return "image";
  }

  return "video"; // default fallback
}

export function parseFps(rFrameRate: string): number {
  const parts = rFrameRate.split("/");
  if (parts.length === 2) {
    const num = parseFloat(parts[0]);
    const den = parseFloat(parts[1]);
    return den !== 0 ? num / den : 0;
  }
  return parseFloat(rFrameRate) || 0;
}

export async function probeFile(filePath: string): Promise<ProbeResult> {
  const result = await spawnFfprobe([
    "-v",
    "quiet",
    "-print_format",
    "json",
    "-show_format",
    "-show_streams",
    filePath,
  ]);

  if (result.code !== 0) {
    throw new Error(
      `ffprobe failed for "${filePath}": ${result.stderr || "unknown error"}`
    );
  }

  try {
    return JSON.parse(result.stdout) as ProbeResult;
  } catch {
    throw new Error(
      `Failed to parse ffprobe output for "${filePath}": ${result.stdout.slice(0, 200)}`
    );
  }
}

export function getDuration(probe: ProbeResult): number {
  return parseFloat(probe.format.duration || "0");
}

export function getResolution(
  probe: ProbeResult
): { width: number; height: number } | null {
  const videoStream = probe.streams.find((s) => s.codec_type === "video");
  if (videoStream && videoStream.width && videoStream.height) {
    return { width: videoStream.width, height: videoStream.height };
  }
  return null;
}

export function hasAudioStream(probe: ProbeResult): boolean {
  return probe.streams.some((s) => s.codec_type === "audio");
}

export function getAudioCodec(probe: ProbeResult): string | null {
  const audioStream = probe.streams.find((s) => s.codec_type === "audio");
  return audioStream?.codec_name ?? null;
}