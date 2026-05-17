import React from 'react';

const InfoModal = ({ onClose }) => {
  return (
    <div className="modal-overlay">
      <div className="pixel-modal" style={{ maxWidth: '400px', textAlign: 'center' }}>
        <div className="pixel-modal-header">
          <h2 className="pixel-modal-title">About Pixel Cat</h2>
          <button className="close-button" onClick={onClose}>X</button>
        </div>
        <div style={{ padding: '20px', color: 'white', lineHeight: '1.6' }}>
          <p><strong>Pixel Cat</strong> is a fun, real-time drawing and guessing game designed for everyone!</p>
          <p style={{ marginTop: '10px' }}>Compete with friends, draw prompts before time runs out, and vote on the best artwork.</p>
          
          <div style={{ marginTop: '20px', borderTop: '2px solid #333', paddingTop: '15px' }}>
            <h3 style={{ color: '#ffcc00', marginBottom: '10px' }}>Developer</h3>
            <p>Created by the Thattukada Community.</p>
            <a 
              href="https://pixelcatgame.vercel.app" 
              target="_blank" 
              rel="noopener noreferrer"
              style={{ color: '#66ccff', textDecoration: 'underline', display: 'block', marginTop: '10px' }}
            >
              Official Website
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InfoModal;
