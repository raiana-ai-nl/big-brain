import type { InferSchema, ObjectSchema, ToolContext, ToolDefinition } from "../model/on-device-model";
import { ASSISTANT_LIMITS } from "../policy/assistant-policy";

type JsonObject = Record<string, unknown>;

type LocalTool<S extends ObjectSchema> = {
  name: string;
  // When the model should use it. The model reads this to decide.
  description: string;
  input: S;
  // Reads local data only, through local-data.ts, and returns a plain object.
  run: (input: InferSchema<S>, signal: AbortSignal) => Promise<JsonObject>;
};

const UNREADABLE = { error: "Could not read that on this phone." };

function capLists(result: JsonObject): JsonObject {
  return Object.fromEntries(Object.entries(result).map(([key, value]) => [key, Array.isArray(value) ? value.slice(0, ASSISTANT_LIMITS.maxItemsPerList) : value]));
}

// Every assistant tool is made with this: it caps lists in the result, and a failure becomes a short note to the
// model instead of ending the whole task.
export function defineLocalTool<S extends ObjectSchema>({ name, description, input, run }: LocalTool<S>): ToolDefinition<S> {
  const execute = async (args: InferSchema<S>, { signal }: ToolContext) => {
    try {
      return capLists(await run(args, signal));
    } catch {
      return UNREADABLE;
    }
  };
  // ToolDefinition<S> is a conditional type that TypeScript can't match against a generic S, so it is asserted here, once.
  return { name, description, inputSchema: input, execute } as unknown as ToolDefinition<S>;
}
