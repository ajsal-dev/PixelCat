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
    try {
      const saved = localStorage.getItem('pixelCatUser');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Clear old mock users automatically
        if (parsed.id === '123' || (typeof parsed.id === 'string' && parsed.id.startsWith('user_'))) {
          localStorage.removeItem('pixelCatUser');
          return { name: 'PixelUser', stars: 0, id: '1', avatar: null };
        }
        return parsed;
      }
    } catch (e) { }
    return { name: 'PixelUser', stars: 0, id: '1', avatar: null };
  });
  const [soundVolume, setSoundVolume] = useState(0.5);
  const [musicVolume, setMusicVolume] = useState(0.3);
  const [room, setRoom] = useState(null);
  const [discordAuthorized, setDiscordAuthorized] = useState(() => {
    const saved = localStorage.getItem('pixelCatUser');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.id === '123' || (typeof parsed.id === 'string' && parsed.id.startsWith('user_'))) return false;
        return true;
      } catch (e) { return false; }
    }
    return false;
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

  // Remote Login Session ID
  const [loginSessionId] = useState(() => Math.random().toString(36).substring(2, 15));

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
      return userData;
    } catch (e) {
      console.error("Firebase save error:", e);
      const fallbackUser = { name: discordUser.username, stars: 0, id: discordUser.id, avatar: discordUser.avatar ? `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png` : 'https://cdn.discordapp.com/embed/avatars/0.png' };
      setUser(fallbackUser);
      localStorage.setItem('pixelCatUser', JSON.stringify(fallbackUser));
      setDiscordAuthorized(true);
      return fallbackUser;
    }
  };

  const loginWithDiscordWeb = () => {
    const clientId = import.meta.env.VITE_DISCORD_CLIENT_ID;
    if (!clientId || clientId === 'YOUR_DISCORD_CLIENT_ID') {
      alert("Please configure VITE_DISCORD_CLIENT_ID in the .env file.");
      return;
    }
    const redirectUri = encodeURIComponent('https://pixelcatgame.vercel.app');
    // Pass the loginSessionId in the state parameter
    const oauthUrl = `https://discord.com/api/oauth2/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=token&scope=identify&state=${loginSessionId}`;

    // If we are in the Discord SDK (Activity), window.location.href won't work properly
    // We must use Discord's native command to open external links, as window.open is blocked
    if (discordSdk && discordSdk.channelId) {
      discordSdk.commands.openExternalLink({ url: oauthUrl });
    } else {
      window.location.href = oauthUrl;
    }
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
      const stateParam = fragment.get('state');

      if (accessToken) {
        // Immediately block the game from rendering in the external browser
        document.body.innerHTML = "<div style='background:#1a1a2e;color:white;display:flex;justify-content:center;align-items:center;height:100vh;flex-direction:column;font-family:sans-serif;'><h1 id='auth-status'>Authenticating... Please wait.</h1></div>";
        window.history.replaceState(null, null, window.location.pathname);

        fetch('https://discord.com/api/users/@me', {
          headers: { Authorization: `Bearer ${accessToken}` }
        })
          .then(res => res.json())
          .then(async data => {
            const userData = await saveUserToFirebase(data);
            if (stateParam && db) {
              try {
                await set(dbRef(db, `auth_sessions/${stateParam}`), userData);
              } catch (err) {
                console.error("Failed to sync auth session to Firebase:", err);
              }
              const statusEl = document.getElementById('auth-status');
              if (statusEl) {
                statusEl.innerHTML = "Login Successful!<br/><span style='font-size:18px;font-weight:normal;color:#ccc;'>You can safely close this tab and return to Discord.</span>";
              }
              setTimeout(() => window.close(), 1500);
            } else {
              window.location.reload();
            }
          })
          .catch(err => {
            console.error("Failed to fetch Discord user:", err);
            document.body.innerHTML = "<div style='color:white;background:red;padding:20px;'>Authentication Failed. Please return to Discord.</div>";
          });
        return;
      }
    }

    if (!localStorage.getItem('pixelCatUser')) {
      const setupDiscordEmbedded = async () => {
        if (!discordSdk) return;
        try {
          await discordSdk.ready();
          document.body.classList.add('discord-activity');
          // We are in Discord! Wait for the external browser login to complete
          // Instead of relying on RTDB sockets which can drop over proxies, we explicitly poll the REST API
          const checkSession = setInterval(async () => {
             try {
                const res = await fetch(`https://pixelcat-ba8e8-default-rtdb.asia-southeast1.firebasedatabase.app/auth_sessions/${loginSessionId}.json`);
                if (res.ok) {
                   const remoteUser = await res.json();
                   if (remoteUser && remoteUser.id) {
                      setUser(remoteUser);
                      localStorage.setItem('pixelCatUser', JSON.stringify(remoteUser));
                      setDiscordAuthorized(true);
                      clearInterval(checkSession);
                      // Clean up session via REST
                      fetch(`https://pixelcat-ba8e8-default-rtdb.asia-southeast1.firebasedatabase.app/auth_sessions/${loginSessionId}.json`, { method: 'DELETE' });
                   }
                }
             } catch(e) {}
          }, 3000);
        } catch (e) {
          console.log('Not running in Discord iframe or embedded setup failed.');
        }
      };
      setupDiscordEmbedded();
    }
  }, [loginSessionId]);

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
