# vidsmith — Build Plan

A CLI tool for combining video, images, and audio into YouTube-ready videos, powered by ffmpeg. This document is the spec for building v1. Give this to Cline in Plan Mode as the starting brief.

## 1. Goal

Build a Node.js CLI (`vidsmith`) that lets a user combine video clips, still images, and audio tracks into a single output video that meets YouTube's accepted quality specs — without needing to remember ffmpeg flags. Files can be selected either via CLI flags (scriptable), an interactive terminal file browser (casual use), or a guided step-by-step wizard built around reusable "recipes" for common patterns (see section 11).

## 2. Non-goals for v1

Keep these explicitly out of scope until the core works end-to-end:

- No GUI — terminal only
- No video transitions/effects library (crossfades, Ken Burns, etc.) — plain cuts only for v1
- No cloud upload / YouTube API integration — this tool only produces a local file
- No Windows-specific packaging — target macOS/Linux first, Windows compatibility is a bonus not a requirement

## 3. Tech stack

- **Language:** TypeScript (strict mode on)
- **Runtime:** Node.js (v18+)
- **Build tooling:** `tsup` — compiles `src/` to `dist/` (ESM or CJS, pick one and stay consistent; CJS is the safer default given some CLI-ecosystem packages, like the inquirer prompt plugin, are still CJS-first)
- **Dev workflow:** `tsx` for running the CLI directly against `.ts` source during development (no compile step needed while iterating)
- **CLI framework:** `commander` (has its own types, no `@types` package needed)
- **ffmpeg invocation:** `child_process.spawn` directly (not `fluent-ffmpeg`) — gives full control over filter graphs, which this project needs a lot of
- **Media inspection:** `ffprobe` (ships with ffmpeg) via spawn, parse JSON output (`-print_format json`)
- **Interactive file picker:** `inquirer` (pin to v8.x — v9+ dropped `registerPrompt`) + `inquirer-file-tree-selection-prompt`. Neither has official TypeScript types — write a small `src/types/inquirer-file-tree-selection-prompt.d.ts` ambient declaration file for the plugin (just enough to type the options object you actually use), and use `@types/inquirer` (v8-compatible version) for the base package
- **Progress feedback:** `cli-progress` for determinate progress (parse ffmpeg's `-progress` pipe output; `@types/cli-progress` exists), `ora` for indeterminate spinners (ships its own types, ESM-only — see note below)
- **Config files:** plain JSON, validated with `zod` (gives you both runtime validation and inferred TS types from a single schema — worth it here instead of hand-rolling)
- **Testing:** `vitest` (native TS support, no ts-jest config needed)
- **Linting:** `eslint` + `typescript-eslint`

**Module system note:** `ora` (and some other modern CLI packages) are ESM-only. If you build to CJS with `tsup`, you'll need to dynamically `import()` those packages instead of a top-level `import`/`require`. Decide this in Milestone 0 rather than discovering it mid-build — either commit to full ESM output from the start (cleaner, but double-check `inquirer-file-tree-selection-prompt`'s CJS-only export still interops correctly) or plan for the dynamic-import workaround on the handful of ESM-only deps.

## 4. Project structure

