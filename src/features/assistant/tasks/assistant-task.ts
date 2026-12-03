import type { InferSchema, ModelSchema, ToolDefinition } from "../model/on-device-model";

// One job the assistant can do. A task only describes the work; model/ runs it and hooks/ connects it to a screen.
// To add a feature, add a task file here (and a tool in tools/ if it needs to read something new).
export type AssistantTask<Input, S extends ModelSchema> = {
  id: string;
  // What the model should do and how to sound, the same for every run.
  instructions: string;
  // The facts for this run, written as the prompt.
  prompt: (input: Input) => string;
  // The shape of the answer; the model is held to it.
  schema: S;
  tools?: readonly ToolDefinition[];
  // At most this many tool calls per run, never more than the policy allows. No tools run when it is 0 or left out.
  maximumToolCalls?: number;
  // Shorter than the policy's limit if the task should give up sooner.
  timeoutMs?: number;
  // Checks the answer before anyone sees it: the reason it can't be shown, or null when it can.
  check?: (answer: InferSchema<S>) => string | null;
};
