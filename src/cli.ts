import { Command } from "commander";

const program = new Command();

program
  .name("vidsmith")
  .description(
    "CLI tool for combining video, images, and audio into YouTube-ready videos — powered by ffmpeg"
  )
  .version("0.1.0");

program
  .command("doctor")
  .description("Check that ffmpeg and ffprobe are installed and working")
  .action(async () => {
    const { doctor } = await import("./commands/doctor");
    await doctor();
  });

program
  .command("combine")
  .description("Combine video, images, and audio into a single output video")
  .option("--video <path>", "Path to video input file")
  .option("--images <paths...>", "Path(s) to image input file(s)")
  .option("--audio <path>", "Path to audio input file")
  .option("--image-duration <seconds>", "Duration per image in seconds", "5")
  .option("--output <path>", "Output file path")
  .option("--preset <name>", "Export preset name", "youtube-1080p")
  .option("--audio-bitrate <bitrate>", "Audio bitrate (e.g. 192k, 320k)")
  .action(async (options) => {
    const { runCombine } = await import("./commands/combine");
    await runCombine({
      video: options.video,
      images: options.images,
      audio: options.audio,
      imageDuration: options.imageDuration ? parseInt(options.imageDuration, 10) : undefined,
      output: options.output,
      preset: options.preset,
      audioBitrate: options.audioBitrate,
    });
  });

program
  .command("loop")
  .description("Loop a video or audio clip to a target duration")
  .requiredOption("--input <path>", "Path to input file")
  .requiredOption("--duration <seconds>", "Target duration in seconds")
  .requiredOption("--output <path>", "Output file path")
  .option("--preset <name>", "Export preset name", "youtube-1080p")
  .action(async (options) => {
    const { runLoop } = await import("./commands/loop");
    await runLoop({
      input: options.input,
      duration: parseFloat(options.duration),
      output: options.output,
      preset: options.preset,
    });
  });

program
  .command("run")
  .description("Execute a job from a config file")
  .requiredOption("--config <path>", "Path to config JSON file")
  .action(async (options) => {
    const { runJob } = await import("./commands/run");
    await runJob(options.config);
  });

program
  .command("wizard")
  .description("Guided step-by-step recipe-based video creation")
  .action(async () => {
    const { runWizard } = await import("./commands/wizard");
    await runWizard();
  });

program.parse(process.argv);
