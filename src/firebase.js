// src/firebase.js
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  orderBy, 
  limit,
  where,
  updateDoc,
  doc,
  setDoc,
  serverTimestamp 
} from 'firebase/firestore';
import { getAnalytics } from 'firebase/analytics';

// Firebase 설정 - 환경 변수에서 가져오기
const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
  measurementId: process.env.REACT_APP_FIREBASE_MEASUREMENT_ID
};

// Firebase 초기화
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const analytics = getAnalytics(app);

// 익명 로그인 함수
export const signInUser = async () => {
  try {
    const userCredential = await signInAnonymously(auth);
    return userCredential.user;
  } catch (error) {
    console.error("Error signing in: ", error);
    return null;
  }
};

// 현재 사용자 가져오기
export const getCurrentUser = () => {
  return auth.currentUser;
};

// Auth 상태 변화 리스너
export const onAuthChange = (callback) => {
  return onAuthStateChanged(auth, callback);
};

// 게임 기록 저장
export const saveGameRecord = async (gameData) => {
  try {
    const user = getCurrentUser();
    if (!user) {
      await signInUser();
    }
    
    const recordData = {
      ...gameData,
      userId: user?.uid || 'anonymous',
      timestamp: serverTimestamp()
    };
    
    const docRef = await addDoc(collection(db, 'gameRecords'), recordData);
    console.log("Game record saved with ID: ", docRef.id);
    
    // 리더보드 업데이트
    await updateLeaderboard(recordData);
    
    return docRef.id;
  } catch (error) {
    console.error("Error saving game record: ", error);
    return null;
  }
};

// 리더보드 업데이트
const updateLeaderboard = async (gameData) => {
  try {
    const user = getCurrentUser();
    if (!user) return;
    
    const leaderboardRef = doc(db, 'leaderboard', user.uid);
    
    // 현재 리더보드 데이터 가져오기
    const leaderboardDoc = await getDocs(
      query(collection(db, 'leaderboard'), where('userId', '==', user.uid))
    );
    
    if (leaderboardDoc.empty) {
      // 새로운 리더보드 엔트리 생성
      await setDoc(leaderboardRef, {
        userId: user.uid,
        userName: user.displayName || '익명 사용자',
        highScore: gameData.score,
        totalGames: 1,
        lastPlayed: serverTimestamp()
      });
    } else {
      // 기존 리더보드 업데이트
      const currentData = leaderboardDoc.docs[0].data();
      const newHighScore = Math.max(currentData.highScore || 0, gameData.score);
      
      await updateDoc(leaderboardRef, {
        highScore: newHighScore,
        totalGames: (currentData.totalGames || 0) + 1,
        lastPlayed: serverTimestamp()
      });
    }
  } catch (error) {
    console.error("Error updating leaderboard: ", error);
  }
};

// 리더보드 가져오기 (상위 10명)
export const getLeaderboard = async () => {
  try {
    const q = query(
      collection(db, 'leaderboard'), 
      orderBy('highScore', 'desc'), 
      limit(10)
    );
    const querySnapshot = await getDocs(q);
    
    const leaderboard = [];
    querySnapshot.forEach((doc) => {
      leaderboard.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    return leaderboard;
  } catch (error) {
    console.error("Error getting leaderboard: ", error);
    return [];
  }
};

// 사용자별 게임 기록 가져오기
export const getUserGameRecords = async (userId = null) => {
  try {
    const uid = userId || getCurrentUser()?.uid;
    if (!uid) return [];
    
    const q = query(
      collection(db, 'gameRecords'),
      where('userId', '==', uid),
      orderBy('timestamp', 'desc'),
      limit(20)
    );
    
    const querySnapshot = await getDocs(q);
    const records = [];
    
    querySnapshot.forEach((doc) => {
      records.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    return records;
  } catch (error) {
    console.error("Error getting user records: ", error);
    return [];
  }
};

// 사용자 프로필 저장/업데이트
export const saveUserProfile = async (userData) => {
  try {
    const user = getCurrentUser();
    if (!user) return null;
    
    const userRef = doc(db, 'users', user.uid);
    await setDoc(userRef, {
      ...userData,
      userId: user.uid,
      updatedAt: serverTimestamp()
    }, { merge: true });
    
    console.log("User profile updated");
    return user.uid;
  } catch (error) {
    console.error("Error saving user profile: ", error);
    return null;
  }
};

// 통계 데이터 가져오기
export const getStatistics = async () => {
  try {
    const user = getCurrentUser();
    if (!user) return null;
    
    const records = await getUserGameRecords(user.uid);
    
    if (records.length === 0) {
      return {
        totalGames: 0,
        totalScore: 0,
        averageScore: 0,
        highScore: 0,
        totalQuestions: 0,
        correctAnswers: 0,
        accuracy: 0
      };
    }
    
    const stats = records.reduce((acc, record) => {
      acc.totalGames += 1;
      acc.totalScore += record.score || 0;
      acc.highScore = Math.max(acc.highScore, record.score || 0);
      acc.totalQuestions += record.totalQuestions || 0;
      acc.correctAnswers += record.correctAnswers || 0;
      return acc;
    }, {
      totalGames: 0,
      totalScore: 0,
      highScore: 0,
      totalQuestions: 0,
      correctAnswers: 0
    });
    
    stats.averageScore = stats.totalGames > 0 
      ? Math.round(stats.totalScore / stats.totalGames) 
      : 0;
    
    stats.accuracy = stats.totalQuestions > 0
      ? Math.round((stats.correctAnswers / stats.totalQuestions) * 100)
      : 0;
    
    return stats;
  } catch (error) {
    console.error("Error getting statistics: ", error);
    return null;
  }
};

export { auth, db, analytics };
