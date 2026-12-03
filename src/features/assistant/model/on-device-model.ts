import { generateAsync, getAvailabilityAsync, type InferSchema, type ModelSchema } from "expo-ai";

import { ASSISTANT_LIMITS } from "../policy/assistant-policy";
import { AssistantPolicyError } from "../policy/policy-error";
import type { AssistantTask } from "../tasks/assistant-task";

import { describeAssistantError } from "./assistant-errors";

// The only place in the app that talks to the on-device model (Apple Foundation Models, Gemini Nano).
// Tasks, tools and screens go through here, so changing the provider or adding a fallback stays in this folder.
export { schema } from "expo-ai";
export type { InferSchema, ModelSchema, ObjectSchema, ToolContext, ToolDefinition } from "expo-ai";

export type ModelReadiness = { ready: true } | { ready: false; reason: string };

const NOT_READY: Record<"downloadable" | "downloading" | "not-ready", string> = {
  downloadable: "The model still has to be downloaded. Check Apple Intelligence in Settings.",
  downloading: "The model is still downloading.",
  "not-ready": "The model is not ready yet. Check that Apple Intelligence is on.",
};

let ready = false;

// Whether this phone can run the model now. A ready answer is kept; anything else is asked again next time,
// since the person can turn Apple Intelligence on while the app is open.
export async function checkModel(): Promise<ModelReadiness> {
  if (ready) return { ready: true };
  try {
    const availability = await getAvailabilityAsync();
    if (availability.status === "available") {
      ready = true;
      return { ready: true };
    }
    return { ready: false, reason: availability.status === "unavailable" ? availability.reason : NOT_READY[availability.status] };
  } catch (error) {
    return { ready: false, reason: describeAssistantError(error) };
  }
}

const trim = (prompt: string) => prompt.slice(0, ASSISTANT_LIMITS.maxPromptChars);

// Runs one task on the device and returns its validated answer, within the policy's limits. Only the tools the task
// lists can run; anything else the model asks for is refused. An answer that fails the task's check is never returned.
export async function runTask<Input, S extends ModelSchema>(task: AssistantTask<Input, S>, input: Input, signal?: AbortSignal): Promise<InferSchema<S>> {
  const tools = task.tools ?? [];
  const allowed = new Set(tools.map((tool) => tool.name));
  const result = await generateAsync(trim(task.prompt(input)), {
    instructions: task.instructions,
    schema: task.schema,
    tools,
    maximumToolCalls: Math.min(task.maximumToolCalls ?? 0, ASSISTANT_LIMITS.maxToolCallsPerTask),
    timeoutMs: Math.min(task.timeoutMs ?? ASSISTANT_LIMITS.timeoutMs, ASSISTANT_LIMITS.timeoutMs),
    beforeTool: (call) => allowed.has(call.name),
    signal,
  });
  const problem = task.check?.(result.value) ?? null;
  if (problem) throw new AssistantPolicyError(problem);
  return result.value;
}
