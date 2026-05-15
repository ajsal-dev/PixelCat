import React, { useState } from 'react';

const JoinModal = ({ onClose, onJoin, requiresPassword, errorMsg }) => {
  const [roomId, setRoomId] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (requiresPassword) {
      if (password.trim()) onJoin(roomId.trim(), password.trim());
    } else {
      if (roomId.trim()) onJoin(roomId.trim());
    }
  };

  return (
    <div className="modal-overlay">
      <div className="pixel-modal" style={{ textAlign: 'center' }}>
        <div className="pixel-modal-header">
          <h2 className="pixel-modal-title">Join Room</h2>
          <button className="close-button" onClick={onClose}>X</button>
        </div>
        <form onSubmit={handleSubmit}>
          {!requiresPassword ? (
            <input 
              type="text" 
              className="pixel-input" 
              placeholder="Enter Room Code" 
              value={roomId} 
              onChange={(e) => setRoomId(e.target.value)} 
              autoFocus 
            />
          ) : (
            <>
              <p style={{ marginBottom: '10px' }}>This room is private.</p>
              <input 
                type="text" 
                className="pixel-input" 
                placeholder="Enter Password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                autoFocus 
              />
            </>
          )}
          {errorMsg && <p style={{ color: '#ff3333', marginBottom: '10px' }}>{errorMsg}</p>}
          <button type="submit" className="pixel-button">Join</button>
        </form>
      </div>
    </div>
  );
};

export default JoinModal;