```
vidsmith/
├── bin/
│   └── vidsmith.js              # thin shebang entry point — requires dist/cli.js after build
├── src/
│   ├── cli.ts                   # commander setup, registers all commands
│   ├── commands/
│   │   ├── combine.ts           # thin CLI wrapper — parses flags, calls core/combineService.ts
│   │   ├── loop.ts              # thin CLI wrapper — parses flags, calls core/loopService.ts
│   │   ├── run.ts               # executes a job from a config file
│   │   ├── wizard.ts            # entry point for `vidsmith wizard`
│   │   └── doctor.ts            # checks ffmpeg/ffprobe are installed & working
│   ├── core/
│   │   ├── combineService.ts    # the actual combine logic — used by commands/combine.ts, run.ts, AND the wizard
│   │   └── loopService.ts       # the actual loop logic — used by commands/loop.ts AND the wizard
│   ├── ffmpeg/
│   │   ├── spawn.ts             # wraps child_process.spawn, handles stdout/stderr, progress parsing
│   │   ├── probe.ts             # ffprobe wrapper — get duration, resolution, codec of a file
│   │   ├── presets.ts           # youtube-1080p, youtube-4k, youtube-shorts definitions
│   │   └── filters.ts           # builds filter_complex strings for combining video+image+audio
│   ├── picker/
│   │   └── filePicker.ts        # wraps inquirer-file-tree-selection-prompt with vidsmith's defaults (extension filters, multiple, etc.)
│   ├── wizard/
│   │   ├── engine.ts            # step runner: manages current step index, answers state, back/redo/cancel navigation
│   │   ├── types.ts             # Recipe and Step interfaces
│   │   └── recipes/
│   │       ├── index.ts         # registry of all built-in recipes, shown in the "pick a recipe" menu
│   │       ├── imageAudioLoop.ts    # matches the author's most common pattern (see section 11)
│   │       └── videoImagesAudio.ts  # general combine recipe
│   ├── config/
│   │   ├── schema.ts            # zod schema for job config JSON, exports inferred type
│   │   └── loadConfig.ts
│   ├── types/
│   │   └── inquirer-file-tree-selection-prompt.d.ts   # ambient module declaration (untyped package)
│   └── utils/
│       ├── logger.ts            # quiet/verbose logging wrapper
│       └── validate.ts          # file existence/type checks shared across commands
├── test/
│   └── ...                      # mirrors src/ structure, one *.test.ts per module
├── dist/                        # build output, gitignored
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── README.md
└── .eslintrc.cjs
```

**On `bin/vidsmith.js` staying plain JS:** the actual executable Node loads via the `bin` field needs to run without a compile step being present at install time. Simplest approach: keep `bin/vidsmith.js` as a tiny hand-written `.js` file (just a shebang + `require("../dist/cli.js")`), and have `src/cli.ts` contain all the real logic. `npm run build` (via `tsup`) must run before publishing so `dist/` exists in the published package — add a `prepublishOnly` script for this so it can't be forgotten.

## 5. Milestones

Build in this order. Each milestone should be independently runnable and testable before moving to the next — don't let Cline jump ahead to later milestones before earlier ones work.

### Milestone 0 — Scaffold
- `package.json` with `bin` field pointing to `bin/vidsmith.js`, plus `build`, `dev`, `test`, and `prepublishOnly` scripts
- `tsconfig.json` with strict mode on, targeting a reasonably modern Node.js output (e.g. ES2022)
- `tsup.config.ts` set up to build `src/cli.ts` → `dist/cli.js`
- Decide and lock the ESM-vs-CJS question from section 3 here, before writing any other code
- `commander` wired up with a `--version` and `--help`, and a stub `doctor` command
- `doctor` command: shells out to `ffmpeg -version` and `ffprobe -version`, prints clear pass/fail with install instructions if missing
- **Acceptance:** both `npm run dev -- doctor` (via `tsx`, no build step) and `npm run build && npm link && vidsmith doctor` report ffmpeg status correctly on a machine with ffmpeg installed and one without (simulate by renaming the binary temporarily)

### Milestone 1 — Basic combine (video + audio, no images yet)
- `vidsmith combine --video <path> --audio <path> --output <path>`
- Uses ffprobe to check both files are valid media before touching ffmpeg
- Build the combine logic inside `core/combineService.ts` from the start (not directly in `commands/combine.ts`) — `commands/combine.ts` should only parse flags and call the service. This matters later: the wizard (Milestone 7) calls the same service, so getting this separation right now avoids a painful refactor
- Builds and runs a basic ffmpeg command: replace/mux audio onto the video, re-encode to H.264/AAC/yuv420p, output MP4
- Show a progress bar driven by ffmpeg's `-progress pipe:1` output compared against the known duration from ffprobe
- **Acceptance:** running the command on a sample video + audio file produces a playable MP4 that YouTube's format checker (or just VLC/mpv playback) accepts

