// The on-device assistant. Other features import from here only. Everything runs on the phone, with no network.
//   policy/ the rules: on-device only, read-only, and the limits for every run
//   model/  the on-device model: readiness, running a task, errors (the only place that uses expo-ai)
//   tasks/  one file per job the assistant can do
//   tools/  what the assistant can read on the phone
//   hooks/  connects a task to a screen
//   ui/     shared pieces for assistant actions
export { useAssistantTask } from "./hooks/useAssistantTask";
export { checkModel as checkAssistant } from "./model/on-device-model";
export { eventRecapTask, hasEventToRecap, recapHashtags, recapProblem, withHashtags, withMentions, type EventRecapInput, type RecapMatch, type RecapTable } from "./tasks/event-recap";
export { firstMessageTask, type FirstMessageInput } from "./tasks/first-message";
export { profileSuggestionsTask, type ProfileSuggestionsInput, type SuggestionCandidate } from "./tasks/profile-suggestions";
export type { AssistantTask } from "./tasks/assistant-task";
export { readEventFacts } from "./tools";
export { SuggestButton } from "./ui/SuggestButton";
