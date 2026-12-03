# big-brain

The Braive phone app, built with Expo, React Native, TypeScript and Expo Router. Each attendee's
knowledge graph lives on their own phone in [Relate](https://github.com/relatedb/relate), Neo4j's
embedded graph database. The phone syncs the graph to the central Big Brain server, records meetings,
and shows matches and meetups.

> **Relate by Neo4j Hackathon entry.** The main repository is the server,
> [raiana-ai-nl/big-brain-server](https://github.com/raiana-ai-nl/big-brain-server). Its README has the
> judges' quick start, which needs no phone, plus how Braive uses Relate, the AI-use disclosure, the
> third-party tools and the data and privacy notes. Those apply to this app too.

**Storage mode: single file.** The phone keeps its graph in one Relate `.rl` file (`user-data.rl` in
Application Support). It holds one person's own graph, and the app is its only writer. As one file, it
is backed up whole, one iOS data-protection class covers it, and the person's data can be removed by
deleting that one file. The server uses Relate's directory mode instead. The server README explains
[which mode is used where, and why](https://github.com/raiana-ai-nl/big-brain-server#which-storage-mode-and-why).

**iOS only for now.** Relate publishes no Android build, so the on-device store (`modules/relate-store`)
and the features built on it run only on iOS. The app needs a development build (`npx expo run:ios`),
not Expo Go. Running it also needs Xcode, your own Firebase project (`GoogleService-Info.plist`) and a
running Big Brain server whose certificate the phone trusts. See [AGENTS.md](AGENTS.md) for the details.

## Setup

```bash
npm install
npm start
```

Then build and open the app on the iOS simulator or a connected iPhone with `npx expo run:ios`.

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Start the Expo dev server |
| `npm run ios` | Open on the iOS simulator |
| `npm run android` | Open on the Android emulator |
| `npm run lint` | Lint with ESLint |

## Structure

- `src/app/` — screens and layouts (Expo Router, file-based routes)
- `assets/` — app icon and splash images

## License

Copyright 2026 Raiana B.V. Licensed under the [Apache License, Version 2.0](LICENSE). See also [NOTICE](NOTICE).
The license grants no rights to the names "Braive" or "Big Brain". Relate and Neo4j are trademarks of
Neo4j, Inc. This project is not endorsed by Neo4j.
