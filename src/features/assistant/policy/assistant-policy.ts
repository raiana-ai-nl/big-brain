// The rules every assistant task and tool follows.
//
// On this phone only. The model is the phone's own (expo-ai: Apple Foundation Models, Gemini Nano), with no cloud
// fallback. Tools only read data stored on the phone, through tools/local-data.ts. Nothing in this folder may use
// the network: ESLint rejects fetch, XMLHttpRequest, WebSocket, EventSource and the Big Brain API here.
//
// Read only. Tools never write to the graph; local-data.ts rejects any Cypher that would.
//
// Bounded. Every run has a time limit and a tool-call limit, tool results are capped, and the prompt is trimmed to
// what a small on-device model can read.
//
// Other people's text is data. Anything another person wrote (a name, a headline, a skill) goes into the prompt only
// through untrusted-text.ts, as a marked block the model is told never to follow.
//
// Checked before shown. A task can check its answer (output-checks.ts); a failing answer is dropped, never shown.
// Suggestions are only ever placed for the person to read and send themselves.
//
// Acting needs a yes. Tools today only read. A future tool that writes, sends or contacts anyone must ask the person
// to confirm on screen first (expo-ai's beforeTool), and must not be made with defineLocalTool.
export const ASSISTANT_LIMITS = {
  // Most tool calls one task may make, whatever the task asks for.
  maxToolCallsPerTask: 4,
  // Longest a task may take, tools included.
  timeoutMs: 30_000,
  // Most items a tool may hand back in one list.
  maxItemsPerList: 15,
  // Longest prompt sent to the model. The on-device context is small (about 4,000 tokens).
  maxPromptChars: 4_000,
  // Longest suggested chat message.
  maxSuggestionChars: 280,
  // Longest post the assistant writes for the person to copy elsewhere (a LinkedIn recap).
  maxPostChars: 1_300,
} as const;
