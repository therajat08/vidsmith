import inquirer from "inquirer";
import { Recipe, Step } from "./types";
import { pickFile, pickMultipleFiles } from "../picker/filePicker";
import { log, success } from "../utils/logger";

export async function runWizardEngine(recipe: Recipe): Promise<void> {
  const state = { currentStepIndex: 0, answers: {} as Record<string, unknown> };
  const steps = recipe.steps;

  while (state.currentStepIndex < steps.length) {
    const step = steps[state.currentStepIndex];

    // Prompt for this step
    const answer = await promptStep(step, state.answers);

    if (answer === null) {
      // User cancelled
      log("Wizard cancelled.");
      return;
    }

    state.answers[step.id] = answer;

    // Navigation menu
    const action = await showNavigationMenu(
      state.currentStepIndex,
      steps.length
    );

    switch (action) {
      case "continue":
        state.currentStepIndex++;
        break;
      case "redo":
        // Stay on same step, will re-prompt
        break;
      case "back":
        state.currentStepIndex = Math.max(0, state.currentStepIndex - 1);
        break;
      case "cancel":
        log("Wizard cancelled.");
        return;
    }
  }

  // Final summary + confirm
  await showSummaryAndConfirm(state.answers, recipe);
}

async function promptStep(
  step: Step,
  previousAnswers: Record<string, unknown>
): Promise<string | number | string[] | null> {
  switch (step.kind) {
    case "file": {
      const path = await pickFile({
        message: step.prompt,
        mediaType: step.mediaType,
      });
      return path || null;
    }
    case "files": {
      const paths = await pickMultipleFiles({
        message: step.prompt,
        mediaType: step.mediaType,
      });
      return paths.length > 0 ? paths : null;
    }
    case "number": {
      const { value } = await inquirer.prompt([
        {
          type: "input",
          name: "value",
          message: step.prompt,
          default: step.default?.toString(),
          validate: (input: string | number) => {
            const s = typeof input === "number" ? String(input) : input;
            if (step.optional && (s === "" || s === "0")) {
              return true;
            }
            if (s.trim() === "") return "Please enter a number";
            const num = parseFloat(s);
            if (isNaN(num)) return "Please enter a valid number";
            if (step.min !== undefined && num < step.min)
              return `Minimum is ${step.min}`;
            if (step.max !== undefined && num > step.max)
              return `Maximum is ${step.max}`;
            return true;
          },
          filter: (input: string) => {
            if (step.optional && (input === "" || input === "0")) return 0;
            return parseFloat(input);
          },
        },
      ]);
      if (step.optional && (value === 0 || value === undefined)) {
        return null;
      }
      return value as number;
    }
    case "select": {
      const { choice } = await inquirer.prompt([
        {
          type: "list",
          name: "choice",
          message: step.prompt,
          choices: step.choices,
        },
      ]);
      return choice as string;
    }
    case "text": {
      const { value } = await inquirer.prompt([
        {
          type: "input",
          name: "value",
          message: step.prompt,
          default: step.default,
        },
      ]);
      return (value as string) || null;
    }
    default:
      return null;
  }
}

async function showNavigationMenu(
  currentIndex: number,
  totalSteps: number
): Promise<"continue" | "redo" | "back" | "cancel"> {
  const choices = [
    { name: "Continue →", value: "continue" },
    { name: "↺ Redo this step", value: "redo" },
  ];

  if (currentIndex > 0) {
    choices.push({ name: "← Go back to previous step", value: "back" });
  }

  choices.push({ name: "✕ Cancel wizard", value: "cancel" });

  const { action } = await inquirer.prompt([
    {
      type: "list",
      name: "action",
      message: `Step ${currentIndex + 1}/${totalSteps} — What now?`,
      choices,
    },
  ]);

  return action as "continue" | "redo" | "back" | "cancel";
}

function formatAnswer(value: unknown): string {
  if (Array.isArray(value)) {
    return value.join(", ");
  }
  return String(value ?? "(skipped)");
}

async function showSummaryAndConfirm(
  answers: Record<string, unknown>,
  recipe: Recipe
): Promise<void> {
  log("\n╔══════════════════════════════╗");
  log("║        Summary              ║");
  log("╚══════════════════════════════╝\n");

  for (const [key, value] of Object.entries(answers)) {
    log(`  ${key}: ${formatAnswer(value)}`);
  }

  const { confirm } = await inquirer.prompt([
    {
      type: "confirm",
      name: "confirm",
      message: "\nRun with these settings?",
      default: true,
    },
  ]);

  if (!confirm) {
    log("Wizard cancelled.");
    return;
  }

  log("\nExecuting...\n");
  await recipe.run(answers);
  success("Done!");
}