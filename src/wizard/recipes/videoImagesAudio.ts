import { Recipe } from "../types";
import { combine } from "../../core/combineService";
import { log } from "../../utils/logger";

export const videoImagesAudioRecipe: Recipe = {
  id: "videoImagesAudio",
  name: "Video + Images + Audio → Video",
  description:
    "Combine a video clip, images, and audio track into a single video",
  steps: [
    {
      id: "videoFile",
      kind: "file",
      prompt: "Select a video file:",
      mediaType: "video",
    },
    {
      id: "imageFiles",
      kind: "files",
      prompt: "Select image(s) to include (optional, Esc to skip):",
      mediaType: "image",
    },
    {
      id: "audioFile",
      kind: "file",
      prompt: "Select an audio file:",
      mediaType: "audio",
    },
    {
      id: "imageDuration",
      kind: "number",
      prompt: "Duration per image in seconds:",
      min: 1,
      default: 5,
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
    const videoFile = answers.videoFile as string | null;
    const imageFiles = (answers.imageFiles as string[]) || [];
    const audioFile = answers.audioFile as string | null;
    const imageDuration = (answers.imageDuration as number) || 5;
    const preset = (answers.preset as string) || "youtube-1080p";
    const output = (answers.output as string) || "output.mp4";

    log(
      `Combining: ${videoFile ? "1 video" : "no video"}, ${imageFiles.length} image(s), ${audioFile ? "1 audio" : "no audio"}`
    );

    await combine({
      video: videoFile || undefined,
      images: imageFiles.length > 0 ? imageFiles : undefined,
      audio: audioFile || undefined,
      imageDuration,
      output,
      preset,
    });
  },
};