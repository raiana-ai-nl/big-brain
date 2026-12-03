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

- `query(cypher, parameters)` runs one Cypher statement in a write transaction and returns the rows as objects keyed by the `RETURN` aliases. Parameters are JSON-compatible values (strings, numbers, booleans, null, lists and objects); they cross to Swift as JSON, and integral numbers become Cypher integers. Null, boolean, integer, float, string, list and map results are converted; any other Relate value (node, relationship, date) comes back as its text description, so return properties, not whole nodes.
- `transaction([{ cypher, parameters }, …])` runs several statements in one write transaction (all commit, or none do) and returns each statement's rows.
- `storePath()` returns the store location: `Library/Application Support/user-data.rl` inside the app container.
- Native side: `ios/RelateStoreModule.swift` declares the functions JavaScript can call and converts values both ways, `ios/RelateStore.swift` opens the store once and runs statements, `ios/RelateStore.podspec` pins Relate (`spm_dependency`, exact `1.4.0`).
- Build with `npx expo run:ios` (Expo Go cannot load the module). Requires Xcode 27.2 and CocoaPods; on Xcode 26.2 the build fails inside `expo-modules-jsi`.
- After editing existing Swift files, `npx expo run:ios` is enough. After adding native files or editing the podspec, run `npx expo prebuild --platform ios --clean` first.
- iOS only: Relate publishes no Android build, and importing the module on Android or web throws.
- Relate docs index: https://relatedb.ai/docs/llms.txt. Swift API: https://relatedb.ai/docs/reference/api/swift.md

## Meeting in person: phone-to-phone graph swap (iOS only)

Two people who meet swap their graphs straight between their phones; Big Brain only hears that they met.

