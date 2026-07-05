import { Recipe } from "../types";
import { imageAudioLoopRecipe } from "./imageAudioLoop";
import { videoImagesAudioRecipe } from "./videoImagesAudio";

export const recipes: Recipe[] = [imageAudioLoopRecipe, videoImagesAudioRecipe];

export function getRecipe(id: string): Recipe | undefined {
  return recipes.find((r) => r.id === id);
}