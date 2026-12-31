# <p align="center">PixelCat</p>

<p align="center">
  <strong>Draw. Guess. Rate. Laugh. Repeat.</strong>
</p>

<p align="center">
  A chaotic real-time multiplayer pixel drawing party game built for friends, Discord communities, and browser-game nights.
</p>

<p align="center">
  <a href="https://pixelcatgame.vercel.app"><strong>Play the live demo</strong></a>
  ·
  <a href="#-quick-start"><strong>Run locally</strong></a>
  ·
  <a href="#2-configure-firebase"><strong>Connect Firebase</strong></a>
  ·
  <a href="#3-configure-the-discord-login"><strong>Configure Discord</strong></a>
</p>

<p align="center">
  <img src="https://pixelcatgame.vercel.app/assets/Logo.png" alt="PixelCat logo" width="220" />
</p>

---

## 🎮 About the game

PixelCat is a multiplayer drawing game where everyone gets a prompt, creates a pixel drawing, and rates the results to crown the winners.

- Create or join private and public rooms
- Draw with a responsive pixel-art canvas
- Submit drawings before the timer ends
- Review and rate other players' work
- Track stars and climb the leaderboard
- Sign in with Discord
- Play in a regular browser or inside a Discord Activity

## ✨ Features

- Real-time multiplayer rooms with Firebase Realtime Database
- Firestore-backed Discord profiles and leaderboards
- Private rooms with optional passwords
- Animated lobby, game, review, and results screens
- Music and sound controls
- Discord OAuth login for the web version
- Discord Embedded App SDK support
- Responsive interface for desktop and mobile

## 🧰 Tech stack

| Technology | Purpose |
|---|---|
| React 19 | User interface |
| Vite | Development and production builds |
| React Router | Application routing |
| Firebase Realtime Database | Multiplayer room state |
| Firebase Firestore | Player profiles and leaderboard data |
| Discord OAuth | Web login |
| Discord Embedded App SDK | Discord Activity integration |
| Lucide React | Interface icons |

## 🚀 Quick start

### 1. Fork or clone

```bash
git clone https://github.com/ajsal-dev/PixelCat.git
cd PixelCat
npm install
```

Forking the repository is the easiest way to make it your own and deploy a multiplayer game for your community.

### 2. Configure Firebase

Open `src/firebase.js` and replace every:

```js
#add your firebase details
```

value with the web app configuration from your own Firebase project.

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

In your Firebase console:

1. Create a project.
2. Add a Web app.
3. Enable **Realtime Database**.
4. Enable **Firestore Database**.
5. Configure database and storage security rules for your intended audience.
6. Copy the web app values into `src/firebase.js`.

> Firebase web configuration values identify your project; they are not service-account credentials. Never add private service-account keys or Firebase Admin SDK credentials to this frontend repository.

### 3. Configure the Discord login

Create an OAuth2 application in the [Discord Developer Portal](https://discord.com/developers/applications).

Add your deployed website URL as a redirect URL, then create an environment file:

```env
VITE_DISCORD_CLIENT_ID=your_discord_application_client_id
```

Update the redirect URL in `src/store/GameContext.jsx` from:

```js
const redirectUri = encodeURIComponent('https://pixelcatgame.vercel.app');
```

to the URL of your own deployment, for example:

```js
const redirectUri = encodeURIComponent('https://your-game.vercel.app');
```

Do not publish a Discord client secret or bot token in a frontend project. The `VITE_DISCORD_CLIENT_ID` is public application information used for OAuth login.

### 4. Start the game

```bash
npm run dev
```

Open the local URL shown by Vite, usually `http://localhost:5173`.

## 🌐 Hosting

PixelCat is ready to host on Vercel or another static Vite hosting platform.

### Vercel

1. Import your fork into Vercel.
2. Add `VITE_DISCORD_CLIENT_ID` under **Environment Variables**.
3. Deploy the project.
4. Update your Firebase authorized domains.
5. Update the Discord OAuth redirect URI in both the Discord Developer Portal and `src/store/GameContext.jsx`.

### Production build

```bash
npm run build
npm run preview
```

## 💬 Discord Activity setup

The repository includes Discord Activity detection and proxy handling in `src/proxyInterceptor.js`.

If you enable PixelCat as a Discord Activity, also configure:

- Your Discord application client ID
- Discord Activity URL mappings
- Realtime Database and Firestore proxy mappings
- Firebase database rules that permit the intended access
- The `#add UR url` Firebase proxy value in `src/proxyInterceptor.js`

Replace:

```js
const DB_URL = '#add UR url';
```

with the Firebase URL required by your Discord proxy configuration.

## 📁 Project structure

```text
src/
├── components/       # Reusable game and modal components
├── pages/            # Lobby, room, game, review, and result screens
├── store/            # Shared game state and Discord authentication
├── assets/           # Local source assets
├── firebase.js       # Firebase initialization and configuration
└── proxyInterceptor.js # Discord Activity Firebase proxy handling
```

## 🔒 Security checklist before publishing

- Rotate and remove any credentials that were ever committed to Git history.
- Keep service-account JSON, Firebase Admin SDK credentials, Discord bot tokens, Discord client secrets, and private API keys out of frontend code.
- Restrict Firebase authorized domains and set least-privilege database rules.
- Use separate Firebase projects for development and production when practical.
- Enable required providers and environment variables in your hosting dashboard.
- Review repository history and GitHub secret alerts before making the repository public.
- Never use the Discord implicit OAuth flow for server-side operations; keep privileged operations outside the browser.

## 👨‍💻 Developer

Built and maintained by **Ajsal**.

Explore more projects and games at **[ajsal.vercel.app](https://ajsal.vercel.app)**.

## 🤝 Contributing

Fork this repository, create a branch, and submit a pull request for improvements. Bug reports and feature ideas are welcome.

```bash
git checkout -b feature/my-improvement
npm run lint
npm run build
```

## 📜 License

License details have not been selected for this repository yet.
