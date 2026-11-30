import { useEffect, useState } from "react";

import { hasOwnGraph } from "@/linkedin/own-graph";

type Check = { uid: string; hasGraph: boolean };

// null while checking. If the store cannot be read, the person is not sent back into onboarding.
export function useHasOwnGraph(uid: string | null): boolean | null {
  const [check, setCheck] = useState<Check | null>(null);

  useEffect(() => {
    if (!uid) return;
    let active = true;
    hasOwnGraph(uid)
      .then((hasGraph) => active && setCheck({ uid, hasGraph }))
      .catch(() => active && setCheck({ uid, hasGraph: true }));
    return () => {
      active = false;
    };
  }, [uid]);

  return check?.uid === uid ? check.hasGraph : null;
}
