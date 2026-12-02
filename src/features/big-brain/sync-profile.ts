import { joinBigBrain } from "./device";
import { syncGraph } from "./sync";

const SYNC_TIMEOUT_MS = 10_000;

function withTimeout(work: Promise<unknown>): Promise<unknown> {
  const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Big Brain did not answer")), SYNC_TIMEOUT_MS));
  return Promise.race([work, timeout]);
}

async function registerAndPush(personId: string): Promise<void> {
  const device = await joinBigBrain(personId);
  await syncGraph(device.id);
}

// Sends the phone's graph to Big Brain after the person changed their profile, the same way a meeting or a
// code exchange does: register the phone, then push. False when Big Brain could not be reached; the change
// is saved on the phone either way and goes up with the next sync.
export async function syncProfileChange(personId: string): Promise<boolean> {
  try {
    await withTimeout(registerAndPush(personId));
    return true;
  } catch {
    return false;
  }
}
