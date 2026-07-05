import inquirer from "inquirer";
import { recipes } from "../wizard/recipes";
import { runWizardEngine } from "../wizard/engine";
import { log } from "../utils/logger";

export async function runWizard(): Promise<void> {
  log("vidsmith wizard — choose a recipe\n");

  const { recipeId } = await inquirer.prompt([
    {
      type: "list",
      name: "recipeId",
      message: "Select a recipe:",
      choices: recipes.map((r) => ({
        name: `${r.name} — ${r.description}`,
        value: r.id,
      })),
    },
  ]);

  const recipe = recipes.find((r) => r.id === recipeId);
  if (!recipe) {
    log("No recipe selected.");
    return;
  }

  await runWizardEngine(recipe);
}