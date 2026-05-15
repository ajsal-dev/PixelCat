import React from 'react';
import { useGame } from '../store/GameContext';

const SettingsModal = ({ onClose }) => {
  const { soundVolume, setSoundVolume, musicVolume, setMusicVolume, playClickSound } = useGame();

  const handleSoundChange = (e) => {
    setSoundVolume(parseFloat(e.target.value));
  };

  const handleMusicChange = (e) => {
    setMusicVolume(parseFloat(e.target.value));
  };

  return (
    <div className="modal-overlay">
      <div className="pixel-modal">
        <div className="pixel-modal-header">
          <h2 className="pixel-modal-title">Settings</h2>
          <button className="close-button" onClick={onClose}>X</button>
        </div>
        
        <div className="settings-group">
          <label>Music Volume</label>
          <input 
            type="range" 
            min="0" max="1" step="0.01" 
            value={musicVolume} 
            onChange={handleMusicChange} 
            onMouseUp={() => playClickSound()}
          />
        </div>

        <div className="settings-group">
          <label>SFX Volume</label>
          <input 
            type="range" 
            min="0" max="1" step="0.01" 
            value={soundVolume} 
            onChange={handleSoundChange}
            onMouseUp={() => playClickSound()}
          />
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
