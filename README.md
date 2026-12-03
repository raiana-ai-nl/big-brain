# Braive — the iOS app

**Your knowledge graph lives on your own phone, in Relate. Braive uses it to find the people worth meeting
at an event, and to remember the ones you met.**

<p align="center">
  <img src="docs/screenshots/linkedin-pdf.png" width="200" alt="Build your graph from your LinkedIn PDF">
  <img src="docs/screenshots/get-more-matches.png" width="200" alt="Matches, with Get more matches">
  <img src="docs/screenshots/reading-the-room.png" width="200" alt="The on-device assistant reading the room">
  <img src="docs/screenshots/connection.png" width="200" alt="A person you met, side by side with you">
</p>

> **Relate by Neo4j Hackathon entry** by Raiana B.V. This is the phone app. The main repository is the server,
> [raiana-ai-nl/big-brain-server](https://github.com/raiana-ai-nl/big-brain-server): it has the judges' quick
> start (no phone needed), the AI-use disclosure, the third-party tools and the data and privacy notes, which
> apply to this app too.
>
> **Demo video:** _link coming_

- [What it does](#what-it-does)
- [How the phone uses Relate](#how-the-phone-uses-relate)
- [On-device AI](#on-device-ai)
- [Run it](#run-it)
- [Code map](#code-map)
- [License](#license)

## What it does

| | |
|---|---|
| **Build your graph from LinkedIn** | Pick the PDF from LinkedIn's "Save to PDF". It is read on the phone (Apple PDFKit), reviewed in five short questions, and saved into Relate as your graph: roles, companies, schools, skills, languages, interests and what you are looking for. The PDF never leaves the phone. You can also skip and add it later. |
| **Matches and meetups** | Your phone pushes your own graph to the Big Brain. People whose graphs share a skill or an interest get matched; once both accept, they chat to agree where to meet. Big Brain also seats people at topic tables. |
| **Get more matches** | The on-device assistant compares your graph with what people at the event have and talk about (counts only, no names) and suggests skills and interests to add. Nothing is added until you tap Add. |
| **Meet in person** | Scan each other's code and the two phones swap graphs directly, over Bluetooth or peer-to-peer Wi-Fi, with no server in between. Braive only hears *that* you met. |
| **Network** | Everyone you met, from your own phone's graph: the two of you side by side with what you have in common, their bio and contact details, the interests of the people *they* met (counted, never named), and your meetings together. |
| **Meetings** | Record a conversation. The server transcribes it and extracts the topics; the transcript stays on your phone, and only the meeting, who attended and what was discussed go into the graph. Others join by scanning the meeting's QR code. |

## How the phone uses Relate

```mermaid
flowchart LR
    subgraph A["Your iPhone"]
        RA[("Relate<br/>user-data.rl")]
        AI["On-device model<br/>(read-only Cypher)"]
        AI -. reads .-> RA
    end
    subgraph B["Their iPhone"]
        RB[("Relate<br/>user-data.rl")]
    end
    BB[("Big Brain server<br/>Relate, directory mode")]

    RA <-->|"swap graphs when you meet<br/>Bluetooth / peer-to-peer Wi-Fi"| RB
    RA -->|"push your own graph only"| BB
    RB -->|"push their own graph only"| BB
    BB -->|"matches, meetups (push notifications)"| A

    classDef phone fill:#e8eefb,stroke:#3f6fdc,color:#121826
    classDef server fill:#dcf3ec,stroke:#14a07a,color:#121826
    class RA,RB,AI phone
    class BB server
```

- **Embedded on iOS.** Relate has no React Native binding, so [`modules/relate-store`](modules/relate-store) is a
  local Expo module around Relate's Swift package (pinned to `1.4.0`). TypeScript calls `query(cypher, params)` and
  `transaction([...])`; every screen reads and writes the graph with Cypher.
- **Storage mode: single file.** The phone keeps one Relate `.rl` file, `user-data.rl` in Application Support. It
  holds one person's graph and the app is its only writer, so one file is the right unit: the iOS backup includes it
  whole, one data-protection class covers it, and removing someone's data means deleting one file. The server uses
  directory mode; its README explains
  [which mode is used where, and why](https://github.com/raiana-ai-nl/big-brain-server#which-storage-mode-and-why).
- **The graph is the app's data model.** The LinkedIn import, your profile, the people you met, your meetings and
  their topics are all nodes and relationships in that one store. The Network page, for example, is one query:

  ```cypher
  MATCH (p:Person) WHERE p.ownerUid = $ownerUid WITH p LIMIT 1
  MATCH (p)-[r:MET]->(q:Person)
  OPTIONAL MATCH (q)-[:INTERESTED_IN]->(i:Interest)
  WITH q, r, collect(DISTINCT i.name) AS interests
  OPTIONAL MATCH (q)-[:HAS_SKILL]->(s:Skill)
  RETURN q.name AS name, r.since AS metAt, interests, collect(DISTINCT s.name) AS skills
  ```

- **Subgraphs travel between phones.** When two people meet, each phone sends its owner's own subgraph and merges
  the other one into its store, marked with `fromPerson`. Other people never travel: the sender's earlier contacts
  are left out, and only their interests go along as counts. An interest you discover this way is linked as
  `(me)-[:DISCOVERED {source, people}]->(:Interest)`, not as your own interest.
- **What reaches the server.** Sync pushes only the owner's own graph: anything marked `fromPerson` is left out, so
  a phone never uploads someone else's graph. Meeting transcripts and audio never go into the graph or to the server's
  graph; only the meeting's metadata and topics do. "Delete my data" on the event page removes everything the server
  holds about you; your graph on the phone stays.

## On-device AI

The assistant behind **Get more matches**, the first message to a match and the event recap runs on the phone's own
model through [`expo-ai`](https://docs.expo.dev/versions/latest/sdk/ai): **Apple Foundation Models** (Apple Intelligence).
There is no API key and no cloud fallback, and the assistant code may not use the network (ESLint rejects `fetch`,
WebSockets and the Big Brain API in [`src/features/assistant`](src/features/assistant)). Its tools only read the
phone's Relate graph, and any Cypher that would write is rejected. Other people's text reaches the prompt only as a
marked, untrusted block, and answers are checked before they are shown.

It needs an iPhone with Apple Intelligence turned on (iPhone 15 Pro or newer). Without it, the rest of the app works,
and Get more matches still lists its suggestions, with plain reasons instead of written ones.

The server uses OpenAI for meeting transcription and topics; that key stays on the server (see its README).

## Run it

**Without an iPhone or Xcode:** watch the demo video, and run the server's
[judges' quick start](https://github.com/raiana-ai-nl/big-brain-server#for-judges-run-it-in-a-few-minutes). It drives
the same API the phones use, with a seeded event and two simulated phones.

**On the iOS simulator or an iPhone:**

1. Install **Xcode 27.2** (the build fails on Xcode 26.2) and CocoaPods.
2. Build and run. Relate needs a development build; Expo Go cannot load it.

   ```bash
   npm install
   LANG=en_US.UTF-8 npx expo run:ios
   ```

3. **Sign in.** Firebase Auth, with Google or email and password. The committed `GoogleService-Info.plist` belongs to
   Raiana's Firebase project (bundle ID `ai.raiana.bigbrain`); to use your own, replace that file and give the server
   the same project.
4. **Server.** The LinkedIn import, your graph, editing it and the in-person graph swap work on the phone alone.
   Matches, meetups, sync and meeting transcription need a Big Brain server. The app calls
   `https://raiana-bigbrain.local:8443` by default; point it elsewhere with `EXPO_PUBLIC_BIG_BRAIN_URL`. Trust the
   server's certificate once per simulator with `xcrun simctl keychain booted add-root-cert rootCA.pem`.

iOS only: Relate publishes no Android build. [AGENTS.md](AGENTS.md) has the details of every part.

| Command | What it does |
|---|---|
| `npx expo run:ios` | Build and open the app on the simulator or a connected iPhone |
| `npm start` | Start Metro for an app that is already installed |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Typecheck |

## Code map

| Path | What is there |
|---|---|
| [`modules/relate-store`](modules/relate-store) | Relate on iOS: the Swift module the whole app reads and writes through |
| [`modules/nearby-exchange`](modules/nearby-exchange) | Phone-to-phone link (MultipeerConnectivity), sealed with a key made from the scanned code |
| [`modules/pdf-rows`](modules/pdf-rows) | Text lines of a PDF with their positions (PDFKit), for the LinkedIn import |
| [`src/linkedin`](src/linkedin) | LinkedIn PDF parsing and saving a profile into the graph |
| [`src/features/met`](src/features/met) | Meeting in person: the code, the graph swap, the "connected" moment |
| [`src/features/connections`](src/features/connections) | The Network tab and a person's page |
| [`src/features/assistant`](src/features/assistant) | The on-device assistant: policy, model, tasks, read-only tools |
| [`src/features/more-matches`](src/features/more-matches) | Get more matches |
| [`src/features/meeting`](src/features/meeting) | Recording, transcription queue, topics, meetings in the graph |
| [`src/features/braive`](src/features/braive) | Device registration, sync and push notifications |
| [`src/app`](src/app) | Screens and routes (Expo Router) |

## License

Copyright 2026 Raiana B.V. Licensed under the [Apache License, Version 2.0](LICENSE). See also [NOTICE](NOTICE).
The license grants no rights to the names "Braive" or "Big Brain". Relate and Neo4j are trademarks of
Neo4j, Inc. This project is not endorsed by Neo4j.
