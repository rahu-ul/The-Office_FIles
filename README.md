# The Office Files

## Live Demo

[https://the-office-files.onrender.com](https://the-office-files.onrender.com)

## About the Project

The Office Files is a multiplayer mystery game that you play in a web browser. I built it as a social deduction game where a group works together to solve a missing file case, while some players have a secret reason to mislead the others. One person creates a room and shares its code so friends can join. Everyone gets a hidden role, and the group investigates, talks through the clues, and votes. I wanted to make a game that is easy to start with a group and gives everyone a reason to pay attention.

## How to Play

1. Create a room and share its six-character code, or join a room with a code someone gave you.
2. Once at least four players are in the room, the host can start the game. Players are assigned secret roles.
3. Read the case and investigate who took the Missing Master File.
4. Complete the three missions to help unlock more evidence. Inspect clues and compare what they say.
5. Discuss your theories with the group. Players can share messages, attach clues, and make one formal accusation during the discussion.
6. Vote for the person you think took the file and the player you think is a Saboteur. If the vote has a tie, the group gets one runoff.
7. Investigators win only if the group identifies both the fictional culprit and a real Saboteur. Otherwise, the Saboteurs win.

## Main Features

- Multiplayer rooms for 4 to 20 players, with room codes and invite links
- Four roles: Investigator, Saboteur, Senior Analyst, and Security Officer
- Three missions: Access Code Reconstruction, Memory Recovery, and Timeline Reconstruction
- Evidence board with clues that unlock as the team completes missions
- Discussion chat, clue sharing, formal accusations, and emergency meetings
- Secret ballots for the fictional culprit and the suspected Saboteur, with one runoff for ties
- Results with player roles, scores, awards, case stats, and room win history
- Rematches and multiple rounds in the same room

## Tech Stack

- React and TypeScript for the browser app
- Vite for local development and building the client
- Tailwind CSS for styling
- Framer Motion for animations
- Lucide React for icons
- Node.js and Express for the server and serving the built client
- Socket.IO for live multiplayer updates

## Run Locally

You need Node.js 22 or newer.

Install dependencies and build the app:

```bash
npm install
npm run build
```

Start the server:

```bash
npm start
```

Then open [http://localhost:3001](http://localhost:3001). The production-style local run uses one terminal: the server also serves the built client.

For development with Vite's live reload, open two terminals in the project folder. Run the server in the first one:

```bash
npm run server
```

Run the client in the second one:

```bash
npm run client
```

Then open [http://localhost:5173](http://localhost:5173). The development client connects to the server on port 3001.

## Project Structure

```text
client/
  src/            React pages, game phases, components, and styles
  index.html      Browser app entry page
server/
  src/            Express server, Socket.IO handlers, and game rules
shared/
  types.ts        Types shared by the client and server
tests/            Game and browser UI tests
package.json      Scripts and dependencies
render.yaml       Render service configuration
```

## Current Limitations

- Rooms, scores, and room history are stored in server memory. They are cleared when the server restarts or redeploys.
- The game currently has one case: The Missing Master File.
- There are no player accounts, so players join with a name and room code.
- A room is intended to run on one server instance because its game state is stored in memory.
