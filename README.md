# <p align="center">PixelCat</p>

<p align="center">
  <strong>Draw. Guess. Rate. Laugh. Repeat.</strong>
</p>

<p align="center">
  A chaotic real-time multiplayer pixel drawing party game built for friends and Discord communities.
</p>

<p align="center">
  <a href="https://pixelcatgame.vercel.app"><strong>Play the live demo</strong></a>
  ·
  <a href="#-quick-start"><strong>Setup guide</strong></a>
  ·
  <a href="#-license"><strong>MIT License</strong></a>
</p>

<p align="center">
  <img src="https://pixelcatgame.vercel.app/assets/Logo.png" alt="PixelCat logo" width="220" />
</p>

---

## 🎮 About the game

PixelCat is a multiplayer drawing party game where players receive prompts, create pixel art, review other drawings, and compete for stars and leaderboard positions.

- Create or join public and password-protected private rooms
- Draw on a responsive pixel-art canvas
- Submit drawings before the timer ends
- Review and rate other players' work
- Track stars and leaderboard rankings
- Login with Discord OAuth
- Fork and host your own private multiplayer game

## ✨ Features

- Real-time multiplayer rooms with Firebase Realtime Database
- Firestore-backed player profiles and leaderboard data
- Public and private rooms with optional passwords
- Animated lobby, game, review, and results screens
- Music and sound controls
- Browser-based Discord OAuth login
- Responsive desktop and mobile interface

## 🧰 Tech stack

| Technology | Purpose |
|---|---|
| React 19 | User interface |
| Vite | Development and production builds |
| React Router | Application routing |
| Firebase Realtime Database | Multiplayer room state |
| Firebase Firestore | Player profiles and leaderboard data |
| Discord OAuth | Browser login |
| Lucide React | Interface icons |

## 🚀 Quick start

### 1. Fork the repository

Create your own fork, then clone it locally:

```bash
git clone https://github.com/YOUR_USERNAME/PixelCat.git
cd PixelCat
npm install
```

### 2. Create a Firebase project

1. Open the [Firebase Console](https://console.firebase.google.com/).
2. Create a new project.
3. Add a Web app.
4. Enable **Realtime Database**.
5. Enable **Firestore Database**.
6. Add your deployment domain under **Authentication → Settings → Authorized domains**.
7. Configure least-privilege Realtime Database and Firestore rules.

Open `src/firebase.js` and replace every placeholder:

```js
apiKey: "#add your firebase details",
authDomain: "#add your firebase details",
databaseURL: "#add your firebase details",
projectId: "#add your firebase details",
storageBucket: "#add your firebase details",
messagingSenderId: "#add your firebase details",
appId: "#add your firebase details"
```

> Firebase web configuration identifies your project. It is not a private service-account key. Never add Firebase Admin SDK credentials, service-account JSON, bot tokens, or client secrets to frontend code.

### 3. Configure Discord login

1. Open the [Discord Developer Portal](https://discord.com/developers/applications).
2. Create or select an application.
3. Open **OAuth2** and copy the application's **Client ID**.
4. Add your exact deployed URL as an OAuth2 redirect URL.
5. Use the protocol and domain of the URL that hosts your game.

Create a local environment file:

```env
VITE_DISCORD_CLIENT_ID=YOUR_DISCORD_CLIENT_ID
```

The OAuth redirect currently uses `window.location.origin`, so the URL must exactly match an redirect URL registered with Discord and your hosting domain.

For Vercel, add `VITE_DISCORD_CLIENT_ID` under **Project Settings → Environment Variables**, then redeploy.

Do not put your Discord client secret or bot token in the source code or a `VITE_` environment variable.

### 4. Run locally

```bash
npm run dev
```

Open the local URL shown by Vite, usually `http://localhost:5173`.

Sign in with Discord after configuring Firebase and Discord OAuth.

## 🌐 Hosting

PixelCat is a client-side Vite app and can be deployed on Vercel or another static hosting platform.

### Deploy on Vercel

1. Import your PixelCat fork into Vercel.
2. Add `VITE_DISCORD_CLIENT_ID` as an environment variable.
3. Deploy the project.
4. Copy the final production URL.
5. Register that exact URL as a Discord OAuth2 redirect.
6. Add the production domain to Firebase authorized domains.
7. Redeploy if environment variables or the domain changed.

### Production build

```bash
npm run build
npm run preview
```

## 📁 Project structure

```text
src/
├── components/       # Lobby and game modal components
├── pages/            # Lobby, room, drawing, review, and result screens
├── store/            # Shared game state and Discord OAuth login
├── assets/           # Local source assets
└── firebase.js       # Firebase initialization and configuration
```

## 🔒 Public-release checklist

- Replace every `#add your firebase details` placeholder with your own Firebase configuration.
- Replace `YOUR_DISCORD_CLIENT_ID` with a public Discord application Client ID.
- Never commit `.env`, `.env.local`, service-account JSON, Discord secrets, or private API keys.
- Review Git history and rotate credentials that were ever exposed.
- Configure Firebase authorization domains and secure database rules.
- Register only the redirect URLs that belong to your website.
- Keep server-side secrets and privileged operations outside this browser application.
- Enable GitHub secret scanning for the public repository when available.

## 👨‍💻 Developer

Built and maintained by **Ajsal**.

Explore more projects and games at **[ajsal.vercel.app](https://ajsal.vercel.app)**.

## 🤝 Contributing

Fork the repository, create a branch, and submit a pull request.

```bash
git checkout -b feature/my-improvement
npm run lint
npm run build
```

## 📜 License

PixelCat is licensed under the **MIT License**. See [`LICENSE`](LICENSE) for the full text.

MIT permits anyone to use, copy, modify, merge, publish, distribute, sublicense, and sell copies of the software, provided the copyright notice and license permission remain included.
