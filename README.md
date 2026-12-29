# The Office Files

A cinematic multiplayer social-deduction game for 4 to 20 colleagues, played in the browser on phones or computers. One case is included: **The Missing Master File**. A standard game takes about 10 to 11 minutes.

## First-time players

1. Open the game link. Press **How to Play** for a 8-step tour, or skip it.
2. Enter your name. Join with a room code, or host a new room.
3. In the lobby press **I'm ready**.
4. Read the case briefing, then reveal your secret role. Keep your screen to yourself.
5. **Investigate:** tap clues to inspect them. Open **Missions** and finish all three to unlock more evidence.
6. **Discuss:** say who you suspect and why. Open a clue and press **Attach to message** to show proof.
7. **Vote:** pick who took the file and which player is a saboteur, then lock your vote.
8. Read the results, then ask the host for a rematch.

The **How to Play** button stays at the top of every screen.

## Create and join a room

**Host:** under **Host a new room**, enter your name, choose pace, rounds and maximum players, and press **Create Room**. Share the 6-character code with **Copy code** or **Copy invite link**. Press **Start game** once at least 4 players are in.

**Everyone else:** open the invite link (the code is filled in) or open the site and type the code. Enter your name and press **Join Room**. Nobody can join after the game starts; they can join after a rematch.

## Game rules

### Phases

| Phase | Quick | Standard | Long | Ends early when |
|---|---|---|---|---|
| Case briefing | 25s | 35s | 45s | everyone continues |
| Role reveal | 25s | 35s | 45s | everyone continues |
| Investigation | 210s | 300s | 390s | two players call a meeting, or all players finish (15s warning) |
| Discussion | 100s | 180s | 240s | everyone is ready to vote |
| Vote | 45s | 60s | 75s | everyone has voted |
| Runoff (ties only) | 25s | 30s | 30s | everyone has voted |

The host can also end any of these phases.

### Roles

| Role | Appears | Ability, once per round |
|---|---|---|
| Investigator | always | none |
| Saboteur | 1 (4 to 6 players), 2 (7 to 12), 3 (13 to 20) | plant one anonymous note, and use one sabotage: black out the board for 20s or jam a colleague for 15s |
| Senior Analyst | 5+ players | compare two clues to learn whether both can be true. Also privately learns one player who is not a saboteur |
| Security Officer | 7+ players | firewall: block the next sabotage or lift an active one. Also receives security alerts |

Saboteurs know their partners and the real culprit. Planted notes are limited to two per round.

### The case

There are four story suspects, each with a wing and a card colour. The culprit changes every round. Five official records each narrow the case to two suspects, and two records that narrow it differently solve it. One record is open from the start. The others unlock when half of the investigators (rounded up) complete a mission; the last needs all three missions. Halfway through the investigation one genuine anonymous tip appears, so not every unsigned note is a lie.

### Missions

Each player can do all three. A wrong answer locks your missions for 5 seconds. Every completion counts, whoever makes it, so progress never exposes a role.

- **Access Code Reconstruction:** build a 4-digit code from the access log. The fourth digit differs between players.
- **Memory Recovery:** memorise five items shown for 5 seconds, then repeat the order.
- **Timeline Reconstruction:** order five events using four rules.

### Victory conditions

- **Investigators win** only if the most-chosen suspect is the culprit **and** the most-voted player is a saboteur.
- **Saboteurs win** otherwise, including a tie that survives the runoff, or no votes.

### Voting

Both answers are submitted together and cannot be changed. You cannot vote for yourself. A tie on either question gets one runoff of the whole ballot, with every name available, so tied names are never shown. Ballots and vote totals are never shown. Ballots and vote totals are never shown, only the outcome. A runoff does list the tied names.

### Eliminated, disconnected and inactive players

- There is no mid-game elimination. Everyone plays until the vote ends the round.
- A disconnected player has 15 seconds to return before they stop blocking the game and the host role moves on.
- Reopening the page in the same tab restores your seat. If the tab was closed, use **Rejoin room** on the landing page.
- A player who does not vote abstains.
- Players still offline at the next round or rematch are removed.

