import { Preset } from "./presets";

export interface CombineInput {
  type: "video" | "audio" | "image";
  path: string;
  duration?: number;
}

/**
 * Build scale + crop filter for fitting content to preset resolution.
 * Always normalizes to preset dimensions.
 */
export function buildScaleFilter(preset: Preset): string {
  const { width, height } = preset;
  return `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}`;
}

/**
 * Build a filter_complex string for combining one or more video/image inputs
 * with an optional audio input.
 *
 * Strategy:
 * - Single image: use -loop 1 approach (no filter_complex needed for video)
 * - Multiple images: concat in filter_complex
 * - Video + images: concat video with image segments
 * - Audio: map directly, no filter needed for simple combine
 */
export function buildCombineFilter(
  inputs: CombineInput[],
  preset: Preset,
  imageDuration: number
): {
  filterComplex: string | null;
  inputArgs: string[];
} {
  const videos = inputs.filter((i) => i.type === "video");
  const images = inputs.filter((i) => i.type === "image");
  const audio = inputs.filter((i) => i.type === "audio");

  // Simplest case: single video + audio
  if (videos.length === 1 && images.length === 0 && audio.length <= 1) {
    return { filterComplex: null, inputArgs: [] };
  }

  // Image-only case (no video clips) — use concat filter
  if (videos.length === 0 && images.length > 0) {
    const scaleFilter = buildScaleFilter(preset);
    const segments: string[] = [];
    const inputLabels: string[] = [];

    images.forEach((_, i) => {
      inputLabels.push(`[${i}:v]`);
    });

    // Scale each image, set fps, then trim to duration
    const scaled: string[] = inputLabels.map(
      (label, i) =>
        `${label}${scaleFilter},fps=${preset.fps},settb=AVTB,trim=duration=${imageDuration},setpts=PTS-STARTPTS[v${i}]`
    );

    const concatInputs = images.map((_, i) => `[v${i}]`).join("");
    const concat = `${concatInputs}concat=n=${images.length}:v=1:a=0[outv]`;

    const filterComplex = [...scaled, concat].join(";");
    return { filterComplex, inputArgs: [] };
  }

  // Mixed: video + images — concat them in order
  const hasMix = videos.length > 0 && images.length > 0;
  if (hasMix) {
    const scaleFilter = buildScaleFilter(preset);
    const allVisuals: ("video" | "image")[] = [
      ...videos.map(() => "video" as const),
      ...images.map(() => "image" as const),
    ];

    let vidIdx = 0;
    let imgIdx = videos.length; // image inputs start after video inputs
    const segments: string[] = [];
    const concatLabels: string[] = [];

    allVisuals.forEach((type, i) => {
      if (type === "video") {
        const label = `[${vidIdx}:v]`;
        segments.push(
          `${label}${scaleFilter},fps=${preset.fps},setpts=PTS-STARTPTS[vv${i}]`
        );
        concatLabels.push(`[vv${i}]`);
        vidIdx++;
      } else {
        const imgLabel = `[${imgIdx}:v]`;
        segments.push(
          `${imgLabel}${scaleFilter},fps=${preset.fps},settb=AVTB,trim=duration=${imageDuration},setpts=PTS-STARTPTS[vi${i}]`
        );
        concatLabels.push(`[vi${i}]`);
        imgIdx++;
      }
    });

    const concat = `${concatLabels.join("")}concat=n=${allVisuals.length}:v=1:a=0[outv]`;
    const filterComplex = [...segments, concat].join(";");
    return { filterComplex, inputArgs: [] };
  }

  return { filterComplex: null, inputArgs: [] };
}

/**
 * Determine input args for ffmpeg based on input type.
 * Images get -loop 1 -framerate 1 -t <duration>.
 * Video/audio get standard -i <path>.
 */
export function buildInputArgs(
  inputs: CombineInput[],
  imageDuration: number
): string[] {
  const args: string[] = [];
  const videoCount = inputs.filter((i) => i.type === "video").length;

  inputs.forEach((input, i) => {
    if (input.type === "image") {
      // Loop the image input
      args.push("-loop", "1");
      args.push("-framerate", "1");
      // If only images (no video), set per-image time
      if (videoCount === 0) {
        args.push("-t", String(imageDuration));
      }
      args.push("-i", input.path);
    } else {
      args.push("-i", input.path);
    }
  });

  return args;
}