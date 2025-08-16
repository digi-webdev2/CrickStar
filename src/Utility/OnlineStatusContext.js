import React, { createContext, useContext, useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { AppState } from 'react-native';
import { io } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const OnlineStatusContext = createContext();

// Create socket connection
const socket = io('http://192.168.1.8:7700', {
  transports: ['websocket'],
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
});

export const OnlineStatusProvider = ({ children }) => {
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [appState, setAppState] = useState(AppState.currentState);
  const [isUserOnline, setIsUserOnline] = useState(false);
  
  const heartbeatInterval = useRef(null);
  const reconnectTimeout = useRef(null);

  // Load user data from storage
  const loadUserData = useCallback(async () => {
    try {
      const userData = await AsyncStorage.getItem('userData');
      if (userData) {
        const user = JSON.parse(userData);
        console.log("users data for online panel", user);
        setCurrentUser(user);
        return user;
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
    return null;
  }, []);

  const getUserData = async (userId) => {
    try {
      const response = await axios.get(`http://192.168.1.8:7700/api/getUserAllData/${userId}`);
      console.log("got the data for insertion", response.data);
      return response.data;
    } catch (error) {
      console.log("error getting data for insertion", error);
      throw error;
    }
  };

  // Combined function to get fresh data and set user online
  const setUserOnlineWithFreshData = useCallback(async (userId) => {
    try {
      console.log('Setting user online with fresh data');

      // Get fresh user data from API
      const userData = await getUserData(userId);

      // Send both ID and user data in the request
      await axios.post('http://192.168.1.8:7700/api/setUserOnline', {
        userId,
        userData,
        status: 'online'
      });

      console.log('User set to online with fresh data');
      return userData; // Return the fresh data for socket emit
    } catch (error) {
      console.error('Error setting user online:', error);
      throw error;
    }
  }, []);

  const setUserOffline = useCallback(async (userId) => {
    try {
      await axios.post('http://192.168.1.8:7700/api/setUserOffline', {
        userId,
        status: 'offline'
      });
      console.log('User set to offline');
    } catch (error) {
      console.error('Error setting user offline:', error);
    }
  }, []);

  const setUserAway = useCallback(async (userId) => {
    try {
      await axios.post('http://192.168.1.8:7700/api/setUserAway', {
        userId,
        status: 'away'
      });
      console.log('User set to away');
    } catch (error) {
      console.error('Error setting user away:', error);
    }
  }, []);

  // Heartbeat to keep connection alive and update last seen
  const startHeartbeat = useCallback((userId) => {
    if (heartbeatInterval.current) {
      clearInterval(heartbeatInterval.current);
    }

    heartbeatInterval.current = setInterval(() => {
      if (socket.connected && isUserOnline) {
        socket.emit('user-heartbeat', {
          userId,
          timestamp: new Date(),
          appState: appState
        });
      }
    }, 30000); // Every 30 seconds
  }, [isUserOnline, appState]);

  // Handle app state changes
  const handleAppStateChange = useCallback(async (nextAppState) => {
    console.log('App state changing from', appState, 'to', nextAppState);
    
    if (!currentUser) return;

    const userId = currentUser.ObjuserId || currentUser._id;

    if (appState.match(/inactive|background/) && nextAppState === 'active') {
      // App came to foreground
      console.log('App came to foreground - setting user online');
      setIsUserOnline(true);
      
      try {
        // Get fresh data and set user online in one call
        const freshUserData = await setUserOnlineWithFreshData(userId);
        startHeartbeat(userId);
        
        // Emit to socket with fresh data
        socket.emit('user-online', {
          userId,
          userData: freshUserData,
          timestamp: new Date()
        });
      } catch (error) {
        console.error('Error handling app foreground:', error);
      }
      
    } else if (appState === 'active' && nextAppState.match(/inactive|background/)) {
      // App went to background
      console.log('App went to background - setting user away');
      setIsUserOnline(false);
      await setUserAway(userId);
      
      if (heartbeatInterval.current) {
        clearInterval(heartbeatInterval.current);
      }
      
      // Emit to socket
      socket.emit('user-away', {
        userId,
        timestamp: new Date()
      });
      
      // Set offline after 5 minutes of being away
      reconnectTimeout.current = setTimeout(async () => {
        await setUserOffline(userId);
        socket.emit('user-offline', {
          userId,
          timestamp: new Date()
        });
      }, 5 * 60 * 1000); // 5 minutes
    }

    setAppState(nextAppState);
  }, [appState, currentUser, setUserOnlineWithFreshData, setUserOffline, setUserAway, startHeartbeat]);

  // Socket event handlers
  const setupSocketListeners = useCallback(() => {
    socket.on('connect', async () => {
      console.log('Connected to socket server');
      
      const user = await loadUserData();
      if (user && appState === 'active') {
        const userId = user.ObjuserId || user._id;
        setIsUserOnline(true);
        
        try {
          // Get fresh data and set user online in one call
          const freshUserData = await setUserOnlineWithFreshData(userId);
          startHeartbeat(userId);
          
          socket.emit('user-online', {
            userId,
            userData: freshUserData,
            timestamp: new Date()
          });
        } catch (error) {
          console.error('Error handling socket connect:', error);
        }
      }
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from socket server');
      setIsUserOnline(false);
      
      if (heartbeatInterval.current) {
        clearInterval(heartbeatInterval.current);
      }
    });

    // Listen for online users updates
    socket.on('online-users-update', (users) => {
      console.log('Online users updated:', users);
      setOnlineUsers(users);
    });

    // Listen for challenge requests
    socket.on('challenge-received', (challengeData) => {
      console.log('Challenge received:', challengeData);
      showChallengeNotification(challengeData);
    });

    // User came online
    socket.on('user-joined-online', (userData) => {
      console.log('User came online:', userData);
      setOnlineUsers(prev => {
        const exists = prev.find(user => user.userId === userData.userId);
        if (!exists) {
          return [...prev, userData];
        }
        return prev;
      });
    });

    // User went offline
    socket.on('user-left-online', (userId) => {
      console.log('User went offline:', userId);
      setOnlineUsers(prev => prev.filter(user => user.userId !== userId));
    });

  }, [appState, loadUserData, setUserOnlineWithFreshData, startHeartbeat]);

  // Show challenge notification
  const showChallengeNotification = (challengeData) => {
    console.log('Showing challenge notification:', challengeData);
  };

  // Send challenge to online user
  const sendChallenge = useCallback((targetUserId, challengeData) => {
    if (socket.connected && currentUser) {
      socket.emit('send-challenge', {
        targetUserId,
        challenger: currentUser,
        challengeData,
        timestamp: new Date()
      });
    }
  }, [currentUser]);

  // Fetch online users from API
  const fetchOnlineUsers = useCallback(async () => {
    try {
      const response = await axios.get('http://192.168.1.8:7700/api/getUserOnline');
      console.log("got data for online users", response.data.userData);
      setOnlineUsers(response.data.users);
    } catch (error) {
      console.error('Error fetching online users:', error);
    }
  }, []);

  useEffect(() => {
    // Load user data on mount
    loadUserData();
    
    // Set up app state listener
    const subscription = AppState.addEventListener('change', handleAppStateChange);
    
    // Set up socket listeners
    setupSocketListeners();
    
    // Initial fetch of online users
    fetchOnlineUsers();

    return () => {
      // Cleanup
      subscription?.remove();
      
      if (heartbeatInterval.current) {
        clearInterval(heartbeatInterval.current);
      }
      
      if (reconnectTimeout.current) {
        clearTimeout(reconnectTimeout.current);
      }
      
      // Remove socket listeners
      socket.off('connect');
      socket.off('disconnect');
      socket.off('online-users-update');
      socket.off('challenge-received');
      socket.off('user-joined-online');
      socket.off('user-left-online');
      
      // Set user offline when component unmounts
      if (currentUser) {
        const userId = currentUser.ObjuserId || currentUser._id;
        setUserOffline(userId);
        socket.emit('user-offline', { userId, timestamp: new Date() });
      }
    };
  }, []);

  const value = useMemo(
    () => ({
      onlineUsers,
      currentUser,
      isUserOnline,
      appState,
      sendChallenge,
      fetchOnlineUsers,
      socket
    }),
    [onlineUsers, currentUser, isUserOnline, appState, sendChallenge, fetchOnlineUsers, socket]
  );

  return (
    <OnlineStatusContext.Provider value={value}>
      {children}
    </OnlineStatusContext.Provider>
  );
};

// Custom hook
export const useOnlineStatus = () => {
  const context = useContext(OnlineStatusContext);
  if (context === undefined) {
    throw new Error('useOnlineStatus must be used within an OnlineStatusProvider');
  }
  return context;
};