// A task's answer broke one of the assistant's rules, so it is not shown.
export class AssistantPolicyError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "AssistantPolicyError";
  }
}
