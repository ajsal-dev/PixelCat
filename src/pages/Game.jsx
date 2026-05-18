import React, { useRef, useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useGame } from '../store/GameContext';
import SettingsModal from '../components/SettingsModal';
import { db } from '../firebase';
import { ref, set, onValue, get } from 'firebase/database';

const Game = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, playClickSound } = useGame();
  
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#000000');
  const [timeLeft, setTimeLeft] = useState(60);
  const [showPause, setShowPause] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  
  const [promptWord, setPromptWord] = useState('Loading Prompt...');
  const [customColor, setCustomColor] = useState('#800080'); // Purple by default

  const colors = ['#ff3333', '#33ff33', '#3333ff', '#ffcc00', '#66ccff', '#ff66ff'];
  
  const CELL_SIZE = 20;

  useEffect(() => {
    const promptRef = ref(db, `rooms/${id}/prompt`);
    const unsubscribe = onValue(promptRef, (snapshot) => {
       if (snapshot.exists()) {
          setPromptWord(snapshot.val());
       }
    });

    const timer = setInterval(() => {
      get(ref(db, `rooms/${id}/gameStartTime`)).then(snapshot => {
         if (snapshot.exists()) {
            const start = snapshot.val();
            const elapsed = Math.floor((Date.now() - start) / 1000);
            const remaining = 60 - elapsed;
            
            if (remaining <= 0) {
              clearInterval(timer);
              const dataUrl = canvasRef.current.toDataURL();
              if (db && user.id !== '1') {
                 set(ref(db, `rooms/${id}/drawings/${user.id}`), {
                   authorId: user.id,
                   authorName: user.name,
                   url: dataUrl
                 });
              }
              navigate(`/review/${id}`);
              setTimeLeft(0);
            } else {
              setTimeLeft(remaining);
            }
         } else {
            // fallback if gameStartTime missing
            setTimeLeft(prev => {
              if (prev <= 1) {
                clearInterval(timer);
                const dataUrl = canvasRef.current.toDataURL();
                if (db && user.id !== '1') {
                   set(ref(db, `rooms/${id}/drawings/${user.id}`), {
                     authorId: user.id,
                     authorName: user.name,
                     url: dataUrl
                   });
                }
                navigate(`/review/${id}`);
                return 0;
              }
              return prev - 1;
            });
         }
      });
    }, 1000);

    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, [navigate, id, user.id, user.name]);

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

  const fillPixel = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    
    let clientX = e.clientX;
    let clientY = e.clientY;
    
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else if (e.changedTouches && e.changedTouches.length > 0) {
      clientX = e.changedTouches[0].clientX;
      clientY = e.changedTouches[0].clientY;
    }
    
    // Calculate exact click position relative to canvas
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;
    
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

  const handleTouchStart = (e) => {
    e.preventDefault();
    setIsDrawing(true);
    fillPixel(e);
  };

  const handleTouchMove = (e) => {
    e.preventDefault();
    if (!isDrawing) return;
    fillPixel(e);
  };

  const handleTouchEnd = (e) => {
    e.preventDefault();
    setIsDrawing(false);
  };

  return (
    <div className="bg-game non-selectable" style={{ height: '100vh', width: '100vw', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      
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
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        />
        <div className="tools-panel">
          <button 
             className={`tool-icon-btn ${color !== '#ffffff' ? 'active' : ''}`}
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
          
          <div className="vibgyor-circle" style={{ position: 'relative', width: '36px', height: '36px', flexShrink: 0 }}>
            <input 
              type="color" 
              value={customColor} 
              onChange={(e) => {
                setCustomColor(e.target.value);
                setColor(e.target.value);
              }}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                opacity: 0,
                cursor: 'pointer'
              }}
              title="Choose Custom Color"
            />
          </div>

          <button
            className={`color-btn ${color === customColor ? 'active' : ''}`}
            style={{ 
              backgroundColor: customColor,
              flexShrink: 0
            }}
            onClick={() => setColor(customColor)}
            title="Last Chosen Color"
          />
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
