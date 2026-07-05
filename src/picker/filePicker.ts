import inquirer from "inquirer";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const fileTreeSelection = require("inquirer-file-tree-selection-prompt");

inquirer.registerPrompt("file-tree-selection", fileTreeSelection);

export interface FilePickerOptions {
  message: string;
  mediaType: "video" | "audio" | "image";
  multiple?: boolean;
  root?: string;
}

function getExtensions(mediaType: string): RegExp {
  switch (mediaType) {
    case "video":
      return /\.(mp4|mov|avi|mkv|webm|flv|wmv|m4v)$/i;
    case "audio":
      return /\.(mp3|wav|aac|flac|ogg|wma|m4a|opus)$/i;
    case "image":
      return /\.(jpg|jpeg|png|gif|bmp|webp|tiff|svg)$/i;
    default:
      return /./;
  }
}

export async function pickFile(
  options: FilePickerOptions
): Promise<string | null> {
  const extensionPattern = getExtensions(options.mediaType);

  const answers = await inquirer.prompt([
    {
      type: "file-tree-selection",
      name: "file",
      message: options.message,
      root: options.root || process.cwd(),
      multiple: false,
      enableGoUpperDirectory: true,
      onlyShowValid: false,
      validate: (input: string) => {
        if (!input) return "Select a file";
        return true;
      },
      transformer: (input: string) => {
        return input;
      },
    },
  ] as unknown[]);

  return (answers as { file: string }).file || null;
}

export async function pickMultipleFiles(
  options: FilePickerOptions
): Promise<string[]> {
  const extensionPattern = getExtensions(options.mediaType);

  const answers = await inquirer.prompt([
    {
      type: "file-tree-selection",
      name: "files",
      message: options.message,
      root: options.root || process.cwd(),
      multiple: true,
      enableGoUpperDirectory: true,
      onlyShowValid: false,
      validate: (input: string) => {
        return true;
      },
    },
  ] as unknown[]);

  const result = (answers as { files: string | string[] }).files;
  if (!result) return [];
  return Array.isArray(result) ? result : [result];
}