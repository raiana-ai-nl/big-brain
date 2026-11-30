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

## Authentication (Firebase Auth)

Sign-in uses Firebase Authentication through the Firebase JS SDK (`firebase` package). The connection is ready; no sign-in screen exists yet.

```ts
import { auth } from "@/lib/firebase";
import { useAuthSession } from "@/lib/useAuthSession";

const { user, isLoading } = useAuthSession();
```

- `src/lib/firebase.ts` initializes Firebase and exports `auth`. Pass it to the `firebase/auth` functions (`signInWithEmailAndPassword`, `createUserWithEmailAndPassword`, `signOut`).
- `src/lib/useAuthSession.ts` exports `useAuthSession()`, which returns the signed-in `user` (or `null`) and `isLoading`, true until Firebase has restored the saved session.
- The session is saved on the device with `@react-native-async-storage/async-storage`, so the user stays signed in between launches. It is a native package, so a development build is required.
- Configuration comes from `.env.local` (git-ignored) with four variables: `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_APP_ID`. They are the Firebase web app configuration and are inlined into the app bundle, so they are not secrets. Read them only as `process.env.EXPO_PUBLIC_NAME`; destructured or dynamic access is not inlined.
- Never add a Firebase service account key (a JSON with `private_key`) to this repo or to an `EXPO_PUBLIC_` variable. The app does not need it.
- `tsconfig.json` maps `@firebase/auth` to its React Native typings. Without that entry TypeScript does not see `getReactNativePersistence`.
- Docs: https://docs.expo.dev/guides/using-firebase.md and https://expo.fyi/firebase-js-auth-setup

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
