import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAppStore } from './store/useAppStore';
import { auth, db } from './lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { socket } from './lib/socket';

import Splash from './screens/Splash';
import Auth from './screens/Auth';
import MainLayout from './screens/MainLayout';
import ChatWindow from './components/ChatWindow';
import Calls from './screens/Calls';
import Contacts from './screens/Contacts';
import Profile from './screens/Profile';
import Sidebar from './components/Sidebar';

export default function App() {
  const { user, setUser, setActiveCall, setOnlineUsers } = useAppStore();
  const [showSplash, setShowSplash] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Fetch custom user profile info
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          let userData = { uid: firebaseUser.uid };
          if (userDoc.exists()) {
            userData = { ...userData, ...userDoc.data() };
          }
          setUser(userData);
          
          // Connect to socket when authenticated
          if (!socket.connected) {
            socket.connect();
          }
          socket.emit('user:online', userData);
        } catch (e) {
          console.error("Error fetching user data", e);
        }
      } else {
        setUser(null);
        socket.disconnect();
      }
      setAuthChecked(true);
    });

    return () => unsubscribe();
  }, [setUser]);

  useEffect(() => {
    // Listen for incoming calls globally
    socket.on('call:incoming', (data) => {
      setActiveCall({
        type: data.type,
        user: data.from,
        status: 'incoming'
      });
    });

    socket.on('call:ended', () => {
      setActiveCall(null);
    });

    socket.on('user:online', (onlineUsers) => {
      setOnlineUsers(onlineUsers);
    });

    socket.on('system:logout', async () => {
      console.log('System requested logout for all users...');
      await auth.signOut();
      setUser(null);
      socket.disconnect();
      window.location.href = '/auth';
    });

    return () => {
      socket.off('call:incoming');
      socket.off('call:ended');
      socket.off('user:online');
      socket.off('system:logout');
    };
  }, [setActiveCall, setOnlineUsers]);

  useEffect(() => {
    // Hide splash screen after minimum duration or auth checked
    const splashTimer = setTimeout(() => {
      if (authChecked) setShowSplash(false);
    }, 2500);

    if (authChecked && !showSplash) {
      setShowSplash(false);
    }
    
    return () => clearTimeout(splashTimer);
  }, [authChecked, showSplash]);

  if (showSplash || !authChecked) {
    return <Splash />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/auth" element={!user ? <Auth /> : <Navigate to="/" replace />} />
        <Route path="/" element={user ? <MainLayout /> : <Navigate to="/auth" replace />}>
          <Route index element={<Sidebar />} />
          <Route path="calls" element={<Calls />} />
          <Route path="contacts" element={<Contacts />} />
          <Route path="profile" element={<Profile />} />
          <Route path="chat/:chatId" element={<ChatWindow />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
