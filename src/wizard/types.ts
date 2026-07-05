export interface Recipe {
  id: string;
  name: string;
  description: string;
  steps: Step[];
  run: (answers: Record<string, unknown>) => Promise<void>;
}

export type Step =
  | {
      id: string;
      kind: "file";
      prompt: string;
      mediaType: "video" | "audio" | "image";
    }
  | {
      id: string;
      kind: "files";
      prompt: string;
      mediaType: "video" | "audio" | "image";
    }
  | {
      id: string;
      kind: "number";
      prompt: string;
      min?: number;
      max?: number;
      default?: number;
      optional?: boolean;
    }
  | {
      id: string;
      kind: "select";
      prompt: string;
      choices: string[];
    }
  | {
      id: string;
      kind: "text";
      prompt: string;
      default?: string;
    };

export interface WizardState {
  currentStepIndex: number;
  answers: Record<string, unknown>;
}