import { loadConfig } from "../config/loadConfig";
import { runCombine } from "./combine";
import { log, error } from "../utils/logger";

export async function runJob(configPath: string): Promise<void> {
  log(`Loading config from: ${configPath}`);
  const config = loadConfig(configPath);

  const video = config.inputs.find((i) => i.type === "video");
  const images = config.inputs.filter((i) => i.type === "image");
  const audio = config.inputs.find((i) => i.type === "audio");

  const imageDuration = images.length > 0 ? (images[0].duration ?? 5) : undefined;

  await runCombine({
    video: video?.path,
    images: images.map((i) => i.path),
    audio: audio?.path,
    imageDuration,
    output: config.output,
    preset: config.preset,
  });
}