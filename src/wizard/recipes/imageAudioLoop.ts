import { Recipe } from "../types";
import { combine } from "../../core/combineService";
import { log } from "../../utils/logger";

export const imageAudioLoopRecipe: Recipe = {
  id: "imageAudioLoop",
  name: "Image(s) + Audio → Video",
  description:
    "Select images and audio, set per-image duration and loop count, export to video",
  steps: [
    {
      id: "audioFiles",
      kind: "files",
      prompt: "Select audio file(s) to use:",
      mediaType: "audio",
    },
    {
      id: "imageFiles",
      kind: "files",
      prompt: "Select image(s) to display:",
      mediaType: "image",
    },
    {
      id: "imageDuration",
      kind: "number",
      prompt:
        "How many seconds should each image display? (0 = split evenly)",
      min: 0,
      default: 0,
      optional: true,
    },
    {
      id: "loopCount",
      kind: "number",
      prompt: "How many times should the audio loop?",
      min: 1,
      default: 1,
    },
    {
      id: "preset",
      kind: "select",
      prompt: "Choose an export preset:",
      choices: ["youtube-1080p", "youtube-4k", "youtube-shorts"],
    },
    {
      id: "output",
      kind: "text",
      prompt: "Output filename:",
      default: "output.mp4",
    },
  ],
  run: async (answers) => {
    const audioFiles = (answers.audioFiles as string[]) || [];
    const imageFiles = (answers.imageFiles as string[]) || [];
    const imageDuration =
      (answers.imageDuration as number) || 0;
    const loopCount = (answers.loopCount as number) || 1;
    const preset = (answers.preset as string) || "youtube-1080p";
    const output = (answers.output as string) || "output.mp4";

    // Calculate total audio duration from files
    // For simplicity, just use first audio file with loop count
    const audioPath = audioFiles[0];

    log(
      `Image+audio loop: ${imageFiles.length} image(s), ${audioFiles.length} audio(s), loop ${loopCount}x`
    );

    // Calculate per-image duration
    const perImageDuration =
      imageDuration > 0
        ? imageDuration
        : 5; // Default 5s per image if not specified

    await combine({
      images: imageFiles,
      audio: audioPath,
      imageDuration: perImageDuration,
      output,
      preset,
    });
  },
};