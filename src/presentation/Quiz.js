import React, { useState, useEffect, useRef, useCallback } from 'react';
import { quizData } from './QuizData';
import './Quiz.css';

const playRetroSound = (type) => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'correct') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.start(); osc.stop(ctx.currentTime + 0.3);
    } else if (type === 'wrong') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, ctx.currentTime); 
      osc.frequency.linearRampToValueAtTime(90, ctx.currentTime + 0.4); 
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      osc.start(); osc.stop(ctx.currentTime + 0.4);
    } else if (type === 'gameover') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(60, ctx.currentTime + 0.8);
      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8);
      osc.start(); osc.stop(ctx.currentTime + 0.8);
    } else if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(400, ctx.currentTime);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
      osc.start(); osc.stop(ctx.currentTime + 0.05);
    }
  } catch (e) {}
};

export default function Quiz() {
  const [gameState, setGameState] = useState('menu'); 
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswering, setIsAnswering] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15);
  const timerRef = useRef(null);
  const containerRef = useRef(null); 

  const [lives, setLives] = useState(3);
  const [joker50Used, setJoker50Used] = useState(false);
  const [jokerFreezeUsed, setJokerFreezeUsed] = useState(false);
  const [isFrozen, setIsFrozen] = useState(false);
  const [hiddenOptions, setHiddenOptions] = useState([]);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [playerName, setPlayerName] = useState('');
  const [leaderboard, setLeaderboard] = useState([]);
  const [scoreSaved, setScoreSaved] = useState(false);
  const [animationKey, setAnimationKey] = useState(0);

  useEffect(() => {
    const savedScores = JSON.parse(localStorage.getItem('sherlock_leaderboard')) || [];
    setLeaderboard(savedScores);
  }, []);

  const advanceQuestion = useCallback(() => {
    const nextQuestion = currentQuestion + 1;
    if (nextQuestion < quizData.length) {
      setCurrentQuestion(nextQuestion);
      setSelectedOption(null);
      setIsAnswering(false);
      setIsFrozen(false);
      setHiddenOptions([]);
      setAnimationKey(prev => prev + 1); 
    } else {
      setGameState('results');
    }
  }, [currentQuestion]);

  const handleTimeout = useCallback(() => {
    setIsAnswering(true);
    setSelectedOption('TIMEOUT'); 
    
    setLives((prevLives) => {
      const nextLives = prevLives - 1;
      if (nextLives <= 0) {
        playRetroSound('gameover');
        setTimeout(() => setGameState('gameover'), 1500);
      } else {
        playRetroSound('wrong');
        setTimeout(() => { advanceQuestion(); }, 1500);
      }
      return nextLives;
    });
  }, [advanceQuestion]);

  useEffect(() => {
    if (gameState === 'playing' && !isAnswering && !isFrozen) {
      setTimeLeft(15); 
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            handleTimeout(); 
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [currentQuestion, gameState, isAnswering, isFrozen, handleTimeout]);

  const startGame = () => {
    playRetroSound('click');
    setCurrentQuestion(0);
    setScore(0);
    setLives(3);
    setJoker50Used(false);
    setJokerFreezeUsed(false);
    setIsFrozen(false);
    setHiddenOptions([]);
    setSelectedOption(null);
    setIsAnswering(false);
    setScoreSaved(false);
    setPlayerName('');
    setAnimationKey(prev => prev + 1);
    setGameState('playing');
  };

  const handleOptionClick = (option) => {
    if (isAnswering) return;
    clearInterval(timerRef.current); 
    setSelectedOption(option);
    setIsAnswering(true);

    if (option === quizData[currentQuestion].answer) {
      playRetroSound('correct');
      setScore(score + 1);
      setTimeout(() => { advanceQuestion(); }, 1500);
    } else {
      setLives((prevLives) => {
        const nextLives = prevLives - 1;
        if (nextLives <= 0) {
          playRetroSound('gameover');
          setTimeout(() => setGameState('gameover'), 1500);
        } else {
          playRetroSound('wrong');
          setTimeout(() => { advanceQuestion(); }, 1500);
        }
        return nextLives;
      });
    }
  };

  const useJoker50 = () => {
    if (joker50Used || isAnswering) return;
    playRetroSound('click');
    setJoker50Used(true);
    const currentAns = quizData[currentQuestion].answer;
    const incorrects = quizData[currentQuestion].options.filter(opt => opt !== currentAns);
    const shuffledIncorrects = [...incorrects].sort(() => 0.5 - Math.random());
    setHiddenOptions([shuffledIncorrects[0], shuffledIncorrects[1]]);
  };

  const useJokerFreeze = () => {
    if (jokerFreezeUsed || isAnswering) return;
    playRetroSound('click');
    setJokerFreezeUsed(true);
    setIsFrozen(true);
    clearInterval(timerRef.current);
  };

  const toggleFullscreen = () => {
    playRetroSound('click');
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(err => {
        console.log(`Error enabling fullscreen: ${err.message}`);
      });
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const saveRecord = (e) => {
    e.preventDefault();
    if (!playerName.trim()) return;
    playRetroSound('click');

    const accuracy = Math.round((score / quizData.length) * 100);
    const newRecord = { name: playerName, points: accuracy };
    const updatedLeaderboard = [...leaderboard, newRecord]
      .sort((a, b) => b.points - a.points)
      .slice(0, 3);

    setLeaderboard(updatedLeaderboard);
    localStorage.setItem('sherlock_leaderboard', JSON.stringify(updatedLeaderboard));
    setScoreSaved(true);
  };

  const getRank = (finalScore) => {
    const pct = (finalScore / quizData.length) * 100;
    if (pct === 100) return { title: "Master Sherlock Holmes 🕵️‍♂️", color: "#00ff66" };
    if (pct >= 70) return { title: "Dr. John Watson 🧠", color: "#00f0ff" };
    if (pct >= 40) return { title: "Scotland Yard Inspector 👮‍♂️", color: "#f1c40f" };
    return { title: "Baker Street Irregular 🛹", color: "#ff003c" };
  };

  const progressPercent = (currentQuestion / quizData.length) * 100;
  const timePercent = (timeLeft / 15) * 100;
  const rank = getRank(score);

  return (
    <div className="quiz-container" ref={containerRef}>
      <button className="fullscreen-btn" onClick={toggleFullscreen} title="Toggle Cinema Mode">
        {isFullscreen ? '🔳 Window' : '🔲 Cinema'}
      </button>

      {gameState === 'menu' && (
        <div className="menu-section">
          <h2>🎯 Sherlock Trivia</h2>
          <hr style={{ borderColor: '#ff003c', margin: '20px 0' }} />
          <p>Welcome, Detective. 20 Crucial Evidences to Evaluate.</p>
          <p style={{ fontSize: '0.9rem', color: '#888' }}>3 Lives | Time Attack | Lifelines Active</p>
          <button className="action-btn" onClick={startGame}>Start Mission</button>
        </div>
      )}

      {gameState === 'playing' && (
        <div className="question-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <h2>🔍 Investigation</h2>
            <div className="lives-display">
              {Array.from({ length: 3 }).map((_, i) => (
                <span key={i} className={i < lives ? "heart active" : "heart"}>❤️</span>
              ))}
            </div>
          </div>
          
          <div className="progress-bar-container">
            <div className="progress-bar-fill" style={{ width: `${progressPercent}%` }}></div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ color: '#666', fontSize: '0.9rem' }}>Evidence {currentQuestion + 1} of {quizData.length}</span>
            <span style={{ color: isFrozen ? '#00ff66' : timeLeft <= 5 ? '#ff003c' : '#00f0ff', fontWeight: 'bold' }}>
              {isFrozen ? "❄️ FROZEN" : `⏳ ${timeLeft}s`}
            </span>
          </div>
          <div className="progress-bar-container" style={{ height: '4px', marginBottom: '20px' }}>
            <div className="progress-bar-fill" style={{ width: `${isFrozen ? 100 : timePercent}%`, background: isFrozen ? '#00ff66' : timeLeft <= 5 ? '#ff003c' : '#00f0ff' }}></div>
          </div>

          <div className="jokers-panel">
            <button className="joker-btn" onClick={useJoker50} disabled={joker50Used || isAnswering}>
              50/50 {joker50Used && "❌"}
            </button>
            <button className="joker-btn" onClick={useJokerFreeze} disabled={jokerFreezeUsed || isAnswering}>
              Freeze Time ❄️ {jokerFreezeUsed && "❌"}
            </button>
          </div>

          <p key={animationKey} className="question-text text-glitch">
            {quizData[currentQuestion].question}
          </p>
          
          <div className="options-grid">
            {quizData[currentQuestion].options.map((option, index) => {
              if (hiddenOptions.includes(option)) return <div key={index} style={{ display: 'none' }}></div>;

              let btnClass = "option-btn";
              if (isAnswering) {
                if (option === quizData[currentQuestion].answer) btnClass += " correct";
                else if (option === selectedOption) btnClass += " wrong";
              }
              return (
                <button key={index} className={btnClass} onClick={() => handleOptionClick(option)} disabled={isAnswering}>
                  {option}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {gameState === 'gameover' && (
        <div className="results-section">
          <h2 style={{ color: '#ff003c', textShadow: '0 0 10px #ff003c' }}>🚨 MISSION FAILED</h2>
          <hr style={{ borderColor: '#ff003c', margin: '20px 0' }} />
          <p style={{ fontSize: '1.3rem' }}>You ran out of lives under the pressure.</p>
          <button className="action-btn" onClick={startGame}>Retry Mission</button>
        </div>
      )}

      {gameState === 'results' && (
        <div className="results-section">
          <h2>🚨 Case Closed</h2>
          <hr style={{ borderColor: '#00f0ff', margin: '20px 0' }} />
          <h3>Final Score: <strong style={{ color: '#00ff66' }}>{score}/{quizData.length}</strong></h3>
          <p style={{ fontSize: '1.2rem', margin: '15px 0' }}>
            Rank: <strong style={{ color: rank.color }}>{rank.title}</strong>
          </p>

          {!scoreSaved ? (
            <form onSubmit={saveRecord} style={{ margin: '20px 0' }}>
              <input type="text" placeholder="Enter Initials" value={playerName} onChange={(e) => setPlayerName(e.target.value)} maxLength="10" className="leaderboard-input" required />
              <button type="submit" className="action-btn" style={{ padding: '10px 20px', marginLeft: '10px', fontSize: '1rem' }}>Save</button>
            </form>
          ) : (
            <p style={{ color: '#00ff66', margin: '20px 0' }}>Registered successfully!</p>
          )}

          <div className="leaderboard-box">
            <h4>🏆 TOP DETECTIVES</h4>
            {leaderboard.length === 0 ? <p style={{ color: '#666' }}>No records yet.</p> : (
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {leaderboard.map((user, idx) => (
                  <li key={idx} style={{ padding: '5px 0', fontSize: '1.1rem' }}>
                    #{idx + 1} {user.name} - {user.points}%
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button className="action-btn" onClick={startGame}>New Case</button>
        </div>
      )}
    </div>
  );
}