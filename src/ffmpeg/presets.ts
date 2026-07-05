export interface Preset {
  name: string;
  description: string;
  width: number;
  height: number;
  fps: number;
  videoCodec: string;
  videoBitrate: string;
  audioCodec: string;
  audioBitrate: string;
  pixelFormat: string;
  /** For Shorts/content that should be vertical */
  vertical?: boolean;
}

// YouTube recommended encoding settings as of 2025:
// https://support.google.com/youtube/answer/1722171
export const presets: Record<string, Preset> = {
  "youtube-1080p": {
    name: "youtube-1080p",
    description: "YouTube 1080p HD (1920×1080, 16:9, 30fps)",
    width: 1920,
    height: 1080,
    fps: 30,
    videoCodec: "libx264",
    videoBitrate: "8M",
    audioCodec: "aac",
    audioBitrate: "192k",
    pixelFormat: "yuv420p",
  },
  "youtube-4k": {
    name: "youtube-4k",
    description: "YouTube 4K UHD (3840×2160, 16:9, 30fps)",
    width: 3840,
    height: 2160,
    fps: 30,
    videoCodec: "libx264",
    videoBitrate: "35M",
    audioCodec: "aac",
    audioBitrate: "192k",
    pixelFormat: "yuv420p",
  },
  "youtube-shorts": {
    name: "youtube-shorts",
    description: "YouTube Shorts (1080×1920, 9:16, 30fps)",
    width: 1080,
    height: 1920,
    fps: 30,
    videoCodec: "libx264",
    videoBitrate: "8M",
    audioCodec: "aac",
    audioBitrate: "192k",
    pixelFormat: "yuv420p",
    vertical: true,
  },
};

export const defaultPreset = "youtube-1080p";

export function getPreset(name: string): Preset {
  const preset = presets[name];
  if (!preset) {
    throw new Error(
      `Unknown preset "${name}". Available: ${Object.keys(presets).join(", ")}`
    );
  }
  return preset;
}