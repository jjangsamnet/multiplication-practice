// src/components/MultiplicationPractice.jsx
import React, { useState, useEffect, useRef } from 'react';
import * as Tone from 'tone';
import { 
  Trophy, 
  RefreshCw, 
  CheckCircle, 
  XCircle, 
  Volume2, 
  VolumeX,
  User,
  BarChart
} from 'lucide-react';
import { 
  saveGameRecord, 
  getLeaderboard, 
  signInUser,
  getCurrentUser,
  onAuthChange,
  getStatistics,
  saveUserProfile
} from '../firebase';
import '../styles/MultiplicationPractice.css';

const MultiplicationPractice = () => {
  // 게임 상태
  const [currentProblem, setCurrentProblem] = useState(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [score, setScore] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [difficulty, setDifficulty] = useState('easy');
  const [isPlaying, setIsPlaying] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [combo, setCombo] = useState(0);
  const [gameStartTime, setGameStartTime] = useState(null);
  
  // Firebase 상태
  const [user, setUser] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [userStats, setUserStats] = useState(null);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [userName, setUserName] = useState('');
  const [showNameInput, setShowNameInput] = useState(false);
  
  const synthRef = useRef(null);
  const inputRef = useRef(null);

  // Firebase 인증 초기화
  useEffect(() => {
    const initAuth = async () => {
      const currentUser = getCurrentUser();
      if (!currentUser) {
        const newUser = await signInUser();
        setUser(newUser);
      } else {
        setUser(currentUser);
      }
    };
    
    initAuth();
    
    const unsubscribe = onAuthChange((authUser) => {
      setUser(authUser);
      if (authUser) {
        loadUserData();
      }
    });
    
    return () => unsubscribe();
  }, []);

  // 사용자 데이터 로드
  const loadUserData = async () => {
    const stats = await getStatistics();
    setUserStats(stats);
    
    const board = await getLeaderboard();
    setLeaderboard(board);
  };

  // Tone.js 초기화
  useEffect(() => {
    synthRef.current = new Tone.PolySynth(Tone.Synth).toDestination();
    synthRef.current.volume.value = -10;
    
    return () => {
      if (synthRef.current) {
        synthRef.current.dispose();
      }
    };
  }, []);

  // 난이도별 범위 설정
  const getDifficultyRange = () => {
    switch (difficulty) {
      case 'easy':
        return { min: 1, max: 5 };
      case 'medium':
        return { min: 1, max: 9 };
      case 'hard':
        return { min: 10, max: 99 };
      default:
        return { min: 1, max: 5 };
    }
  };

  // 새 문제 생성
  const generateProblem = () => {
    const range = getDifficultyRange();
    const num1 = Math.floor(Math.random() * (range.max - range.min + 1)) + range.min;
    const num2 = Math.floor(Math.random() * (range.max - range.min + 1)) + range.min;
    
    setCurrentProblem({
      num1,
      num2,
      answer: num1 * num2
    });
    setUserAnswer('');
    setFeedback('');
    
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  // 사운드 재생
  const playSound = (type) => {
    if (!soundEnabled || !synthRef.current) return;
    
    try {
      if (type === 'correct') {
        synthRef.current.triggerAttackRelease(['C5', 'E5', 'G5'], '8n');
      } else if (type === 'incorrect') {
        synthRef.current.triggerAttackRelease(['C3', 'Eb3'], '8n');
      } else if (type === 'combo') {
        synthRef.current.triggerAttackRelease(['C5', 'E5', 'G5', 'C6'], '8n');
      }
    } catch (error) {
      console.error('Sound playback error:', error);
    }
  };

  // 답안 확인
  const checkAnswer = async () => {
    if (!currentProblem || userAnswer === '') return;
    
    const answer = parseInt(userAnswer, 10);
    const isCorrect = answer === currentProblem.answer;
    
    setTotalQuestions(prev => prev + 1);
    
    if (isCorrect) {
      setCorrectAnswers(prev => prev + 1);
      setCombo(prev => prev + 1);
      const points = difficulty === 'easy' ? 10 : difficulty === 'medium' ? 20 : 30;
      const comboBonus = Math.min(combo * 5, 50);
      setScore(prev => prev + points + comboBonus);
      
      setFeedback(`정답! +${points + comboBonus}점`);
      
      if (combo >= 4) {
        playSound('combo');
      } else {
        playSound('correct');
      }
    } else {
      setCombo(0);
      setFeedback(`틀렸습니다! 정답: ${currentProblem.answer}`);
      playSound('incorrect');
    }
    
    setTimeout(() => {
      generateProblem();
    }, 1500);
  };

  // 게임 시작
  const startGame = () => {
    setIsPlaying(true);
    setScore(0);
    setTotalQuestions(0);
    setCorrectAnswers(0);
    setCombo(0);
    setGameStartTime(Date.now());
    generateProblem();
  };

  // 게임 종료 및 기록 저장
  const endGame = async () => {
    setIsPlaying(false);
    
    const gameTime = gameStartTime ? Math.floor((Date.now() - gameStartTime) / 1000) : 0;
    const accuracy = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
    
    // Firebase에 기록 저장
    if (user && totalQuestions > 0) {
      await saveGameRecord({
        score,
        level: difficulty,
        totalQuestions,
        correctAnswers,
        timeSpent: gameTime,
        combo: combo,
        accuracy
      });
      
      // 리더보드와 통계 갱신
      await loadUserData();
    }
    
    setCurrentProblem(null);
  };

  // 사용자 이름 저장
  const saveUserName = async () => {
    if (userName.trim() && user) {
      await saveUserProfile({
        displayName: userName.trim()
      });
      setShowNameInput(false);
    }
  };

  // Enter 키 처리
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && userAnswer) {
      checkAnswer();
    }
  };

  // 정확도 계산
  const accuracy = totalQuestions > 0 
    ? Math.round((correctAnswers / totalQuestions) * 100) 
    : 0;

  return (
    <div className="multiplication-practice">
      <div className="header">
        <h1>🎯 곱셈 연습 게임</h1>
        <div className="header-controls">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="sound-toggle"
            title={soundEnabled ? "소리 끄기" : "소리 켜기"}
          >
            {soundEnabled ? <Volume2 size={24} /> : <VolumeX size={24} />}
          </button>
          
          <button
            onClick={() => setShowStats(!showStats)}
            className="stats-button"
            title="내 통계"
          >
            <BarChart size={24} />
          </button>
          
          <button
            onClick={() => setShowLeaderboard(!showLeaderboard)}
            className="leaderboard-button"
            title="리더보드"
          >
            <Trophy size={24} />
          </button>
          
          <button
            onClick={() => setShowNameInput(!showNameInput)}
            className="user-button"
            title="사용자 설정"
          >
            <User size={24} />
          </button>
        </div>
      </div>

      {/* 사용자 이름 입력 */}
      {showNameInput && (
        <div className="name-input-section">
          <input
            type="text"
            placeholder="이름을 입력하세요"
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && saveUserName()}
            className="name-input"
          />
          <button onClick={saveUserName} className="save-name-btn">
            저장
          </button>
        </div>
      )}

      {/* 통계 표시 */}
      {showStats && userStats && (
        <div className="stats-panel">
          <h3>📊 내 통계</h3>
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-label">총 게임:</span>
              <span className="stat-value">{userStats.totalGames}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">평균 점수:</span>
              <span className="stat-value">{userStats.averageScore}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">최고 점수:</span>
              <span className="stat-value">{userStats.highScore}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">정확도:</span>
              <span className="stat-value">{userStats.accuracy}%</span>
            </div>
          </div>
        </div>
      )}

      {/* 리더보드 */}
      {showLeaderboard && (
        <div className="leaderboard-panel">
          <h3>🏆 리더보드</h3>
          <div className="leaderboard-list">
            {leaderboard.map((entry, index) => (
              <div key={entry.id} className="leaderboard-item">
                <span className="rank">#{index + 1}</span>
                <span className="player-name">{entry.userName || '익명'}</span>
                <span className="player-score">{entry.highScore}점</span>
              </div>
            ))}
            {leaderboard.length === 0 && (
              <p className="no-data">아직 기록이 없습니다!</p>
            )}
          </div>
        </div>
      )}

      {!isPlaying ? (
        <div className="menu">
          <div className="difficulty-selector">
            <h2>난이도 선택</h2>
            <div className="difficulty-buttons">
              <button
                onClick={() => setDifficulty('easy')}
                className={`difficulty-btn ${difficulty === 'easy' ? 'active' : ''}`}
              >
                쉬움 (1-5)
              </button>
              <button
                onClick={() => setDifficulty('medium')}
                className={`difficulty-btn ${difficulty === 'medium' ? 'active' : ''}`}
              >
                보통 (1-9)
              </button>
              <button
                onClick={() => setDifficulty('hard')}
                className={`difficulty-btn ${difficulty === 'hard' ? 'active' : ''}`}
              >
                어려움 (10-99)
              </button>
            </div>
          </div>
          
          <button onClick={startGame} className="start-button">
            게임 시작 🚀
          </button>
          
          {totalQuestions > 0 && (
            <div className="last-game-stats">
              <h3>마지막 게임 결과</h3>
              <p>점수: {score}점</p>
              <p>정답률: {accuracy}%</p>
              <p>문제 수: {totalQuestions}개</p>
            </div>
          )}
        </div>
      ) : (
        <div className="game-area">
          <div className="score-board">
            <div className="score-item">
              <Trophy className="icon" />
              <span>{score}점</span>
            </div>
            <div className="score-item">
              <span>정답률: {accuracy}%</span>
            </div>
            <div className="score-item">
              <span>콤보: x{combo}</span>
            </div>
          </div>
          
          {currentProblem && (
            <div className="problem-card">
              <h2 className="problem">
                {currentProblem.num1} × {currentProblem.num2} = ?
              </h2>
              
              <input
                ref={inputRef}
                type="number"
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="답을 입력하세요"
                className="answer-input"
                autoFocus
              />
              
              <button 
                onClick={checkAnswer} 
                className="submit-button"
                disabled={!userAnswer}
              >
                확인
              </button>
              
              {feedback && (
                <div className={`feedback ${feedback.includes('정답') ? 'correct' : 'incorrect'}`}>
                  {feedback.includes('정답') ? 
                    <CheckCircle className="feedback-icon" /> : 
                    <XCircle className="feedback-icon" />
                  }
                  <span>{feedback}</span>
                </div>
              )}
            </div>
          )}
          
          <button onClick={endGame} className="end-button">
            <RefreshCw size={20} />
            게임 종료
          </button>
        </div>
      )}
    </div>
  );
};

export default MultiplicationPractice;