- **Code.** The Me page (and `/my-code`) shows a QR code holding `bigbrain://my-code?code=<8 characters>`, new each time the page opens. The other person scans it (in-app scanner, the phone's camera, or by typing the code).
- **Link.** `modules/nearby-exchange/` wraps Apple's MultipeerConnectivity (Bluetooth and peer-to-peer Wi-Fi, no server). Two phones find each other only with the same code, and every message is sealed with a key made from it (`ios/NearbyExchange.swift`). `Info.plist` needs `NSLocalNetworkUsageDescription` and `NSBonjourServices` (`_bb-met._tcp`, `_bb-met._udp`), set in `app.json`.
- **Swap.** `src/features/met/exchange.ts`: each phone says who it is ("hello"), sends its own graph (the shape of a sync push), saves the other's with `importStatements` (`exchange-graph.ts`), and answers "done".
- **No other people.** `forSending` leaves out every `Person` but the sender and everything that points at one, and `importStatements` refuses them again on arrival. Of the people the sender met before, only their interests travel, counted and without names: `connectionInterests` in the graph message, never the receiver's own.
- **Discovered interests.** An interest a swap brings that this phone's person does not have yet is linked to them: `(me)-[:DISCOVERED {source, fromPerson, people}]->(:Interest)`. `source` is `"met"` (the person met has it) or `"third_party"` (one of the people they met has it, not named; `people` says how many). `fromPerson` is the person met it came through. One link per person it came through, so show `"met"` over `"third_party"` when both exist. Never pushed to Big Brain and never sent on, so it stops at connections of connections. Not `INTERESTED_IN`: it does not count as the person's own interest for matching or the profile form.
- **`fromPerson`.** Everything received is marked with the other person's id. `exportGraph` leaves it out, so a phone never pushes someone else's graph to Big Brain as its own; only the person's name goes along, as the end of this phone's own `MET` relationship.
- **Own person.** The store now holds other people too: queries about "the" person must start from `OWN_PERSON` (`src/linkedin/own-graph.ts`), never from a bare `(:Person)`.
- **Big Brain.** After the swap the phone sends `POST /met {personId}` and syncs, which carries `(me)-[:MET]->(them)`.

## Authentication (Firebase Auth: Google or email and password)

People sign in with Google or with an email and password, through React Native Firebase (`@react-native-firebase/app` and `@react-native-firebase/auth`). Google uses `@react-native-google-signin/google-signin` to get a Google ID token, which signs in to Firebase. Creating an account by email asks for a name, an email and a password.

```ts
import { auth } from "@/lib/firebase";
import { useAuthSession } from "@/lib/useAuthSession";

const { user, isLoading } = useAuthSession();
```

- `src/lib/firebase.ts` exports `auth` from `getAuth()`. Use the modular functions from `@react-native-firebase/auth`; types such as `User` come from the same package.
- `src/features/auth/email-auth.ts` creates accounts and signs in by email; the name is saved as `displayName`. `src/features/auth/google-auth.ts` signs in with Google (a cancelled picker is not an error). `src/features/auth/sign-out.ts` signs out of Firebase, and of Google when that was the provider.
- `src/lib/useAuthSession.ts` returns the signed-in `user` (or `null`) and `isLoading`. Call `notifyProfileChanged()` after `updateProfile`, because `onAuthStateChanged` does not fire on profile changes.
- The native SDKs keep the session on the device and need a development build (`npx expo run:ios`), not Expo Go.
- Configuration comes from `GoogleService-Info.plist` in the project root (`ios.googleServicesFile` in `app.json`), from the iOS app registered in the Firebase console for the bundle ID `ai.raiana.bigbrain`. The Google Sign-In config plugin has no options on purpose: it reads the client ID and URL scheme from that file. `expo-build-properties` must keep `"useFrameworks": "dynamic"` (static frameworks break the build).
- Turn on the Google and Email/Password providers in the Firebase console (Authentication, Sign-in method).
- Never add a Firebase service account key (a JSON with `private_key`) to this repo. The app does not need it.
- Docs: https://rnfirebase.io/auth/social-auth and https://react-native-google-signin.github.io/docs/setting-up/expo

## LinkedIn PDF import (iOS only)

The onboarding at `/build-graph` (`src/features/build-graph/BuildGraphFlow.tsx`) reads the PDF with `pickLinkedInProfile()` (`src/linkedin/import-pdf.ts`), or starts from an empty profile when the person taps "Fill it in yourself". `EditStep` then asks five questions one at a time (name and bio, work and study, skills and languages, topics, why they are here) with a label-free graph growing underneath, and saves the graph only at the end. The PDF is parsed on the phone and never leaves it; only the graph is stored. Topics are saved as `(Person)-[:INTERESTED_IN]->(:Interest)` and "why you are here" answers as `(Person)-[:HAS_TARGET]->(:Target)`, both shared nodes keyed by name.

1. `expo-document-picker` picks the PDF (copied into the app cache).
2. `modules/pdf-rows/` is a local Expo module using Apple's PDFKit: `extractPdfRows(uri)` returns every text line as `{ page, size, x, y, text }`, with `y` at the baseline (PDF points, origin bottom-left).
3. `src/linkedin/parse.ts` applies the LinkedIn "Save to PDF" layout rules (font sizes, sidebar column) to those rows and returns a `Profile`.
4. After the review, `src/linkedin/profile-graph.ts` (`saveProfile`) saves it into Relate in one transaction: shared `Company`, `School`, `Skill` … nodes merge on a normalised `key`; `Role` and `Study` get ids `<personId>:role:<n>` / `:study:<n>`. Re-importing replaces that person's profile but keeps their meetings: `ORGANISED`/`ATTENDED` links stay, and the interests discussed in those meetings are linked to the person again.

The parser and graph code are ported from the hackathon `relate-test` scripts. On two real exports they produce the same profile and graph as the pdf.js version there.

## Big Brain server (sandbox)

- `src/lib/big-brain-api.ts`: `bigBrain(method, path, body)` calls `/api/v1` with the signed-in user's Firebase ID token (`getIdToken(auth.currentUser)`); `bigBrainUpload(path, file, contentType)` sends a file as the raw request body the same way. The address defaults to the hosted sandbox, `https://raiana-bigbrain.local:8443` (override with `EXPO_PUBLIC_BIG_BRAIN_URL`). Its certificate comes from a private mkcert CA on that machine: trust its `rootCA.pem` once per simulator (`xcrun simctl keychain booted add-root-cert rootCA.pem`) or phone (install the profile, then enable full trust).
- `src/features/big-brain/device.ts`: `joinBigBrain(personId?)` registers this phone (`POST /devices/register`). The device id is created once and kept in the Relate store as an `AppDevice` node, which is not part of the profile graph and must not be pushed.
- `src/features/big-brain/sync.ts`: `exportGraph()` reads the profile graph from Relate in the shape the server merges (node id = the node's own `id`, or `Label:key` for shared nodes; no nulls, no `AppDevice`), and `syncGraph(deviceId)` sends it to `POST /sync/push`. The export matches what the `relate-test` scripts send.
- `src/features/big-brain/push.ts`: push notifications through `@react-native-firebase/messaging`. `pushToken()` asks for notification permission and returns the FCM token (null when refused or unavailable); `joinBigBrain` sends it as `pushToken`. `watchMatchPushes(deviceId)`, started on home while signed in, confirms every match push that arrives in the foreground or that the user tapped (`POST /matches/:id/received`). Pushes that arrive while the app is closed and are never tapped are not confirmed.
- Meetups: Big Brain places people who share a skill or an interest in a group (the invite has `skill` or `interest` set) with a room and time, and pushes `MEETUP_INVITE` (data: `meetupId`). `src/features/home/useMeetups.ts` reads `GET /meetups` (polled like matches) and `MeetupCards.tsx` shows the invite on home under "Your meetup", in the venue's timezone. The Meetings tab asks go or not going: `src/features/meetups/meetup-decisions.ts` saves the answer on the phone at once and posts it to `POST /meetups/:id/decision`; the server keeps it and returns `myDecision`, `going`, `notGoing`, `pending` next to `people` (invited). `useOtherMeetups()` reads `GET /meetups/all` and keeps the tables with `recommended: false`; the Meetings tab lists them under "also happening". They open like your own table, and "I'll go" there posts the same decision (409 when the table is full); a table you joined moves to "going". `push.ts` confirms the push with `POST /meetups/:id/received`.
- One-to-one matches carry no place or time: the two agree on that themselves (chat, to be built). A match has `met` (true once the two confirmed they met in person; the trigger, a QR scan, is not built), which unlocks `GET /matches/:id/graph` on the server. The app does not use either yet.
- Chat: once both people accepted a match, `src/app/match/[id].tsx` shows `MatchChat` (`src/features/matches/`), where the two agree where to meet. `useMatchChat` polls `GET /matches/:id/messages?after=<last id>` every 4 seconds and sends with `POST`. A `MATCH_MESSAGE` push (no text in it) opens the same match screen when tapped; it is not confirmed with `/received`.
- Push needs native config, all in `app.json` (`ios.entitlements` `aps-environment`, `UIBackgroundModes: remote-notification`) and `firebase.json` (banner shown while the app is open). Real delivery also needs an APNs key uploaded in the Firebase console. To see a banner without it: `xcrun simctl push booted ai.raiana.bigbrain payload.json`.
- The "Join Big Brain" button on the dashboard does both in one tap: `joinBigBrain(personId)`, then `syncGraph(device.id)`. Both are safe to repeat; after the first time the button reads "Sync again".

## Home: create the graph, then the dashboard

`src/app/home.tsx` (after sign-in) has two states, decided by what is in the phone's Relate store:

1. **No graph yet:** home redirects to the `/build-graph` onboarding. Saving returns to home.
2. **Graph exists:** the dashboard. `src/features/dashboard/load-graph.ts` reads the person and everything linked to them (roles and studies folded into their company or school). `ProfileGraph.tsx` draws it with Skia in the onboarding colours: the person in the centre, the rest on two rings, no labels. Tapping a dot selects it and the card below shows its details. Join Big Brain, "Import again" (back to `/build-graph`) and Sign out sit under the card.

## Meetings: recording and transcription

The Meetings tab (`src/app/(tabs)/meetings.tsx`) lists the meetings recorded or joined on this phone, newest first. Its "New meeting" button creates a meeting and opens `/meeting/[id]` (`src/app/meeting/[id].tsx`): the participants' QR code, a recorder (clock, level meter, Start/Stop) and the transcript filling in as people talk. `/join` is the meeting's QR deep link (below); joining the Big Brain from an event card is `/join-big-brain`.

- **Storage:** `src/features/meeting/meeting-store.ts` keeps each meeting in `<document>/meetings/<id>/`: `meeting.json` (status, chunks and their text, topics, publish status), `audio/chunk-NNNN.m4a` (temporary, deleted once transcribed) and `transcript.txt` (permanent, written when every chunk is done). The transcript and audio never go into the graph or to Big Brain; once the topics are known, only the meeting's metadata and topics go into the Relate graph (see **Graph** below). Change meetings only through `updateMeeting`/`updateChunk`, which update memory and disk synchronously; `useMeeting(id)`/`useMeetings()` re-render on changes.
- **Recording:** `useMeetingRecorder.ts` uses expo-audio's `useAudioRecorder` (mono AAC, 64 kbit/s, `directory: "document"`). expo-audio has no chunk callback, so every 30 s (`CHUNK_MS`) it stops, moves the file into the meeting, queues it, and prepares a new file (a gap of a few ms). Start, rotate and stop run one after another. The screen stays awake (expo-keep-awake), recording continues in the background (`enableBackgroundRecording` in the expo-audio plugin), and swipe-back is off while recording.
- **Transcription:** `transcription-queue.ts` transcribes a meeting's chunks one at a time, in order, while recording continues. It passes the end of the previous chunk as `prompt`, tries each chunk 3 times, then marks it failed ("Retry failed parts"). When the meeting has stopped and every chunk is done, it writes `transcript.txt`, marks the meeting `done` and deletes the audio. `resumeTranscriptions()` (root layout) restarts interrupted work once someone is signed in. A meeting cut off by the app closing loses its unfinished last chunk.
- **Transcription runs on the Big Brain server.** `transcribe.ts` uploads each chunk with `bigBrainUpload()` (`src/lib/big-brain-api.ts`: a native `File.upload` with the Firebase ID token) to `POST /api/v1/transcriptions` as the raw body (`Content-Type: audio/mp4`, `?prompt=` for context). The server holds the OpenAI key (`OPENAI_API_KEY` in its `.env`), calls `gpt-transcribe` and returns `{ text, languages, model }`; it does not store the audio. The app has no OpenAI key. A server without a key answers `503 AI_UNAVAILABLE` and the chunk is marked failed after 3 tries ("Retry failed parts").
- **Topics:** when the transcript is complete (meeting `done`), `topics.ts` sends it once to Big Brain (`POST /api/v1/topics/extract`, gpt-6-luna) and stores the answer on the meeting: `topics` (at most 10, `{ name, rank, frequency, depth }`, ranked by depth of discussion first, frequency second) and `topicsStatus` (`pending` → `extracting` → `done` / `failed`, 3 attempts, "Retry topics"). The meeting screen shows them as pills above the transcript; the meetings list shows the top three. `resumeTranscriptions()` also retries topics that are not `done`. When they are in, the meeting is published (below). Topic names are always English and singular (the server's prompt asks for that), so they match interests from other meetings and people.
- **Graph:** `meeting-graph.ts` (`publishMeeting`) runs once the topics are in. It saves the meeting into Relate in one transaction, then calls `joinBigBrain(personId)` and `syncGraph()`, like the dashboard button. It tracks `publishStatus` (`pending` → `publishing` → `done` / `failed`, 3 attempts, "Sync again"), and `resumeTranscriptions()` retries it. The shape: `(:Person)-[:ORGANISED]->(:Meeting {id: "<personId>:meeting:<id>", title, startedAt, endedAt, durationMs, languages})`, `(:Person)-[:ATTENDED]->(:Meeting)` (the organiser attends too; participants will be added the same way), `(:Meeting)-[:DISCUSSED {rank, frequency, depth}]->(:Interest)` and `(:Person)-[:INTERESTED_IN]->(:Interest)`. `Interest` is the existing shared node from the onboarding's topics question (merged on `nameKey(name)`, synced as `Interest:<key>`), so meeting topics show up on the dashboard and join other people's identical interests in Big Brain, where a shared interest (like a shared skill) creates a match. Saving again is safe: the meeting merges on its id and its `DISCUSSED` links are replaced.
- **Joining by QR code:** `participation.ts`. The meeting screen registers each open meeting with Big Brain (`registerMeeting`: `joinBigBrain`, then `POST /api/v1/meetings` with the meeting's `graphId`) and shows the returned `joinUrl` as a QR code (`react-native-qrcode-svg`). The camera opens that link in Safari; Big Brain answers with a redirect to `bigbrain://join?meeting=<graphId>`, which opens `src/app/join.tsx` on the participant's phone: `joinMeeting` registers their phone with their Person and calls `POST /meetings/:id/join` with their name. Big Brain then sends the organiser `MEETING_PARTICIPANT_JOINED` (`watchMeetingPushes`, started in the root layout), and the organiser's phone fetches who joined (`refreshParticipants`; the meeting screen also polls every 10 s, since the simulator gets no pushes). Each newcomer is stored on the meeting (`participants`, shown as pills under the QR code) and in the graph: `(participant:Person {id, name})-[:ATTENDED]->(:Meeting)` and `(:Person)-[:MET {since, via}]->(participant)` unless they met already. Not `MATCHED_WITH`: Big Brain reserves that for a match both people accepted and rejects it in a push; `exportGraph` (`src/features/big-brain/sync.ts`) renames any old `MATCHED_WITH` link on the phone to `MET` before each sync. The participant's Person has the same id as their own Person node, so Big Brain merges them. They go to Big Brain with the meeting's push after the topics; someone who joins after that push triggers another (`republishMeeting`). When the organiser's push with the meeting lands, Big Brain sends each participant `MEETING_SHARED`.
- **Joined meetings (participant side):** on `MEETING_SHARED` (`watchMeetingPushes`), and on sign-in for pushes that were missed (`fetchJoinedMeetings`: `GET /api/v1/meetings/joined`), `fetchSharedMeeting` reads the meeting from Big Brain (`GET /api/v1/meetings/:id`: details, organiser, topics; no transcript, which stays with the organiser) and stores it once with `createJoinedMeeting`. A joined meeting has `organiser` set and its Big Brain id as `graphId`, no chunks or QR code, and `topicsStatus: "done"`. `publishMeeting` then saves it from this person's side: `(me)-[:ATTENDED]->(Meeting)`, the organiser's `Person` with `ORGANISED`/`ATTENDED`, `MET` unless they met already, and every topic as `DISCUSSED` and as this person's own `INTERESTED_IN`. Then it syncs, so the interests come from this person's own phone. The Meetings tab lists joined meetings ("Joined · organised by …"); their screen shows the organiser, topics and sync status.
- **Other people on the phone:** participants are `Person` nodes too. "This phone's person" is the one with `ownerUid` (`OWN_PERSON` / `ownPerson()` in `src/linkedin/own-graph.ts`, falling back to the Person nobody here has `MET`). Use it instead of `MATCH (p:Person) … LIMIT 1`. "Import again" only replaces a previous owner and keeps participants.
- After changing the expo-audio plugin options in `app.json`, run `npx expo prebuild --platform ios --clean`, then `npx expo run:ios`.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
