import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js';
import { getAnalytics } from 'https://www.gstatic.com/firebasejs/12.16.0/firebase-analytics.js';
import { getDatabase } from 'https://www.gstatic.com/firebasejs/12.16.0/firebase-database.js';

const firebaseConfig = {
  apiKey: 'AIzaSyD4zkWd97gJbzuCLWySf24PiBdaUsonemU',
  authDomain: 'yd-todo-backend.firebaseapp.com',
  projectId: 'yd-todo-backend',
  storageBucket: 'yd-todo-backend.firebasestorage.app',
  messagingSenderId: '492219984016',
  appId: '1:492219984016:web:264358aa29a9a922b9d015',
  measurementId: 'G-ZKVVKMWG8B',
  databaseURL: 'https://yd-todo-backend-default-rtdb.firebaseio.com/',
};

export const app = initializeApp(firebaseConfig);

let analytics = null;
try {
  analytics = getAnalytics(app);
} catch {
  // file:// 등 Analytics 미지원 환경
}

export { analytics };
export const rtdb = getDatabase(app);
