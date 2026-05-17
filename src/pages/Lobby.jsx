import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useGame } from '../store/GameContext';
import LeaderboardModal from '../components/LeaderboardModal';
import SettingsModal from '../components/SettingsModal';
import JoinModal from '../components/JoinModal';
import CreateModal from '../components/CreateModal';
import InfoModal from '../components/InfoModal';
import { db } from '../firebase';
import { ref, get, set } from 'firebase/database';

const Lobby = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, playClickSound, startMusic, discordAuthorized, loginWithDiscordWeb, logout } = useGame();
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [joinPasswordRequired, setJoinPasswordRequired] = useState(false);
  const [joinErrorMsg, setJoinErrorMsg] = useState('');
  const [pendingJoinRoomId, setPendingJoinRoomId] = useState('');

  useEffect(() => {
    // Try to start music immediately if they've returned from a game
    startMusic();
    
    // Also attach the interaction listener for the first time they land on the page
    const handleInteraction = () => startMusic();
    document.addEventListener('click', handleInteraction, { once: true });
    return () => document.removeEventListener('click', handleInteraction);
  }, [startMusic]);

  useEffect(() => {
    if (location.state?.autoPlay && discordAuthorized) {
       // Clear the state so it doesn't run again on reload
       navigate('/', { replace: true, state: {} });
       handlePlay();
    }
  }, [location.state, discordAuthorized, navigate]);

  const isDiscord = discordAuthorized || sessionStorage.getItem('isDiscordActivity') === 'true';
  const DB_REST_URL = 'https://pixelcat-ba8e8-default-rtdb.asia-southeast1.firebasedatabase.app';

  const fetchRoomsREST = async () => {
    const res = await fetch(`${DB_REST_URL}/rooms.json`);
    return await res.json();
  };

  const fetchRoomREST = async (roomId) => {
    const res = await fetch(`${DB_REST_URL}/rooms/${roomId}.json`);
    return await res.json();
  };

  const createRoomREST = async (roomId, roomData) => {
    await fetch(`${DB_REST_URL}/rooms/${roomId}/settings.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(roomData)
    });
  };

  const handlePlay = async () => {
    playClickSound();

    try {
      // Check for an available room
      let rooms = null;
      if (isDiscord) {
        rooms = await fetchRoomsREST();
      } else {
        const snapshot = await get(ref(db, 'rooms'));
        if (snapshot.exists()) rooms = snapshot.val();
      }

      if (rooms) {
        for (const [roomId, roomData] of Object.entries(rooms)) {
          if (roomData.status !== 'started' && (!roomData.settings || !roomData.settings.isPrivate)) {
            const playersCount = roomData.players ? Object.keys(roomData.players).length : 0;
            if (playersCount > 0 && playersCount < 10) {
              navigate(`/room/${roomId}`);
              return;
            }
          }
        }
      }

      // No available room, create a public one
      const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
      if (isDiscord) {
        await createRoomREST(roomId, { isPrivate: false });
      } else {
        await set(ref(db, `rooms/${roomId}/settings`), { isPrivate: false });
      }
      navigate(`/room/${roomId}`);
    } catch (error) {
      console.error("Firebase Play Error:", error);
      alert("Network Error: Could not connect to the game servers. If you are in Discord, ensure URL Mapping is configured in the Developer Portal.");
    }
  };

  const handleJoinOpen = () => {
    playClickSound();
    setJoinPasswordRequired(false);
    setJoinErrorMsg('');
    setPendingJoinRoomId('');
    setShowJoinModal(true);
  };

  const handleJoinSubmit = async (roomId, password = '') => {
    playClickSound();

    const targetRoom = pendingJoinRoomId || roomId;
    
    let roomData = null;
    if (isDiscord) {
      roomData = await fetchRoomREST(targetRoom);
    } else {
      const roomRef = ref(db, `rooms/${targetRoom}`);
      const snapshot = await get(roomRef);
      if (snapshot.exists()) roomData = snapshot.val();
    }

    if (!roomData) {
      setJoinErrorMsg("Room not found! Please check the code.");
      return;
    }

    const isPrivate = roomData.settings && roomData.settings.isPrivate;

    if (isPrivate && !joinPasswordRequired) {
      setPendingJoinRoomId(targetRoom);
      setJoinPasswordRequired(true);
      setJoinErrorMsg('');
      return;
    }

    if (isPrivate && joinPasswordRequired) {
      if (roomData.settings.password !== password) {
        setJoinErrorMsg("Incorrect Password!");
        return;
      }
    }

    setShowJoinModal(false);
    navigate(`/room/${targetRoom}`);
  };

  const handleCreateOpen = () => {
    playClickSound();
    setShowCreateModal(true);
  };

  const handleCreateSubmit = async ({ isPrivate, password }) => {
    playClickSound();
    const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();

    const roomData = { isPrivate };
    if (isPrivate) {
      roomData.password = password;
    }

    if (isDiscord) {
      await createRoomREST(roomId, roomData);
    } else {
      await set(ref(db, `rooms/${roomId}/settings`), roomData);
    }
    
    setShowCreateModal(false);
    navigate(`/room/${roomId}`);
  };

  return (
    <div className="lobby-content bg-lobby">
      <div className="top-bar">
        <div className="user-info non-selectable">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src={user.avatar} alt="avatar" className="player-avatar non-selectable-img" style={{ width: '40px', height: '40px' }} />
            <span className="user-name">{user.name}</span>
          </div>
          <span className="user-stars">⭐ {user.stars} Stars</span>
          {discordAuthorized && (
            <button className="pixel-button" style={{ fontSize: '12px', padding: '5px', marginTop: '5px' }} onClick={() => { playClickSound(); logout(); }}>
              Logout
            </button>
          )}
        </div>
        <div className="icon-buttons">
          <button className="icon-button" onClick={() => { playClickSound(); setShowLeaderboard(true); }}>
            <img src="/assets/leaderboardbutton.png" alt="Leaderboard" className="non-selectable-img" />
          </button>
          <button className="icon-button" onClick={() => { playClickSound(); setShowInfo(true); }}>
            <img src="/assets/infobutton.png" alt="Info" className="non-selectable-img" />
          </button>
          <button className="icon-button" onClick={() => { playClickSound(); setShowSettings(true); }}>
            <img src="/assets/Settingsbutton.png" alt="Settings" className="non-selectable-img" />
          </button>
        </div>
      </div>

      <img src="/assets/logobgremoved.png" alt="Pixel Cat Logo" className="logo-img non-selectable-img" />

      <div className="lobby-buttons">
        {!discordAuthorized ? (
          <button className="pixel-button" onClick={() => { playClickSound(); loginWithDiscordWeb(); }}>
            Login with Discord
          </button>
        ) : (
          <>
            <button className="pixel-button" onClick={handlePlay}>Play</button>
            <button className="pixel-button" onClick={handleJoinOpen}>Join</button>
            <button className="pixel-button" onClick={handleCreateOpen}>Create</button>
          </>
        )}
      </div>

      {showLeaderboard && <LeaderboardModal onClose={() => { playClickSound(); setShowLeaderboard(false); }} />}
      {showSettings && <SettingsModal onClose={() => { playClickSound(); setShowSettings(false); }} />}
      {showInfo && <InfoModal onClose={() => { playClickSound(); setShowInfo(false); }} />}
      {showJoinModal && (
        <JoinModal
          onClose={() => { playClickSound(); setShowJoinModal(false); }}
          onJoin={handleJoinSubmit}
          requiresPassword={joinPasswordRequired}
          errorMsg={joinErrorMsg}
        />
      )}
      {showCreateModal && (
        <CreateModal
          onClose={() => { playClickSound(); setShowCreateModal(false); }}
          onCreate={handleCreateSubmit}
        />
      )}
    </div>
  );
};

export default Lobby;
