import { useRouter } from "expo-router";

import { MoreMatchesScreen } from "@/features/more-matches/MoreMatchesScreen";

const MATCHES_ROUTE = "/matches";

// "Get more matches" from the Matches tab, as a sheet over it (presented as a modal in the root layout).
export default function MoreMatches() {
  const router = useRouter();
  const close = () => (router.canGoBack() ? router.back() : router.replace(MATCHES_ROUTE));
  return <MoreMatchesScreen onClose={close} />;
}
