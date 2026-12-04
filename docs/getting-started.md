# Running Project 2

From the repository root, check `node -v` and `npm -v` on VLab, then run:

```sh
npm ci
npm run build
npm test
npm start
```

Open `http://localhost:8080` while the server is running. Use Ctrl+C to stop it. The server uses `PORT` when supplied and otherwise listens on 8080.

The home page shows the saved collection. Select a card's name to open its details. An empty list is normal on first launch.

The app opens `data/cards.json` by default. Set `COLLECTION_FILE` to an alternate file path to use a different collection. Use a single app process for each file, and keep the file path in writable storage that survives a restart.

`npm run build` runs Node's parser over the project JavaScript because it is not transpiled. CI uses Node 22; verify the app on VLab before release.
