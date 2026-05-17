import React from 'react';
import { useGame } from '../store/GameContext';

const InfoModal = ({ onClose }) => {
  const { discordSdk, playClickSound } = useGame();

  const handleLinkClick = (e, url) => {
    e.preventDefault();
    playClickSound();
    if (discordSdk && discordSdk.channelId) {
      discordSdk.commands.openExternalLink({ url });
    } else {
      window.open(url, '_blank');
    }
  };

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
            <p>
              Created by{' '}
              <a 
                href="https://discord.gg/thenga" 
                onClick={(e) => handleLinkClick(e, 'https://discord.gg/thenga')}
                style={{ color: '#66ccff', textDecoration: 'underline', cursor: 'pointer' }}
              >
                Thenga Kola
              </a>.
            </p>
            <a 
              href="https://thengakola.fun" 
              onClick={(e) => handleLinkClick(e, 'https://thengakola.fun')}
              style={{ color: '#66ccff', textDecoration: 'underline', display: 'block', marginTop: '10px', cursor: 'pointer' }}
            >
              Thenga Kola Official Website
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InfoModal;
