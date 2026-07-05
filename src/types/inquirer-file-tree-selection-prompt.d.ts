declare module "inquirer-file-tree-selection-prompt" {
  import { BasePrompt, ListQuestion } from "inquirer";

  interface FileTreeSelectionPromptOptions extends ListQuestion {
    root?: string;
    multiple?: boolean;
    onlyShowValid?: boolean;
    enableGoUpperDirectory?: boolean;
    hideRoot?: boolean;
    transformer?: (input: string) => string;
    validate?: (input: string) => boolean | string;
    filter?: (input: string) => string;
  }

  class FileTreeSelectionPrompt extends BasePrompt<FileTreeSelectionPromptOptions> {
    status: string;
    done: (value: string | string[]) => void;
  }

  export = FileTreeSelectionPrompt;
}