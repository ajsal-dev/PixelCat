import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useGame } from '../store/GameContext';
import { db, firestore } from '../firebase';
import { ref, get, remove } from 'firebase/database';
import { doc, getDoc, updateDoc } from 'firebase/firestore';

const Result = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { playClickSound, user, setUser } = useGame();
  
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isPrivate, setIsPrivate] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchResultsAndUpdate = async () => {
      if (!db || !firestore) return;
      
      try {
        const votesRef = ref(db, `rooms/${id}/votes`);
        const playersRef = ref(db, `rooms/${id}/players`);
        const settingsRef = ref(db, `rooms/${id}/settings`);
        
        const [votesSnap, playersSnap, settingsSnap] = await Promise.all([get(votesRef), get(playersRef), get(settingsRef)]);
        
        if (settingsSnap.exists() && isMounted) {
           setIsPrivate(settingsSnap.val().isPrivate || false);
        }

        let playersData = [];
        if (playersSnap.exists()) {
           playersData = Object.values(playersSnap.val());
        } else {
           if (isMounted) setLoading(false);
           return;
        }
        
        let finalResults = playersData.map(p => ({ id: p.id, name: p.name, stars: 0 }));
        
        if (votesSnap.exists()) {
          const votesByPlayer = votesSnap.val();
          finalResults = finalResults.map(p => {
             let totalStars = 0;
             if (votesByPlayer[p.id]) {
                totalStars = Object.values(votesByPlayer[p.id]).reduce((a, b) => a + b, 0);
             }
             return { ...p, stars: totalStars };
          });
        }
        
        finalResults.sort((a, b) => b.stars - a.stars);
        
        if (isMounted) {
           setResults(finalResults);
           setLoading(false);
        }

        // Update global user stars in Firestore
        const myResult = finalResults.find(r => r.id === user.id);
        if (myResult && myResult.stars > 0) {
          try {
            const userRef = doc(firestore, 'users', user.id);
            const userSnap = await getDoc(userRef);
            if (userSnap.exists()) {
               const currentStars = userSnap.data().stars || 0;
               const newTotalStars = currentStars + myResult.stars;
               await updateDoc(userRef, { stars: newTotalStars });
               
               if (isMounted) {
                 setUser(prev => {
                    const updatedUser = { ...prev, stars: newTotalStars };
                    localStorage.setItem('pixelCatUser', JSON.stringify(updatedUser));
                    return updatedUser;
                 });
               }
            }
          } catch (e) {
            console.error("Failed to update firestore stars", e);
          }
        }
        
      } catch (err) {
        console.error("Error fetching results", err);
        if (isMounted) setLoading(false);
      }
    };
    
    fetchResultsAndUpdate();

    return () => { isMounted = false; };
  }, [id, user.id, setUser]);

  const handleLeave = () => {
     playClickSound();
     if (results.length > 0 && results[0].id === user.id) {
        remove(ref(db, `rooms/${id}`));
     } else {
        remove(ref(db, `rooms/${id}/players/${user.id}`));
     }
     navigate('/');
  };

  const handlePlayAgain = () => {
     playClickSound();
     if (results.length > 0 && results[0].id === user.id) {
        remove(ref(db, `rooms/${id}`));
     } else {
        remove(ref(db, `rooms/${id}/players/${user.id}`));
     }
     navigate('/', { state: { autoPlay: true } });
  };

  return (
    <div className="bg-game non-selectable" style={{ height: '100vh', width: '100vw', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="room-container">
        <h1 className="room-title">Game Results</h1>
        
        <ul className="leaderboard-list" style={{ width: '100%', marginBottom: '30px' }}>
          {loading ? (
             <li className="leaderboard-item">Loading results...</li>
          ) : results.length === 0 ? (
             <li className="leaderboard-item">No results found or room expired.</li>
          ) : (
             results.map((r, i) => (
              <li key={i} className="leaderboard-item" style={{ color: i === 0 ? '#ffcc00' : '#fff' }}>
                <span>{i + 1}. {r.name} {i === 0 && '👑'}</span>
                <span>⭐ {r.stars}</span>
              </li>
             ))
          )}
        </ul>

        <div style={{ display: 'flex', gap: '20px', justifyContent: 'center' }}>
          <button className="pixel-button" onClick={handleLeave}>Back to Lobby</button>
          {!isPrivate && (
            <button className="pixel-button" onClick={handlePlayAgain} style={{ backgroundColor: '#33cc33' }}>
              Play Again
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Result;
