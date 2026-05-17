import React, { useRef, useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useGame } from '../store/GameContext';
import SettingsModal from '../components/SettingsModal';
import { db } from '../firebase';
import { ref, set } from 'firebase/database';

const Game = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, playClickSound, setGlobalError, getServerTime, stopMusic } = useGame();

  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#000000');
  const [timeLeft, setTimeLeft] = useState(60);
  const [showPause, setShowPause] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const [promptWord, setPromptWord] = useState('Loading Prompt...');
  const [customColor, setCustomColor] = useState('#800080');

  const colors = ['#ff3333', '#33ff33', '#3333ff', '#ffcc00', '#66ccff', '#ff66ff'];

  const CELL_SIZE = 20;

  const isDiscord = sessionStorage.getItem('isDiscordActivity') === 'true';
  const DB_REST_URL = 'https://pixelcat-ba8e8-default-rtdb.asia-southeast1.firebasedatabase.app';

  useEffect(() => {
    stopMusic();
    if (!db) return;

    let unsubscribePlayers, unsubscribePrompt;
    let pollInterval;

    if (isDiscord) {
      pollInterval = setInterval(async () => {
        try {
          const res = await fetch(`${DB_REST_URL}/rooms/${id}.json`);
          const data = await res.json();
          if (data) {
            if (data.prompt) setPromptWord(data.prompt);
            const playersData = data.players ? Object.values(data.players) : [];
            if (playersData.length < 2) {
              setGlobalError("Room cancelled because of no opponents");
              navigate('/');
            }
          } else {
            setGlobalError("Room was closed.");
            navigate('/');
          }
        } catch (e) {}
      }, 1500);
    } else {
      const playersRef = ref(db, `rooms/${id}/players`);
      unsubscribePlayers = onValue(playersRef, (snapshot) => {
         if (snapshot.exists()) {
            const playersData = Object.values(snapshot.val());
            if (playersData.length < 2) {
               setGlobalError("Room cancelled because of no opponents");
               navigate('/');
            }
         } else {
            setGlobalError("Room was closed.");
            navigate('/');
         }
      });

      const promptRef = ref(db, `rooms/${id}/prompt`);
      unsubscribePrompt = onValue(promptRef, (snapshot) => {
         if (snapshot.exists()) setPromptWord(snapshot.val());
      });
    }

    const timer = setInterval(async () => {
      let start = null;
      let timeLimit = 60;
      
      if (isDiscord) {
         try {
           const res = await fetch(`${DB_REST_URL}/rooms/${id}.json`);
           const data = await res.json();
           if (data) {
             start = data.gameStartTime;
             if (data.timeLimit) timeLimit = data.timeLimit;
           }
         } catch (e) {}
      } else {
         const [startSnap, limitSnap] = await Promise.all([
           get(ref(db, `rooms/${id}/gameStartTime`)),
           get(ref(db, `rooms/${id}/timeLimit`))
         ]);
         if (startSnap.exists()) start = startSnap.val();
         if (limitSnap.exists()) timeLimit = limitSnap.val();
      }

      if (start) {
        const elapsed = Math.floor((getServerTime() - start) / 1000);
        const remaining = timeLimit - elapsed;

        if (remaining <= 0) {
          clearInterval(timer);
          const dataUrl = canvasRef.current.toDataURL();
          if (user.id !== '1') {
            const drawData = { authorId: user.id, authorName: user.name, url: dataUrl };
            if (isDiscord) {
              fetch(`${DB_REST_URL}/rooms/${id}/drawings/${user.id}.json`, { method: 'PUT', body: JSON.stringify(drawData) });
            } else {
              set(ref(db, `rooms/${id}/drawings/${user.id}`), drawData);
            }
          }
          navigate(`/review/${id}`);
          setTimeLeft(0);
        } else if (remaining > timeLimit) {
          setTimeLeft(timeLimit);
        } else {
          setTimeLeft(remaining);
        }
      } else {
        // fallback if gameStartTime missing
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            const dataUrl = canvasRef.current.toDataURL();
            if (user.id !== '1') {
              const drawData = { authorId: user.id, authorName: user.name, url: dataUrl };
              if (isDiscord) {
                fetch(`${DB_REST_URL}/rooms/${id}/drawings/${user.id}.json`, { method: 'PUT', body: JSON.stringify(drawData) });
              } else {
                set(ref(db, `rooms/${id}/drawings/${user.id}`), drawData);
              }
            }
            navigate(`/review/${id}`);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => {
       clearInterval(timer);
       if (pollInterval) clearInterval(pollInterval);
       if (unsubscribePlayers) unsubscribePlayers();
       if (unsubscribePrompt) unsubscribePrompt();
    };
  }, [navigate, id, user.id, user.name, setGlobalError, getServerTime]);

  useEffect(() => {
    // Initialize canvas with grid
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // Draw background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw faint grid lines
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    for (let x = 0; x <= canvas.width; x += CELL_SIZE) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += CELL_SIZE) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }
  }, []);

  const getEventPosition = (e) => {
    if (e.touches && e.touches.length > 0) {
      return { clientX: e.touches[0].clientX, clientY: e.touches[0].clientY };
    }
    return { clientX: e.clientX, clientY: e.clientY };
  };

  const fillPixel = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const pos = getEventPosition(e);

    // Calculate exact click position relative to canvas
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (pos.clientX - rect.left) * scaleX;
    const y = (pos.clientY - rect.top) * scaleY;

    const gridX = Math.floor(x / CELL_SIZE) * CELL_SIZE;
    const gridY = Math.floor(y / CELL_SIZE) * CELL_SIZE;

    const ctx = canvas.getContext('2d');

    if (color === '#ffffff') {
      // Eraser: redraw white block and faint grid borders
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gridX, gridY, CELL_SIZE, CELL_SIZE);

      ctx.strokeStyle = '#e0e0e0';
      ctx.lineWidth = 1;
      ctx.strokeRect(gridX, gridY, CELL_SIZE, CELL_SIZE);
    } else {
      // Draw pixel color
      ctx.fillStyle = color;
      ctx.fillRect(gridX, gridY, CELL_SIZE, CELL_SIZE);
    }
  };

  const startDrawing = (e) => {
    setIsDrawing(true);
    fillPixel(e);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    fillPixel(e);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  return (
    <div className="bg-game non-selectable" style={{ height: '100vh', width: '100vw', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>

      <button
        className="pixel-button"
        style={{ position: 'absolute', top: 20, right: 20 }}
        onClick={() => { playClickSound(); setShowPause(true); }}
      >
        PAUSE
      </button>

      <div className="timer">00:{timeLeft < 10 ? `0${timeLeft}` : timeLeft}</div>
      <div className="prompt-text">Draw: {promptWord}</div>

      <div className="canvas-container">
        <canvas
          ref={canvasRef}
          width={800}
          height={500}
          className="drawing-canvas"
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={(e) => { e.preventDefault(); startDrawing(e); }}
          onTouchMove={(e) => { e.preventDefault(); draw(e); }}
          onTouchEnd={(e) => { e.preventDefault(); stopDrawing(); }}
          onTouchCancel={(e) => { e.preventDefault(); stopDrawing(); }}
        />
        <div className="tools-panel">
          <button
            className={`tool-icon-btn ${color === '#000000' ? 'active' : ''}`}
            onClick={() => setColor('#000000')}
            style={{ backgroundImage: 'url(/assets/pencil.png)', backgroundColor: '#ddd', border: '2px solid #000' }}
            title="Pencil"
          >✏️</button>

          <button
            className={`tool-icon-btn ${color === '#ffffff' ? 'active' : ''}`}
            onClick={() => setColor('#ffffff')}
            style={{ backgroundImage: 'url(/assets/eraser.png)', backgroundColor: '#ddd', border: '2px solid #000' }}
            title="Eraser"
          >🧼</button>

          {colors.map(c => (
            <button
              key={c}
              className={`color-btn ${color === c ? 'active' : ''}`}
              style={{ backgroundColor: c }}
              onClick={() => setColor(c)}
            />
          ))}

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px', marginTop: '10px' }}>
            <div className="vibgyor-circle" title="Custom Color">
              <input
                type="color"
                value={customColor}
                onChange={(e) => {
                  setCustomColor(e.target.value);
                  setColor(e.target.value);
                }}
                style={{ opacity: 0, position: 'absolute', width: '100%', height: '100%', cursor: 'pointer', left: 0, top: 0 }}
              />
            </div>
            <button
              className={`color-btn ${color === customColor ? 'active' : ''}`}
              style={{ backgroundColor: customColor, borderRadius: '4px', width: '20px', height: '20px' }}
              onClick={() => setColor(customColor)}
              title="Selected Custom Color"
            />
          </div>
        </div>
      </div>

      {showPause && (
        <div className="modal-overlay">
          <div className="pixel-modal" style={{ textAlign: 'center' }}>
            <h2 className="pixel-modal-title" style={{ marginBottom: 20 }}>PAUSED</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
              <button className="pixel-button" onClick={() => { playClickSound(); setShowPause(false); }}>Resume</button>
              <button className="pixel-button" onClick={() => { playClickSound(); setShowSettings(true); }}>Options</button>
              <button className="pixel-button" onClick={() => { playClickSound(); navigate('/'); }}>Exit Game</button>
            </div>
          </div>
        </div>
      )}

      {showSettings && <SettingsModal onClose={() => { playClickSound(); setShowSettings(false); }} />}
    </div>
  );
};

export default Game;
