import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useGame } from '../store/GameContext';
import { db } from '../firebase';
import { ref, get, set, onValue } from 'firebase/database';

const Review = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { playClickSound, user, setGlobalError, getServerTime } = useGame();

  const [drawings, setDrawings] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(10);
  const [rating, setRating] = useState(0);

  const isDiscord = sessionStorage.getItem('isDiscordActivity') === 'true';
  const DB_REST_URL = 'https://pixelcat-ba8e8-default-rtdb.asia-southeast1.firebasedatabase.app';

  useEffect(() => {
    if (!db) return;

    let pollInterval;
    let unsubscribeDrawings, unsubscribePlayers;

    if (isDiscord) {
      pollInterval = setInterval(async () => {
        try {
          const res = await fetch(`${DB_REST_URL}/rooms/${id}.json`);
          const data = await res.json();
          if (data) {
            if (data.drawings) setDrawings(Object.values(data.drawings));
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
      const drawingsRef = ref(db, `rooms/${id}/drawings`);
      unsubscribeDrawings = onValue(drawingsRef, (snapshot) => {
        if (snapshot.exists()) {
          setDrawings(Object.values(snapshot.val()));
        }
      });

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
    }

    return () => {
       if (pollInterval) clearInterval(pollInterval);
       if (unsubscribeDrawings) unsubscribeDrawings();
       if (unsubscribePlayers) unsubscribePlayers();
    };
  }, [id, navigate, setGlobalError]);

  useEffect(() => {
    if (drawings.length === 0) return;

    const timer = setInterval(async () => {
      let start = null;
      if (isDiscord) {
         try {
           const res = await fetch(`${DB_REST_URL}/rooms/${id}/reviewStartTime.json`);
           start = await res.json();
           if (start === null) {
              start = getServerTime();
              await fetch(`${DB_REST_URL}/rooms/${id}/reviewStartTime.json`, { method: 'PUT', body: JSON.stringify(start) });
           }
         } catch (e) {}
      } else {
         const snapshot = await get(ref(db, `rooms/${id}/reviewStartTime`));
         if (!snapshot.exists()) {
           start = getServerTime();
           set(ref(db, `rooms/${id}/reviewStartTime`), start);
         } else {
           start = snapshot.val();
         }
      }

      if (start !== null) {
        const elapsed = Math.floor((getServerTime() - start) / 1000);

        let newIndex = Math.floor(elapsed / 10);
        let remaining = 10 - (elapsed % 10);

        if (elapsed < 0) {
          newIndex = 0;
          remaining = 10;
        }

        if (newIndex !== currentIndex && newIndex >= 0) {
          const currentDrawing = drawings[currentIndex];
          if (currentDrawing && rating > 0 && currentDrawing.authorId !== user.id) {
            if (isDiscord) {
              fetch(`${DB_REST_URL}/rooms/${id}/votes/${currentDrawing.authorId}/${user.id}.json`, { method: 'PUT', body: JSON.stringify(rating) });
            } else {
              set(ref(db, `rooms/${id}/votes/${currentDrawing.authorId}/${user.id}`), rating);
            }
          }
          setRating(0);

          if (newIndex >= drawings.length) {
            clearInterval(timer);
            navigate(`/result/${id}`);
          } else {
            setCurrentIndex(newIndex);
          }
        }
        setTimeLeft(remaining);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [currentIndex, drawings, id, navigate, rating, user.id, getServerTime, isDiscord]);

  const handleStarClick = (starValue) => {
    const currentDrawing = drawings[currentIndex];
    if (!currentDrawing || currentDrawing.authorId === user.id) return;

    playClickSound();
    setRating(starValue);
  };

  if (drawings.length === 0) {
    return (
      <div className="bg-game non-selectable" style={{ height: '100vh', width: '100vw', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <h2 className="room-title">Loading Drawings...</h2>
      </div>
    );
  }

  const currentDrawing = drawings[currentIndex];
  if (!currentDrawing) {
    return <div className="bg-game non-selectable" style={{ height: '100vh', width: '100vw' }}></div>;
  }

  const isOwnDrawing = currentDrawing.authorId === user.id;

  return (
    <div className="bg-game non-selectable" style={{ height: '100vh', width: '100vw', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="review-container canvas-container">
        <div className="timer">00:{timeLeft < 10 ? `0${timeLeft}` : timeLeft}</div>
        <h2 className="room-title" style={{ fontSize: '32px' }}>{currentDrawing.authorName}'s Drawing</h2>

        {currentDrawing.url ? (
          <img src={currentDrawing.url} alt="Drawing" className="review-image non-selectable-img" style={{ width: 800, height: 500, imageRendering: 'pixelated', objectFit: 'contain' }} />
        ) : (
          <div className="review-image" style={{ width: 800, height: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#ccc' }}>
            No Image
          </div>
        )}

        <div className="star-rating">
          {[1, 2, 3, 4, 5].map(star => (
            <button
              key={star}
              className={`star-btn ${rating >= star ? 'active' : ''}`}
              onClick={() => handleStarClick(star)}
              disabled={isOwnDrawing}
              style={{ opacity: isOwnDrawing ? 0.5 : 1, cursor: isOwnDrawing ? 'not-allowed' : 'pointer' }}
            >
              ★
            </button>
          ))}
        </div>

        {isOwnDrawing && <p style={{ color: '#ff3333', marginTop: '10px' }}>You cannot vote on your own drawing, but wait for others to review!</p>}
      </div>
    </div>
  );
};

export default Review;
