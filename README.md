# <p align="center">PixelCat</p>

<p align="center">
  <strong>Draw. Rate. Win.</strong>
</p>

<p align="center">
  A multiplayer pixel-art drawing game: join a room, draw the prompt, rate the art, and see who wins.
</p>

<p align="center">
  <a href="https://pixelcatgame.vercel.app"><strong>Play PixelCat</strong></a>
  ·
  <a href="#-run-your-own-game"><strong>Run your own game</strong></a>
  ·
  <a href="#-license"><strong>MIT License</strong></a>
</p>

<p align="center">
  <img src=/public/assets/logobgremoved.png alt="PixelCat logo" width="220" />
</p>

---

> PixelCat's public server is officially closed so you can't play it from "pixelcatgame.vercel.app", Host your own and enjoy with friends

## 🎮 How it works

1. Sign in with Discord in your web browser.
2. Choose **Play** to join an available public room, **Join** to enter a room code, or **Create** to start a public or password-protected room.
3. Wait in the room lobby. The game begins when the 60-second lobby timer ends, or when the room reaches 10 players. A room with only its host is removed when the timer expires.
4. Draw the displayed prompt on the pixel grid before the 60-second drawing timer runs out.
5. Review each submitted drawing. Players can give other players' work a one-to-five-star rating; you cannot rate your own drawing. Each drawing gets a 10-second review window.
6. Check the round results. Scores are added to the player's saved star total; public rooms can play again.

## ✨ What is included

- A React single-page game with lobby, room, drawing, review, and results screens
- Public matchmaking and rooms you can create or join by code
- Optional password prompt for private rooms
- A grid-based drawing canvas with pencil, eraser, preset colors, and custom color selection
- Discord OAuth login in the browser
- Firebase Realtime Database for rooms, players, drawings, votes, and game timing
- Firebase Firestore for player profiles, cumulative stars, and the global top-20 leaderboard
- Lobby music, sound effects, and volume controls

> PixelCat is a browser game. The current setup uses Discord for login; it does not require or configure a Discord Activity.

## 🧰 Built with

- React 19 and Vite
- React Router
- Firebase Realtime Database and Firestore
- Discord OAuth 2.0
- Lucide React

## 🚀 Run your own game

### 1. Fork and install

Fork this repository on GitHub, then clone your fork:

```bash
git clone https://github.com/YOUR_USERNAME/PixelCat.git
cd PixelCat
npm install
```

### 2. Create and configure Firebase

Create a Firebase project and register a **Web app**. Enable **Realtime Database** and **Cloud Firestore**. Choose database locations and configure security rules for your own deployment.

In `src/firebase.js`, replace each `#add your firebase details` value with the corresponding value from your Firebase web app configuration:

```js
const firebaseConfig = {
  apiKey: "#add your firebase details",
  authDomain: "#add your firebase details",
  databaseURL: "#add your firebase details",
  projectId: "#add your firebase details",
  storageBucket: "#add your firebase details",
  messagingSenderId: "#add your firebase details",
  appId: "#add your firebase details"
};
```

This app reads and writes both the Realtime Database and Firestore directly from the browser. Configure rules deliberately before inviting players. Room passwords are part of the client-side room flow, not a substitute for Firebase authorization; do not store sensitive information in game data.

Firebase web-app configuration is intended for client applications. Never put a Firebase service-account JSON file, Admin SDK credential, or other private server key in this frontend project.

### 3. Set up Discord OAuth login

1. Create an application in the [Discord Developer Portal](https://discord.com/developers/applications).
2. Copy its **Application ID / Client ID**.
3. In the application's **OAuth2** settings, register the exact origin where PixelCat will run as a redirect URL. For local development, register `http://localhost:5173`; register your production origin too.
4. Add your Client ID to a local `.env.local` file in the repository root:

   ```env
   VITE_DISCORD_CLIENT_ID=YOUR_DISCORD_CLIENT_ID
   ```

The login code uses `window.location.origin` as the redirect URI. The registered URI must match the current origin exactly, including protocol and port. Vite loads `VITE_` variables into the browser bundle, so a Discord Client ID is public; never use a Discord client secret or bot token here. The repository's `.gitignore` ignores `*.local` files, including `.env.local`.

### 4. Start the development server

```bash
npm run dev
```

Open the local address printed by Vite (normally `http://localhost:5173`), then select **Login with Discord**.

## 🌍 Build and deploy

Build the production site with:

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

For Vercel or another static Vite host:

1. Import your fork and use `npm run build` as the build command; Vite outputs the site to `dist`.
2. Set `VITE_DISCORD_CLIENT_ID` in the hosting provider's environment variables.
3. Deploy, then register the deployed site's exact origin in the Discord OAuth2 redirect URL list.
4. Ensure the deployed domain can use your Firebase project, and review the Realtime Database and Firestore rules for the access your game needs.

If you use a host that does not automatically serve a single-page app's `index.html` for client-side routes, add its SPA fallback/rewrite configuration.

## 🗂️ Repository map

```text
public/assets/       # Game images, sounds, and music
src/components/      # Room creation/join and lobby modals
src/pages/           # Lobby, room, game, review, and results
src/store/           # Shared game state and Discord OAuth flow
src/firebase.js      # Firebase app, Realtime Database, and Firestore setup
```

The main routes are `/`, `/room/:id`, `/game/:id`, `/review/:id`, and `/result/:id`.

## 🔐 Before making a fork public

- Replace all Firebase placeholders and use Firebase projects you control.
- Set up and test Realtime Database and Firestore security rules; client-side checks alone do not secure data.
- Register only the Discord OAuth redirect origins you use.
- Keep `.env.local`, Discord secrets, bot tokens, service-account keys, and private API credentials out of Git.
- Review the full Git history for previously committed credentials and rotate anything exposed.

## 👨‍💻 Developer

Made by **Ajsal**. See more of my work at **[ajsal.vercel.app](https://ajsal.vercel.app)**.

## 🤝 Contributing

Fork the project, create a branch, and submit a pull request. Before opening one, run:

```bash
npm run lint
npm run build
```

## 📜 License

PixelCat is provided under the **MIT License**. See [`LICENSE`](LICENSE) for the license terms.
