import { z } from "zod";

export const inputSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("video"),
    path: z.string(),
  }),
  z.object({
    type: z.literal("image"),
    path: z.string(),
    duration: z.number().optional(),
  }),
  z.object({
    type: z.literal("audio"),
    path: z.string(),
  }),
]);

export const jobConfigSchema = z.object({
  output: z.string(),
  preset: z.string().optional(),
  inputs: z.array(inputSchema),
});

export type JobConfig = z.infer<typeof jobConfigSchema>;
export type InputConfig = z.infer<typeof inputSchema>;