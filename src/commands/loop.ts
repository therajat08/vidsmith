import { loop, LoopOptions } from "../core/loopService";
import { verbose } from "../utils/logger";

export async function runLoop(options: LoopOptions): Promise<void> {
  const startTime = Date.now();

  let lastProgressLog = 0;
  await loop({
    ...options,
    onProgress: (percent) => {
      if (percent - lastProgressLog >= 10 || percent === 100) {
        lastProgressLog = percent;
        process.stdout.write(`\rProgress: ${percent}%`);
        if (percent === 100) {
          process.stdout.write("\n");
        }
      }
    },
  });

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  verbose(`Completed in ${elapsed}s`);
}