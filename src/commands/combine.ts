import { combine, CombineOptions } from "../core/combineService";
import { log, success, error, verbose } from "../utils/logger";

export async function runCombine(options: CombineOptions): Promise<void> {
  const startTime = Date.now();

  let lastProgressLog = 0;
  await combine({
    ...options,
    onProgress: (percent) => {
      // Log every 10% to avoid spamming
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