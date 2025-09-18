 # Hogwarts Leaderboard

 A full stack monorepo showcasing a real time Hogwarts House Cup leaderboard.

 - Backend: Node.js + WebSocket server with SQLite persistence and data ingestion scripts
 - Frontend: React + TypeScript app with live updates via Socket.IO

 ## Quick Start

 This is a monorepo. Please follow the detailed instructions in each package:

 - Backend setup and run: see [`backend/README.md`](./backend/README.md)
 - Frontend setup and run: see [`frontend/README.md`](./frontend/README.md)

 ## Environment

 - Backend default WebSocket URL: `http://localhost:3001`
 - Frontend expects `VITE_WS_URL` in a `.env` file. Example:

 ```bash
 # frontend/.env
 VITE_WS_URL=http://localhost:3001
 ```

 ## Development Tips

 - Start backend first so the WebSocket endpoint is available
 - Then start the frontend dev server and open the app in your browser


## UI Preview

![Hogwarts Leaderboard UI](./leaderboard-ui.png)