### Scoring

Win 100. Investigators: 25 per mission, and each investigator gets 50 if the team exposes a saboteur and 50 if it names the culprit, so points never reveal a ballot. Saboteurs: 50 if the player vote does not expose a saboteur. Awards (MVP, Best Detective, Best Saboteur, Perfect Deduction) are recognition only.

## Features

- Landing page, 8-step tutorial with previews, contextual tips and highlights for lobby, role, investigation, meeting, vote and results.
- Case briefing, private role reveal, phase tracker, server-synced countdown.
- Evidence board: inspect, save, compare side by side, connect, and attach to chat.
- Three missions checked on the server, four roles with limited abilities.
- Emergency meetings, chat, formal accusations, anonymous locked voting, runoff.
- Results with solution, planted notes, vote totals, roles, awards, statistics, room win history and rematch.

## Architecture

React, TypeScript, Vite, Tailwind, Framer Motion, Lucide; Node, Express, Socket.IO. Game state is in memory.

| File in `server/src` | Responsibility |
|---|---|
| `GameEngine` | actions, phase flow, timers |
| `GameState` | room and player types |
| `GamePhases` | entering a phase |
| `GameRules` | durations, limits, scoring values, win rule |
| `RoleManager` | role assignment and abilities |
| `EvidenceManager` | the case, records, tips, planting, comparison |
| `MissionManager` | mission content and validation |
| `VotingManager` | ballots, tallies, runoff |
| `ScoringManager` | results and awards |
| `RoomManager` | rooms, players, host |
| `ViewBuilder` | the private payload for each player |
| `SocketHandlers` | transport, reconnection, rate limits |

The server assigns roles, checks answers and counts votes. Each player receives only their own role, missions and ballot.

## Run locally

Requires Node 22 or newer.

    npm install
    npm run build
    npm start

Open http://localhost:3001. To try a full game alone, use four separate tabs.

For development with live reload, run `npm run server` and `npm run client` in two terminals, then open http://localhost:5173.

## Tests

    npm test

36 tests: engine rules with a controlled clock, and complete games with 4, 8 and 20 players over real sockets.

    npm install --no-save playwright
    npx playwright install chromium
    npm run test:ui

Plays a 4-player game in real browsers and checks each main screen at 360, 390, 768 and 1280px for overflow, small touch targets and page errors. Screenshots go to `ui-shots/`.


### Latest results (29 December 2026, Node 22)

| Check | Result |
|---|---|
| `npm test` | 36 passed, 0 failed |
| `npm run test:ui` (Chromium) | no overflow, small touch target or page error found |
| `npm run build` | succeeds, with a Vite notice that the script bundle is over 500 kB |

## Deploy

Use one long-running Node server. Rooms live in memory, so run exactly one instance.

**Render web service**

1. Push the project to GitHub and create a Web Service from it.
2. Build command: `npm install --include=dev && npm run build`
3. Start command: `npm start`
4. Health check path: `/health`

The same service serves the website and the sockets, so no other setting is needed. A free instance may sleep when idle, so open the link a few minutes before playing. A restart or redeploy ends all games.

**Optional separate frontend on Vercel:** set `VITE_SERVER_URL` on Vercel to the Render URL, and `CLIENT_ORIGIN` on Render to the Vercel URL.

## Known limitations

- Game state and room history are lost when the server restarts.
- Points and awards can hint at how a player voted, although votes are never listed.
- A watchful player may notice that a colleague's finished mission did not raise the team count.
- Saved clues and drawn links are personal and stay in your browser tab.
- Players in the same room can share answers aloud.
- Rate limits are per connection and address; this is not protection against a determined attacker.
- Balance and timings have not been tested with real groups.
- Tested in Chromium only, not on physical phones, Safari or Firefox.

## Not complete

- Only one case. The case selector lists it alone.
- No sound, spectators or accounts.
