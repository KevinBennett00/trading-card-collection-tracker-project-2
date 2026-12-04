# Running the Project 2 starter

From the repository root, check `node -v` and `npm -v` on VLab, then run:

```sh
npm ci
npm run build
npm test
npm start
```

Open `http://localhost:8080` while the server is running. Use Ctrl+C to stop it. The server uses `PORT` when supplied and otherwise listens on 8080.

This pre-feature baseline contains a home response and a smoke test only. `npm run build` runs Node's parser over the project JavaScript because it is not transpiled. CI uses Node 22 as the starting runtime; check VLab before feature development and align the tested version with the course environment if needed.
