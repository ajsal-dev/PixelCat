import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useGame } from '../store/GameContext';
import { db } from '../firebase';
import { ref, onValue, set, remove, onDisconnect, get } from 'firebase/database';

const Room = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, playClickSound, getServerTime } = useGame();
  
  const [players, setPlayers] = useState([]);
  const [timeLeft, setTimeLeft] = useState(60);
  const [roomSettings, setRoomSettings] = useState(null);

  const isDiscord = sessionStorage.getItem('isDiscordActivity') === 'true';
  const DB_REST_URL = 'https://pixelcat-ba8e8-default-rtdb.asia-southeast1.firebasedatabase.app';

  useEffect(() => {
    if (!db || !user.id || user.id === '1') return;

    const playerData = { id: user.id, name: user.name, avatar: user.avatar };
    
    if (isDiscord) {
      fetch(`${DB_REST_URL}/rooms/${id}/players/${user.id}.json`, {
        method: 'PUT',
        body: JSON.stringify(playerData)
      });
    } else {
      const roomRef = ref(db, `rooms/${id}/players/${user.id}`);
      set(roomRef, playerData);
      onDisconnect(roomRef).remove();
    }

    let pollInterval;
    let unsubscribePlayers, unsubscribeStatus, unsubscribeSettings;

    if (isDiscord) {
      pollInterval = setInterval(async () => {
        try {
          const res = await fetch(`${DB_REST_URL}/rooms/${id}.json`);
          const data = await res.json();
          if (data) {
            setPlayers(data.players ? Object.values(data.players) : []);
            if (data.status === 'started') navigate(`/game/${id}`);
            if (data.settings) setRoomSettings(data.settings);
          } else {
            setPlayers([]);
          }
        } catch (e) { console.error(e); }
      }, 1500);
    } else {
      unsubscribePlayers = onValue(ref(db, `rooms/${id}/players`), (snapshot) => {
        setPlayers(snapshot.exists() ? Object.values(snapshot.val()) : []);
      });
      unsubscribeStatus = onValue(ref(db, `rooms/${id}/status`), (snapshot) => {
        if (snapshot.exists() && snapshot.val() === 'started') navigate(`/game/${id}`);
      });
      unsubscribeSettings = onValue(ref(db, `rooms/${id}/settings`), (snapshot) => {
        if (snapshot.exists()) setRoomSettings(snapshot.val());
      });
    }

    return () => {
      if (pollInterval) clearInterval(pollInterval);
      if (unsubscribePlayers) unsubscribePlayers();
      if (unsubscribeStatus) unsubscribeStatus();
      if (unsubscribeSettings) unsubscribeSettings();
    };
  }, [id, user.id, navigate]);

  // Host sets start time if it doesn't exist
  useEffect(() => {
    const isHost = players.length > 0 && players[0].id === user.id;
    if (isHost) {
       if (isDiscord) {
          fetch(`${DB_REST_URL}/rooms/${id}/startTime.json`).then(r => r.json()).then(start => {
             if (start === null) {
                fetch(`${DB_REST_URL}/rooms/${id}/startTime.json`, { method: 'PUT', body: JSON.stringify(getServerTime()) });
             }
          });
       } else {
          const startTimeRef = ref(db, `rooms/${id}/startTime`);
          get(startTimeRef).then(snap => {
             if (!snap.exists()) set(startTimeRef, getServerTime());
          });
       }
    }
  }, [players, id, user.id, getServerTime, isDiscord]);

  const startGameAsHost = async () => {
     const prompts = [
       { text: 'A Pixel Cat', time: 60 }, { text: 'A Magic Wand', time: 60 },
       { text: 'Space Station', time: 120 }, { text: 'A Cute Dog', time: 60 },
       { text: 'Cyberpunk City', time: 120 }, { text: 'A Treasure Chest', time: 60 },
       { text: 'A Beach Side', time: 120 }, { text: 'A Sleeping Dragon', time: 120 },
       { text: 'A Flying Car', time: 60 }, { text: 'Pixel Heart', time: 60 }
     ];
     const selectedPrompt = prompts[Math.floor(Math.random() * prompts.length)];
     
     if (isDiscord) {
       await fetch(`${DB_REST_URL}/rooms/${id}.json`, {
         method: 'PATCH',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ prompt: selectedPrompt.text, timeLimit: selectedPrompt.time, status: 'started', gameStartTime: getServerTime() })
       });
     } else {
       set(ref(db, `rooms/${id}/prompt`), selectedPrompt.text);
       set(ref(db, `rooms/${id}/timeLimit`), selectedPrompt.time);
       set(ref(db, `rooms/${id}/status`), 'started');
       set(ref(db, `rooms/${id}/gameStartTime`), getServerTime());
     }
  };

  useEffect(() => {
    const isHost = players.length > 0 && players[0].id === user.id;

    if (players.length >= 10 && isHost) {
      startGameAsHost();
      return;
    }

    const timer = setInterval(async () => {
      let start = null;
      if (isDiscord) {
         try {
           start = await fetch(`${DB_REST_URL}/rooms/${id}/startTime.json`).then(r => r.json());
         } catch (e) {}
      } else {
         const snap = await get(ref(db, `rooms/${id}/startTime`));
         if (snap.exists()) start = snap.val();
      }

      if (start !== null) {
        const elapsed = Math.floor((getServerTime() - start) / 1000);
        const remaining = 60 - elapsed;
        
        if (remaining <= 0) {
           clearInterval(timer);
           if (isHost) {
             if (players.length <= 1) {
               if (isDiscord) fetch(`${DB_REST_URL}/rooms/${id}.json`, { method: 'DELETE' });
               else remove(ref(db, `rooms/${id}`));
               navigate('/');
             } else {
               startGameAsHost();
             }
           }
           setTimeLeft(0);
        } else if (remaining > 60) {
           setTimeLeft(60);
        } else {
           setTimeLeft(remaining);
        }
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [players, navigate, id, user.id, getServerTime, isDiscord]);

  return (
    <div className="bg-game non-selectable" style={{ height: '100vh', width: '100vw', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="room-container">
        <h1 className="room-title">Room: {id}</h1>
        {roomSettings && roomSettings.isPrivate && (
           <h2 className="room-title" style={{ fontSize: '20px', color: '#ffcc00' }}>
             Private Room (Password: {roomSettings.password})
           </h2>
        )}
        <div className="players-list">
          {players.map((p, i) => (
            <div key={i} className="player-card">
              <img src={p.avatar} alt="avatar" className="player-avatar non-selectable-img" />
              <span className="player-name">{p.name}</span>
            </div>
          ))}
        </div>
        
        <div className="waiting-text">
          Waiting for players... {timeLeft}s
        </div>
        
        <button 
          className="pixel-button" 
          style={{ marginTop: '20px' }} 
          onClick={() => { 
            playClickSound(); 
            remove(ref(db, `rooms/${id}/players/${user.id}`));
            navigate('/'); 
          }}
        >
          Leave Room
        </button>
      </div>
    </div>
  );
};

export default Room;
