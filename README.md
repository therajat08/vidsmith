# vidsmith

A CLI tool for combining video, images, and audio into YouTube-ready videos — powered by ffmpeg.

## What it does

`vidsmith` is a simple, script-friendly command-line tool for common video assembly tasks:

- **Combine** video, image, and audio inputs into a single output video
- **Loop** clips or audio to match a target duration
- **Run custom scripts** as part of a processing pipeline
- **Export presets** tuned to formats YouTube accepts without re-encoding surprises (1080p, 4K, Shorts/vertical)

It's a thin, opinionated wrapper around `ffmpeg` — it doesn't try to replace it, just make the common jobs less painful to type out by hand.

## Requirements

- [Node.js](https://nodejs.org/) v18 or later
- [ffmpeg](https://ffmpeg.org/) installed and available on your `PATH`
  - macOS: `brew install ffmpeg`
  - Ubuntu/Debian: `sudo apt install ffmpeg`
  - Windows: [download a build](https://www.gyan.dev/ffmpeg/builds/) and add it to `PATH`

Run `vidsmith doctor` after install to confirm ffmpeg is detected correctly.

## Installation

```bash
npm install -g vidsmith
```

Or run without installing:

```bash
npx vidsmith <command>
```

## Usage

```bash
vidsmith <command> [options]
```

### Combine media into a video

```bash
vidsmith combine \
  --video intro.mp4 \
  --images photo1.jpg photo2.jpg \
  --audio track.mp3 \
  --output final.mp4 \
  --preset youtube-1080p
```

### Loop a clip or audio track to a target length

```bash
vidsmith loop --input clip.mp4 --duration 60 --output looped.mp4
```

### Run a custom script as a pipeline step

```bash
vidsmith run-script ./scripts/my-transform.js --input raw.mp4 --output processed.mp4
```

### Check your ffmpeg setup

```bash
vidsmith doctor
```

Run `vidsmith <command> --help` for full options on any command.

## Export presets

| Preset | Resolution | Aspect ratio | FPS | Video codec | Audio codec |
|---|---|---|---|---|---|
| `youtube-1080p` | 1920×1080 | 16:9 | 30 | H.264 (yuv420p) | AAC, 48kHz stereo |
| `youtube-4k` | 3840×2160 | 16:9 | 30/60 | H.264 (yuv420p) | AAC, 48kHz stereo |
| `youtube-shorts` | 1080×1920 | 9:16 | 30 | H.264 (yuv420p) | AAC, 48kHz stereo |

These presets set sensible bitrate, pixel format, and container defaults so exports are accepted cleanly by YouTube without manual tuning. You can override any individual setting with explicit flags.

## Configuration files

Instead of long command lines, you can define a job as a config file:

```json
{
  "output": "final.mp4",
  "preset": "youtube-1080p",
  "inputs": [
    { "type": "video", "path": "intro.mp4" },
    { "type": "image", "path": "photo1.jpg", "duration": 3 },
    { "type": "audio", "path": "track.mp3" }
  ]
}
```

```bash
vidsmith run --config job.json
```

## Roadmap

- [ ] Basic combine (video + image + audio → single output)
- [ ] Looping support for short clips/audio
- [ ] YouTube export presets (1080p, 4K, Shorts)
- [ ] Config file / job definition support
- [ ] Custom script execution step
- [ ] Watermark / overlay support
- [ ] Batch processing (multiple jobs in one run)
- [ ] Progress reporting during ffmpeg execution

## Development

```bash
git clone <your-repo-url>
cd vidsmith
npm install
npm link   # makes `vidsmith` available globally from your local checkout
```

## License

MIT