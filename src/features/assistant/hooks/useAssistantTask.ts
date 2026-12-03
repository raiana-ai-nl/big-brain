import { useCallback, useEffect, useRef, useState } from "react";

import { isCancelled, describeAssistantError } from "../model/assistant-errors";
import { checkModel, runTask, type InferSchema, type ModelReadiness, type ModelSchema } from "../model/on-device-model";
import type { AssistantTask } from "../tasks/assistant-task";

type AssistantTaskState<Input, S extends ModelSchema> = {
  // True once the phone's model is ready to run this task.
  ready: boolean;
  // Why it can't run, when it can't. Meant for development notes, not for every user.
  notReadyReason: string | null;
  running: boolean;
  error: string | null;
  // The validated answer, or null when it failed or was cancelled (the error says why).
  run: (input: Input) => Promise<InferSchema<S> | null>;
};

// Connects one assistant task to a screen: whether it can run here, running it, and its error. Cancels when the screen goes away.
export function useAssistantTask<Input, S extends ModelSchema>(task: AssistantTask<Input, S>): AssistantTaskState<Input, S> {
  const [readiness, setReadiness] = useState<ModelReadiness | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = useRef<AbortController | null>(null);

  useEffect(() => {
    let active = true;
    void checkModel().then((result) => active && setReadiness(result));
    return () => {
      active = false;
      current.current?.abort();
    };
  }, []);

  const run = useCallback(
    async (input: Input) => {
      current.current?.abort();
      const controller = new AbortController();
      current.current = controller;
      setRunning(true);
      setError(null);
      try {
        return await runTask(task, input, controller.signal);
      } catch (failure) {
        if (!isCancelled(failure)) setError(describeAssistantError(failure));
        return null;
      } finally {
        if (current.current === controller) setRunning(false);
      }
    },
    [task],
  );

  return {
    ready: readiness?.ready ?? false,
    notReadyReason: readiness && !readiness.ready ? readiness.reason : null,
    running,
    error,
    run,
  };
}
