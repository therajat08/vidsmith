# Product Context

## Why This Project Exists
- The project is used to work with files like video, images, audio to genereate an end product which could be combinatino of these

## Problems It Solves
- So generally my flow is like i gather files first. These files are videos, audio and images. Then i decide on whether i have to loop over these files in end product or not. and based on the decision made i have to tweek the ffmpeg script to work with. This tweeking can be tedious job. I want to automate this stuff. 

## How It Should Work
- it should do the job of tweaking the ffmpeg script according to my requirement well
- other good to have things can be added in time like providing custom script for a scenario . Also saving it for future purpose


## User Experience Goals
- In terms of UX it would be cli based so minimal interface. 
- quick access to end result
- Can improve user experience with a cli file explorer so it becomes easier for user to select files
- Progress bars (cli-progress or ora for spinners) — ffmpeg jobs can take a while, users need feedback
- Input validation — check files exist, are valid media (via ffprobe), and give useful errors instead of ffmpeg's raw stderr dump
- A config file format (JSON or YAML) so users can define a "recipe" (which clips, images, audio, in what order, with what effects) instead of one giant CLI command
- Logging with levels (quiet/verbose) — ffmpeg output is noisy, you'll want to suppress it by default and show only on --verbose