### Milestone 2 — Add images to the combine flow
- Extend `combine` to accept `--images <path...>` with a `--image-duration <seconds>` (default per image)
- Build the correct filter_complex to sequence images as video segments and concatenate with the main video
- **Acceptance:** combine video + 2-3 images + audio into one output, images appear as expected durations, no audio/video sync drift

### Milestone 3 — YouTube export presets
- Implement `presets.js` with `youtube-1080p`, `youtube-4k`, `youtube-shorts` — each defining resolution, fps, bitrate, codec settings
- `combine` and `loop` accept `--preset <name>`, applies output settings on top of whatever inputs were given (including scaling/padding to fit aspect ratio)
- **Acceptance:** output files from each preset match expected resolution/codec when inspected with ffprobe

### Milestone 4 — Loop command
- `vidsmith loop --input <path> --duration <seconds> --output <path>`
- Works for both video and audio inputs (detect via ffprobe)
- Handles both looping shorter-than-target and trimming longer-than-target inputs
- **Acceptance:** looped output has the exact requested duration (within a small tolerance) and no visible/audible seam at the loop point for simple test clips

### Milestone 5 — Interactive file picker
- `filePicker.js` wraps `inquirer-file-tree-selection-prompt` with vidsmith defaults: extension filtering per media type (video/image/audio), `enableGoUpperDirectory: true`
- If `combine` or `loop` is run with missing required file arguments, fall back to prompting interactively instead of erroring
- **Acceptance:** running `vidsmith combine` with zero flags walks the user through picking video → images → audio → output path, and produces the same result as passing flags directly

### Milestone 6 — Config file / job runner
- `schema.js` defines and validates the job JSON shape (see README example)
- `vidsmith run --config <path>` loads, validates, and executes a job end-to-end
- **Acceptance:** a saved config file produces an identical output to the equivalent manual `combine` command

