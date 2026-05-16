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

  useEffect(() => {
    if (!db || !user.id || user.id === '1') return;

    const roomRef = ref(db, `rooms/${id}/players/${user.id}`);
    const gameStartRef = ref(db, `rooms/${id}/status`);
    const startTimeRef = ref(db, `rooms/${id}/startTime`);
    const settingsRef = ref(db, `rooms/${id}/settings`);
    
    // Add self to room
    set(roomRef, {
      id: user.id,
      name: user.name,
      avatar: user.avatar
    });
    
    onDisconnect(roomRef).remove();

    const playersRef = ref(db, `rooms/${id}/players`);
    const unsubscribePlayers = onValue(playersRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setPlayers(Object.values(data));
      } else {
        setPlayers([]);
      }
    });

    const unsubscribeStatus = onValue(gameStartRef, (snapshot) => {
      if (snapshot.exists() && snapshot.val() === 'started') {
        navigate(`/game/${id}`);
      }
    });

    const unsubscribeSettings = onValue(settingsRef, (snapshot) => {
      if (snapshot.exists()) {
        setRoomSettings(snapshot.val());
      }
    });

    return () => {
      // We purposefully DO NOT remove the player here, because navigating
      // to the Game or Result page unmounts this component. 
      // onDisconnect handles closing the tab.
      unsubscribePlayers();
      unsubscribeStatus();
      unsubscribeSettings();
    };
  }, [id, user.id, navigate]);

  // Host sets start time if it doesn't exist
  useEffect(() => {
    const isHost = players.length > 0 && players[0].id === user.id;
    if (isHost) {
       const startTimeRef = ref(db, `rooms/${id}/startTime`);
       get(startTimeRef).then(snap => {
          if (!snap.exists()) {
             set(startTimeRef, getServerTime());
          }
       });
    }
  }, [players, id, user.id, getServerTime]);

  const startGameAsHost = () => {
     const prompts = [
       { text: 'Cat', time: 60 },
       { text: 'Hut', time: 60 },
       { text: 'Space Station', time: 60 },
       { text: 'Cute Dog', time: 60 },
       { text: 'Cyberpunk City', time: 120 },
       { text: 'Treasure Chest', time: 60 },
       { text: 'Beach Side', time: 120 },
       { text: 'Sleeping Dragon', time: 120 },
       { text: 'Flying Car', time: 60 },
       { text: 'Pixel Heart', time: 60 },
       { text: 'Mobile', time: 60 },
       { text: 'Television', time: 60 },
       { text: 'Forest', time: 120 },
       { text: 'Island', time: 120 },
       { text: 'Apple', time: 60 },
       { text: 'waterfall', time: 120 },
       { text: 'chicken leg piece', time: 60 },
       { text: 'picnic site', time: 120 },
       { text: 'Drone', time: 120 },
       { text: 'Torch', time: 120 },
       { text: 'Bulb', time: 60 },
       { text: 'Burj khalifa', time: 60 }
     ];
     const selectedPrompt = prompts[Math.floor(Math.random() * prompts.length)];
     set(ref(db, `rooms/${id}/prompt`), selectedPrompt.text);
     set(ref(db, `rooms/${id}/timeLimit`), selectedPrompt.time);
     set(ref(db, `rooms/${id}/status`), 'started');
     set(ref(db, `rooms/${id}/gameStartTime`), getServerTime());
  };

  useEffect(() => {
    const isHost = players.length > 0 && players[0].id === user.id;

    if (players.length >= 10 && isHost) {
      startGameAsHost();
      return;
    }

    const timer = setInterval(() => {
      get(ref(db, `rooms/${id}/startTime`)).then(snapshot => {
         if (snapshot.exists()) {
            const start = snapshot.val();
            const elapsed = Math.floor((getServerTime() - start) / 1000);
            const remaining = 60 - elapsed;
            
            if (remaining <= 0) {
               clearInterval(timer);
               if (isHost) {
                 if (players.length <= 1) {
                   remove(ref(db, `rooms/${id}`));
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
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [players, navigate, id, user.id, getServerTime]);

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
