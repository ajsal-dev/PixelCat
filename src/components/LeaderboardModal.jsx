import React, { useEffect, useState } from 'react';
import { firestore } from '../firebase';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';

const LeaderboardModal = ({ onClose }) => {
  const [players, setPlayers] = useState([]);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        if (!firestore) return;
        const q = query(collection(firestore, 'users'), orderBy('stars', 'desc'), limit(20));
        const querySnapshot = await getDocs(q);
        const fetchedPlayers = [];
        querySnapshot.forEach((doc) => {
          fetchedPlayers.push(doc.data());
        });
        setPlayers(fetchedPlayers);
      } catch (e) {
        console.error("Error fetching leaderboard: ", e);
      }
    };
    fetchLeaderboard();
  }, []);

  return (
    <div className="modal-overlay">
      <div className="pixel-modal">
        <div className="pixel-modal-header">
          <h2 className="pixel-modal-title">Global Top 20</h2>
          <button className="close-button" onClick={onClose}>X</button>
        </div>
        <ul className="leaderboard-list">
          {players.length === 0 ? <li className="leaderboard-item">Loading...</li> : 
            players.map((p, i) => (
            <li key={i} className="leaderboard-item">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span>{i + 1}.</span>
                <img src={p.avatar} alt="avatar" className="player-avatar non-selectable-img" style={{width: '30px', height: '30px'}} />
                <span>{p.name}</span>
              </div>
              <span style={{ color: '#ffcc00' }}>⭐ {p.stars}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default LeaderboardModal;
