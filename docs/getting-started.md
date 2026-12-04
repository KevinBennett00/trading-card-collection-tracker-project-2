# Running Project 2

From the repository root, check `node -v` and `npm -v` on VLab, then run:

```sh
npm ci
npm run build
npm test
npm start
```

Open `http://localhost:8080` while the server is running. Use Ctrl+C to stop it. The server uses `PORT` when supplied and otherwise listens on 8080.

The home page shows the saved collection. Select **Add card** to enter a name, game, set name, and card number. Select a saved card's name for its details, then choose **Edit card** or **Remove card**. Removing a card requires confirmation. An empty list is normal on first launch.

For a quick browser check, add two sample cards, open one card's details, edit its card number, and confirm it still shows the new value after restarting the app. Open the removal page, cancel once to verify the card stays, then confirm the removal and verify the other card still appears. For a class demo, use sample records only: the app is a shared collection without user accounts.

The app opens `data/cards.json` by default. Set `COLLECTION_FILE` to an alternate file path to use a different collection. Use a single app process for each file, and keep the file path in writable storage that survives a restart.

`npm run build` runs Node's parser over the project JavaScript because it is not transpiled. CI uses Node 22; verify the app on VLab before release.
