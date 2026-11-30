This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## On-device graph database (Relate, iOS only)

App data lives in [Relate](https://relatedb.ai), Neo4j's embedded graph database, as a single file on the user's device. Relate has no React Native binding, so `modules/relate-store/` is a local Expo module that wraps Relate's Swift package and exposes it to TypeScript.

```ts
import { query } from "../../modules/relate-store";

await query("CREATE (:Note {title: $title})", { title: "First note" });
const rows = await query("MATCH (n:Note) RETURN n.title AS title");
```

- `query(cypher, parameters)` runs one Cypher statement in a write transaction and returns the rows as objects keyed by the `RETURN` aliases. Parameters are strings only. Null, boolean, integer, float, string, list and map values are converted; any other Relate value (node, relationship, date) comes back as its text description, so return properties, not whole nodes.
- `storePath()` returns the store location: `Library/Application Support/user-data.rl` inside the app container.
- Native side: `ios/RelateStoreModule.swift` declares the functions JavaScript can call, `ios/RelateStore.swift` opens the store once and runs statements, `ios/RelateStore.podspec` pins Relate (`spm_dependency`, exact `1.4.0`).
- Build with `npx expo run:ios` (Expo Go cannot load the module). Requires Xcode 27.2 and CocoaPods; on Xcode 26.2 the build fails inside `expo-modules-jsi`.
- After editing existing Swift files, `npx expo run:ios` is enough. After adding native files or editing the podspec, run `npx expo prebuild --platform ios --clean` first.
- iOS only: Relate publishes no Android build, and importing the module on Android or web throws.
- Relate docs index: https://relatedb.ai/docs/llms.txt. Swift API: https://relatedb.ai/docs/reference/api/swift.md

## Authentication (Firebase Auth, phone number)

Sign-in is by phone number with a one-time SMS code, through React Native Firebase (`@react-native-firebase/app` and `@react-native-firebase/auth`). The login screen asks for a name and a phone number, then for the 6-digit code.

```ts
import { auth } from "@/lib/firebase";
import { useAuthSession } from "@/lib/useAuthSession";

const { user, isLoading } = useAuthSession();
```

- `src/lib/firebase.ts` exports `auth` from `getAuth()`. Use the modular functions from `@react-native-firebase/auth` (`signInWithPhoneNumber`, `updateProfile`, `signOut`); types such as `User` and `ConfirmationResult` come from the same package.
- `src/lib/useAuthSession.ts` returns the signed-in `user` (or `null`) and `isLoading`. Call `notifyProfileChanged()` after `updateProfile`, because `onAuthStateChanged` does not fire on profile changes.
- `src/features/auth/usePhoneAuth.ts` sends the code and confirms it; the name is saved as the user's `displayName`.
- The native SDK keeps the session on the device, and it needs a development build (`npx expo run:ios`), not Expo Go.
- Configuration comes from `GoogleService-Info.plist` in the project root (`ios.googleServicesFile` in `app.json`), downloaded from the iOS app registered in the Firebase console for the bundle ID `ai.raiana.bigbrain`. The config plugins in `app.json` set up iOS, and `expo-build-properties` must keep `"useFrameworks": "dynamic"` (static frameworks break the build).
- Phone sign-in must be turned on in the Firebase console. Real SMS needs the Blaze plan; for development, use the fictional "Phone numbers for testing" in the console, which never send an SMS. On the simulator, Firebase verifies the app with a reCAPTCHA page instead of a silent push.
- Never add a Firebase service account key (a JSON with `private_key`) to this repo. The app does not need it.
- Docs: https://rnfirebase.io/auth/phone-auth

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
