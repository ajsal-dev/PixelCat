import React, { useState } from 'react';

const CreateModal = ({ onClose, onCreate }) => {
  const [isPrivate, setIsPrivate] = useState(false);
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onCreate({ isPrivate, password });
  };

  return (
    <div className="modal-overlay">
      <div className="pixel-modal" style={{ textAlign: 'center' }}>
        <div className="pixel-modal-header">
          <h2 className="pixel-modal-title">Create Room</h2>
          <button className="close-button" onClick={onClose}>X</button>
        </div>
        
        {!isPrivate ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <button className="pixel-button" onClick={() => onCreate({ isPrivate: false })}>Public Room</button>
            <button className="pixel-button" onClick={() => setIsPrivate(true)}>Private Room</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <p style={{ marginBottom: '10px' }}>Set a Password:</p>
            <input 
              type="text" 
              className="pixel-input" 
              placeholder="Password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              autoFocus 
              required
            />
            <button type="submit" className="pixel-button">Create Private</button>
            <button type="button" className="pixel-button" style={{ marginLeft: '10px' }} onClick={() => setIsPrivate(false)}>Back</button>
          </form>
        )}
      </div>
    </div>
  );
};

export default CreateModal;