### Milestone 7 — Wizard mode (recipes)
- Build `wizard/engine.ts`: a step runner that holds `currentStepIndex` and an accumulating `answers` object, and after each step's prompt, shows a short confirmation menu (`Continue` / `Redo this step` / `Go back` / `Cancel`) before advancing — see section 11 for the full design and worked example
- Build 2 built-in recipes to start: `imageAudioLoop` (matches the author's actual most-used pattern — see section 9) and `videoImagesAudio` (general combine)
- `vidsmith wizard` — first screen lists available recipes (via a `list` prompt), then hands off to the engine to run that recipe's steps
- Every recipe step delegates the actual media work to `core/combineService.ts` / `core/loopService.ts` — the wizard never talks to ffmpeg directly
- **Acceptance:** running `vidsmith wizard`, picking the image+audio recipe, going back at least once mid-flow to change an earlier answer, and completing it produces the same output file as the equivalent direct `combine`/`loop` command with matching flags

## 6. Command reference (target v1 surface)

```
vidsmith doctor
vidsmith combine [--video <path>] [--images <path...>] [--audio <path>] [--image-duration <secs>] --output <path> [--preset <name>]
vidsmith loop --input <path> --duration <secs> --output <path> [--preset <name>]
vidsmith run --config <path>
vidsmith wizard
```

Any command missing a required file path should drop into the interactive picker rather than erroring immediately.

## 7. Job config schema (draft, refine during Milestone 6)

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

## 8. Open decisions to make before/during build (flag these, don't silently assume)

- Exact bitrate values per preset (look up YouTube's current recommended encoding settings rather than guessing)
- Whether `loop` re-encodes or uses stream-copy concat where possible (stream copy is faster but less flexible — needs matching codecs)

## 9. Reference ffmpeg patterns (from real past usage — informs `filters.ts` and `probe.ts`)

These are commands the project's author has actually used and relied on. They represent the single most common real workflow: **one static image looped for the duration of an audio track** (not necessarily multiple video clips). Treat this as a first-class case, not an edge case of the general `combine` command.

```bash
# Video source, audio-only stream used from it
ffmpeg -loop 1 -framerate 1 -i background.png -i white_noise.mp4 \
  -map 0:v -map 1:a -c:v libx264 -tune stillimage -pix_fmt yuv420p \
  -c:a copy -shortest final_upload_video.mp4

# Image + mp3, forced resolution
ffmpeg -loop 1 -i 2.png -i granular_fireplace_1hour.mp3 \
  -vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080" \
  -c:v libx264 -tune stillimage -c:a aac -b:a 192k -pix_fmt yuv420p \
  -shortest youtube_final.mp4

# Image + wav, higher audio bitrate
ffmpeg -loop 1 -i 1.png -i loud_brown_noise.wav \
  -c:v libx264 -tune stillimage -c:a aac -b:a 320k -pix_fmt yuv420p \
  -shortest output_video.mp4
```

**Key lesson embedded in the first command:** `white_noise.mp4` is an audio file with an `.mp4` extension — only its audio stream is used (`-map 1:a`). This means **file-type detection must be based on `ffprobe`'s actual stream report, never on file extension.** `probe.ts` should classify an input as video/audio/image by inspecting its streams, and both the extension filters in `filePicker.ts` and the validation logic in `validate.ts` should treat extension as a soft hint (for filtering the picker's visible list) but never as the source of truth for how a file gets muxed.

### Standardized defaults to build into `filters.ts` (image+audio → video path)

These three commands are inconsistent with each other in ways that should NOT be carried forward as user-facing quirks — standardize on:

- **Framerate:** always force a low fps for any output built from a single looped still image. Default `1`, exposed as an overridable option. (Static content re-encoded at ~25fps by default wastes encode time and file size for zero visual gain.)
- **Scale/crop:** always apply `scale=<w>:<h>:force_original_aspect_ratio=increase,crop=<w>:<h>` using the active preset's target resolution — regardless of the source image's actual dimensions. Don't make this conditional on whether the source "looks like" it already matches; always normalize.
- **Audio codec decision:** probe the input's audio stream. If it's already AAC and otherwise container-compatible, use `-c:a copy` (faster, no quality loss — matches the first reference command). Otherwise transcode to AAC with bitrate chosen by source quality tier: lossy source (mp3, etc.) → 192k default; lossless source (wav, flac) → 320k default. Both bitrates should be overridable flags, not hardcoded.
- **`-tune stillimage`:** always applied automatically whenever the video input is a single looped image (never needs to be a user-facing flag — it's just correct in that case).

### Milestone note

Given this is the author's actual most-used pattern, consider doing **image + audio → video** (no separate "video clip" input) as the very first working slice inside Milestone 1, before generalizing to video+audio. It's a strict subset of the combine logic and gets something genuinely useful working end-to-end fastest.

## 11. Wizard / recipe mode — design

### Concept

`vidsmith wizard` is a guided alternative to typing flags. First screen: pick a saved recipe from a list. Each recipe then walks through its own ordered steps, asking for one input at a time (file, files, number, choice), with the ability to go back and change a previous answer before the final ffmpeg command is built and run.

### Recipe & step types

```typescript
interface Recipe {
  id: string;
  name: string;                 // shown in the recipe-picker list
  description: string;          // one-line summary shown under the name
  steps: Step[];
  run: (answers: Record<string, unknown>) => Promise<void>; // calls into core/*Service.ts
}

type Step =
  | { id: string; kind: "file"; prompt: string; mediaType: "video" | "audio" | "image" }
  | { id: string; kind: "files"; prompt: string; mediaType: "video" | "audio" | "image" } // multi-select
  | { id: string; kind: "number"; prompt: string; min?: number; max?: number; default?: number; optional?: boolean }
  | { id: string; kind: "select"; prompt: string; choices: string[] }
  | { id: string; kind: "text"; prompt: string; default?: string };
```

Each step's `kind` maps to a specific prompt implementation: `file`/`files` use `filePicker.ts` (the `inquirer-file-tree-selection-prompt` wrapper), `number`/`text` use plain `inquirer` `input` prompts with validation, `select` uses `inquirer`'s `list` prompt.

### Navigation engine

Since `inquirer` prompts are one-shot (no native "previous step" support), `engine.ts` implements its own loop rather than firing off a static array of prompts:

1. Run the prompt for `steps[currentStepIndex]`, store the answer.
2. Show a short follow-up menu: **Continue** (default) / **Redo this step** / **Go back to previous step** / **Cancel wizard**.
3. Branch: `Continue` → `currentStepIndex++`; `Redo` → re-run step 1 without advancing; `Go back` → `currentStepIndex--` (re-showing that step's previous answer as the default value, if the prompt type supports it); `Cancel` → exit cleanly with no file written.
4. When `currentStepIndex` passes the last step, show a final summary of all answers and a **Confirm & run** / **Go back** choice before actually invoking the core service and starting ffmpeg.

This costs one extra keypress per step but needs nothing beyond what's already in the dependency list, and avoids fragile raw-keystroke interception (which gets especially messy inside the file-tree picker's own keyboard handling).

### Worked example: `imageAudioLoop` recipe (matches the author's actual workflow)

1. **Step — files:** "Select audio file(s) to use" (multi-select; if more than one is chosen, concatenate them in the order selected)
2. **Step — files:** "Select image(s) to display" (multi-select)
3. **Step — number (optional):** "How many seconds should each image display?" (blank → split total duration evenly across images — see decision above)
4. **Step — number:** "How many times should the audio loop?" (default `1`) — this is the value that ultimately decides output duration: `total_duration = single_pass_audio_duration × loop_count`
5. **Step — select:** "Choose an export preset" (`youtube-1080p` / `youtube-4k` / `youtube-shorts`)
6. **Step — text:** "Output filename" (default suggested from the first audio file's name)
7. **Final summary + confirm**, then `run()` hands the collected answers to `core/loopService.ts` (loop the audio first if `loop_count > 1`, then delegate to `core/combineService.ts`'s image+audio path from section 9) to build and execute the actual ffmpeg command, with the same progress bar used by the direct `loop`/`combine` commands.

**Decision — multiple images in this recipe:** add a step asking for **per-image display duration**, with an empty/skipped answer falling back to an even split of the total duration across all selected images. Concretely:

- **Step — number (optional):** "How many seconds should each image display? (leave blank to split time evenly)"
- If answered: each image gets that fixed duration (images repeat/cycle if their combined duration is shorter than the total audio duration, or the sequence simply ends early and holds on the last frame if it's not meant to loop — decide which behavior during Milestone 7 build, but default to holding the last frame rather than silently cycling, since unexpected repeats are more surprising than a static final frame)
- If left blank: `total_duration ÷ number_of_images`, same as today's default assumption

This becomes **Step 3** in the worked example below, shifting the loop-count and later steps down by one.

### Where recipes live for v1

Built-in only, defined as TypeScript objects in `src/wizard/recipes/*.ts`, registered in `src/wizard/recipes/index.ts`. This keeps v1 scope contained.

### Stretch goal (post-v1): user-authored recipes

Once the built-in recipe format is proven out, it should be straightforward to let users define their own recipes as JSON files (same shape as the `Recipe`/`Step` interfaces minus the `run` function, which would instead reference a named core service + fixed args) stored in something like `~/.vidsmith/recipes/`. Not part of v1 — flagged here so the `Recipe` interface is designed with this in mind rather than needing a rewrite later.

## 12. Suggested first prompt to give Cline in Plan Mode

> Read vidsmith-plan.md. Propose the file/folder structure, package.json, tsconfig.json, and tsup config for Milestone 0 only. Don't write the later milestones yet — just get the TypeScript scaffold, build/dev scripts, and `doctor` command working first. Confirm the ESM-vs-CJS decision from section 3 before writing code, and ask me before adding any dependency not already listed in section 3.
