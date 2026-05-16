import React, { createContext, useState, useContext, useEffect, useRef } from 'react';
import { DiscordSDK } from '@discord/embedded-app-sdk';
import { db, firestore } from '../firebase';
import { ref, set, get, update, onValue, off, remove } from 'firebase/database';
import { doc, getDoc, setDoc } from 'firebase/firestore';

const GameContext = createContext();

let discordSdk = null;
try {
  discordSdk = new DiscordSDK(import.meta.env.VITE_DISCORD_CLIENT_ID || '1234567890');
} catch (error) {
  console.error("Failed to initialize Discord SDK:", error);
}

export const GameProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('pixelCatUser');
    return saved ? JSON.parse(saved) : { name: 'PixelUser', stars: 0, id: '1', avatar: null };
  });
  const [soundVolume, setSoundVolume] = useState(0.5);
  const [musicVolume, setMusicVolume] = useState(0.3);
  const [room, setRoom] = useState(null);
  const [discordAuthorized, setDiscordAuthorized] = useState(() => {
    return !!localStorage.getItem('pixelCatUser');
  });
  const [globalError, setGlobalError] = useState('');
  const [serverTimeOffset, setServerTimeOffset] = useState(0);
  const musicRef = useRef(null);

  useEffect(() => {
    if (!db) return;
    const offsetRef = ref(db, '.info/serverTimeOffset');
    const unsubscribe = onValue(offsetRef, (snap) => {
      setServerTimeOffset(snap.val() || 0);
    });
    return () => off(offsetRef); // or unsubscribe() if it was standard onValue
  }, []);

  const getServerTime = () => Date.now() + serverTimeOffset;

  const playSound = (soundName) => {
    try {
      const audio = new Audio(`/assets/${soundName}`);
      audio.volume = soundVolume;
      audio.play().catch(() => { });
    } catch (e) { }
  };

  const playClickSound = () => playSound('clicksound.mp3');

  const startMusic = () => {
    if (!musicRef.current) {
      const music = new Audio('/assets/lobbybackgroundmusic.mp3');
      music.volume = musicVolume;
      music.loop = true;
      music.play().catch(() => { });
      musicRef.current = music;
    } else {
      musicRef.current.play().catch(() => { });
    }
  };

  const stopMusic = () => {
    if (musicRef.current) {
      musicRef.current.pause();
    }
  };

  useEffect(() => {
    if (musicRef.current) {
      musicRef.current.volume = musicVolume;
    }
  }, [musicVolume]);

  const saveUserToFirebase = async (discordUser) => {
    try {
      if (!firestore) return;
      const userRef = doc(firestore, 'users', discordUser.id);

      const snapshot = await getDoc(userRef);
      let existingStars = 0;
      if (snapshot.exists()) {
        existingStars = snapshot.data().stars || 0;
      }

      const userData = {
        id: discordUser.id,
        name: discordUser.username,
        avatar: discordUser.avatar ? `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png` : 'https://cdn.discordapp.com/embed/avatars/0.png',
        stars: existingStars,
        lastActive: new Date().toISOString()
      };

      await setDoc(userRef, userData, { merge: true });
      setUser(userData);
      localStorage.setItem('pixelCatUser', JSON.stringify(userData));
      setDiscordAuthorized(true);
    } catch (e) {
      console.error("Firebase save error:", e);
      const fallbackUser = { name: discordUser.username, stars: 0, id: discordUser.id, avatar: discordUser.avatar ? `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png` : 'https://cdn.discordapp.com/embed/avatars/0.png' };
      setUser(fallbackUser);
      localStorage.setItem('pixelCatUser', JSON.stringify(fallbackUser));
      setDiscordAuthorized(true);
    }
  };

  const loginWithDiscordWeb = () => {
    const clientId = import.meta.env.VITE_DISCORD_CLIENT_ID;
    if (!clientId || clientId === 'YOUR_DISCORD_CLIENT_ID') {
      alert("Please configure VITE_DISCORD_CLIENT_ID in the .env file.");
      return;
    }
    const redirectUri = encodeURIComponent('https://pixelcatgame.vercel.app');
    const oauthUrl = `https://discord.com/api/oauth2/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=token&scope=identify`;
    window.location.href = oauthUrl;
  };

  const logout = () => {
    localStorage.removeItem('pixelCatUser');
    setDiscordAuthorized(false);
    setUser({ name: 'PixelUser', stars: 0, id: '1', avatar: null });
  };

  useEffect(() => {
    const hash = window.location.hash;
    if (hash && hash.includes("access_token")) {
      const fragment = new URLSearchParams(hash.substring(1));
      const accessToken = fragment.get('access_token');

      if (accessToken) {
        window.history.replaceState(null, null, window.location.pathname);

        fetch('https://discord.com/api/users/@me', {
          headers: { Authorization: `Bearer ${accessToken}` }
        })
          .then(res => res.json())
          .then(data => {
            saveUserToFirebase(data);
          })
          .catch(err => console.error("Failed to fetch Discord user:", err));
        return;
      }
    }

    if (!localStorage.getItem('pixelCatUser')) {
      const setupDiscordEmbedded = async () => {
        if (!discordSdk) return;
        try {
          await discordSdk.ready();
          const { code } = await discordSdk.commands.authorize({
            client_id: import.meta.env.VITE_DISCORD_CLIENT_ID || '1234567890',
            response_type: 'code',
            state: '',
            prompt: 'none',
            scope: ['identify']
          });

          const mockDiscordUser = {
            id: discordSdk.channelId ? `user_${Math.floor(Math.random() * 1000)}` : '123',
            username: 'DiscordUser' + Math.floor(Math.random() * 1000),
            avatar: null
          };

          await saveUserToFirebase(mockDiscordUser);

        } catch (e) {
          console.log('Not running in Discord iframe or embedded setup failed.');
        }
      };
      setupDiscordEmbedded();
    }
  }, []);

  const closeError = () => {
     setGlobalError('');
     window.location.href = '/';
  };

  return (
    <GameContext.Provider value={{
      user, setUser,
      soundVolume, setSoundVolume,
      musicVolume, setMusicVolume,
      playClickSound, playSound, startMusic, stopMusic,
      room, setRoom,
      discordAuthorized, loginWithDiscordWeb, logout,
      globalError, setGlobalError, getServerTime
    }}>
      {children}
      {globalError && (
        <div className="modal-overlay" style={{ zIndex: 10000 }}>
          <div className="pixel-modal" style={{ textAlign: 'center' }}>
            <h2 className="pixel-modal-title" style={{ color: '#ff3333' }}>ERROR</h2>
            <p style={{ margin: '20px 0', fontSize: '24px', color: '#fff' }}>{globalError}</p>
            <button className="pixel-button" onClick={closeError}>OK</button>
          </div>
        </div>
      )}
    </GameContext.Provider>
  );
};

export const useGame = () => useContext(GameContext);
