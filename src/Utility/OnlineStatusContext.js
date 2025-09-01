import React, { createContext, useContext, useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { AppState } from 'react-native';
import { io } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const OnlineStatusContext = createContext();

// Create socket connection
let socket = null;

const createSocket = () => {
  if (socket) {
    socket.disconnect();
  }
  
  socket = io('http://192.168.1.21:7700', {
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 20000,
    forceNew: true,
  });
  
  return socket;
};

export const OnlineStatusProvider = ({ children }) => {
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [appState, setAppState] = useState(AppState.currentState);
  const [isUserOnline, setIsUserOnline] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  
  const heartbeatInterval = useRef(null);
  const isInitialized = useRef(false);

  // Initialize socket connection
  const initializeSocket = useCallback(() => {
    if (!socket || socket.disconnected) {
      socket = createSocket();
    }
    return socket;
  }, []);

  // Load user data from storage AND fetch fresh data
  const loadUserData = useCallback(async () => {
    try {
      const userData = await AsyncStorage.getItem('userData');
      if (userData) {
        const user = JSON.parse(userData);
        console.log("User data loaded from storage:", user._id);
        
        // Set the stored user first
        setCurrentUser(user);
        
        // Then fetch fresh data and update
        try {
          const freshData = await getUserData(user._id);
          console.log("Fresh user data fetched and setting as current user");
          setCurrentUser(freshData);
          return freshData;
        } catch (error) {
          console.log("Could not fetch fresh data, using stored data");
          return user;
        }
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
    return null;
  }, []);

  const getUserData = async (userId) => {
    try {
      const response = await axios.get(`http://192.168.1.21:7700/api/getUserAllData/${userId}`);
      console.log("Fresh user data fetched:", response.data);
      return response.data;
    } catch (error) {
      console.log("Error fetching fresh user data:", error);
      throw error;
    }
  };

  // Set user online in database
  const setUserOnlineInDB = useCallback(async (userId, userData) => {
    try {
      await axios.post('http://192.168.1.21:7700/api/setUserOnline', {
        userId,
        userData,
        status: 'online'
      });
      console.log('User set to online in database');
    } catch (error) {
      console.error('Error setting user online in database:', error);
      throw error;
    }
  }, []);

  // Set user offline in database
  const setUserOfflineInDB = useCallback(async (userId) => {
    try {
      await axios.post('http://192.168.1.21:7700/api/setUserOffline', {
        userId,
        status: 'offline'
      });
      console.log('User set to offline in database');
    } catch (error) {
      console.error('Error setting user offline in database:', error);
    }
  }, []);

  // Start heartbeat
  const startHeartbeat = useCallback((userId) => {
    if (heartbeatInterval.current) {
      clearInterval(heartbeatInterval.current);
    }

    heartbeatInterval.current = setInterval(() => {
      if (socket && socket.connected && isUserOnline) {
        socket.emit('user-heartbeat', {
          userId,
          timestamp: new Date(),
          appState: appState === 'active' ? 'active' : 'active' // Always send active to keep user online
        });
        console.log('Heartbeat sent for user:', userId);
      }
    }, 30000); // Every 30 seconds
  }, [isUserOnline, appState]);

  // Stop heartbeat
  const stopHeartbeat = useCallback(() => {
    if (heartbeatInterval.current) {
      clearInterval(heartbeatInterval.current);
      heartbeatInterval.current = null;
    }
  }, []);

  // Go online - Updated to fetch and use fresh data
  const goOnline = useCallback(async (user) => {
    const userId = user.ObjuserId || user._id;
    
    try {
      console.log('Going online for user:', userId);
      
      // Initialize socket
      const currentSocket = initializeSocket();
      
      // Get fresh data and update current user state
      const freshUserData = await getUserData(userId);
      console.log("Setting fresh user data as current user");
      setCurrentUser(freshUserData);
      
      // Set user online in database with fresh data
      await setUserOnlineInDB(userId, freshUserData);
      
      // Set states
      setIsUserOnline(true);
      
      // Start heartbeat
      startHeartbeat(userId);
      
      // Emit to socket with fresh data
      const emitUserOnline = () => {
        if (currentSocket.connected) {
          currentSocket.emit('user-online', {
            userId,
            userData: freshUserData,
            timestamp: new Date()
          });
          console.log('user-online emitted successfully with fresh data');
        }
      };
      
      if (currentSocket.connected) {
        emitUserOnline();
      } else {
        currentSocket.once('connect', emitUserOnline);
      }
      
    } catch (error) {
      console.error('Error going online:', error);
      setIsUserOnline(false);
    }
  }, [initializeSocket, getUserData, setUserOnlineInDB, startHeartbeat]);

  // Go offline - only when app is actually closed/terminated
  const goOffline = useCallback(async (userId) => {
    try {
      console.log('Going offline for user:', userId);
      
      // Stop heartbeat first
      stopHeartbeat();
      
      // Set user offline in database
      await setUserOfflineInDB(userId);
      
      // Emit to socket
      if (socket && socket.connected) {
        socket.emit('user-offline', {
          userId,
          timestamp: new Date()
        });
        console.log('user-offline emitted successfully');
      }
      
      // Update state
      setIsUserOnline(false);
      
    } catch (error) {
      console.error('Error going offline:', error);
    }
  }, [stopHeartbeat, setUserOfflineInDB]);

  // Handle app state changes - keep user online even in background
  const handleAppStateChange = useCallback(async (nextAppState) => {
    console.log('App state changing from', appState, 'to', nextAppState);
    
    if (!currentUser) {
      console.log('No current user, skipping app state change');
      setAppState(nextAppState);
      return;
    }

    const userId = currentUser.ObjuserId || currentUser._id;

    if (appState.match(/inactive|background/) && nextAppState === 'active') {
      // App came to foreground - ensure user is online
      console.log('App came to foreground - ensuring user is online');
      if (!isUserOnline) {
        await goOnline(currentUser);
      }
      
    } else if (appState === 'active' && nextAppState.match(/inactive|background/)) {
      // App went to background - keep user online, don't call goOffline
      console.log('App went to background - keeping user online');
      // Do nothing - user stays online even in background
    }

    setAppState(nextAppState);
  }, [appState, currentUser, goOnline, isUserOnline]);

  // Socket event handlers
  const setupSocketListeners = useCallback(() => {
    if (!socket) return;

    // Remove existing listeners
    socket.removeAllListeners();

    socket.on('connect', async () => {
      console.log('Socket connected successfully');
      setConnectionStatus('connected');
      
      // If we have a user and app is active, go online
      if (currentUser && appState === 'active' && !isUserOnline) {
        console.log('Socket connected, going online for current user');
        await goOnline(currentUser);
      }
      
      // Request current online users
      socket.emit('request-online-users');
    });

    socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      setConnectionStatus('disconnected');
      setIsUserOnline(false);
      stopHeartbeat();
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      setConnectionStatus('error');
    });

    socket.on('reconnect', (attemptNumber) => {
      console.log('Socket reconnected after', attemptNumber, 'attempts');
      setConnectionStatus('connected');
    });

    socket.on('reconnect_attempt', (attemptNumber) => {
      console.log('Reconnection attempt:', attemptNumber);
      setConnectionStatus('reconnecting');
    });

    // User status confirmations
    socket.on('user-online-confirmed', (data) => {
      console.log('User online status confirmed:', data);
      setIsUserOnline(true);
    });

    socket.on('user-online-error', (error) => {
      console.error('User online error:', error);
      setIsUserOnline(false);
    });

    // Listen for online users updates
    socket.on('online-users-update', (users) => {
      console.log('Online users updated, count:', users?.length || 0);
      setOnlineUsers(users || []);
    });

    // Listen for individual user events
    socket.on('user-joined-online', (userData) => {
      console.log('User joined online:', userData.userId);
      setOnlineUsers(prev => {
        const exists = prev.find(user => user.userId === userData.userId);
        if (!exists) {
          return [...prev, userData];
        }
        return prev;
      });
    });

    socket.on('user-left-online', (data) => {
      const userId = data.userId || data;
      console.log('User left online:', userId);
      setOnlineUsers(prev => prev.filter(user => user.userId !== userId));
    });

    // Challenge events
    socket.on('challenge-received', (challengeData) => {
      console.log('Real-time challenge received:', challengeData);
      // This will trigger the in-app notification in OnlinePanel
    });

    socket.on('challenge-sent', (response) => {
      console.log('Challenge sent response:', response);
    });

    socket.on('challenge-accepted', (data) => {
      console.log('Challenge accepted by:', data.acceptedBy);
    });

    socket.on('challenge-declined', (data) => {
      console.log('Challenge declined by:', data.declinedBy);
    });

    socket.on('challenge-error', (error) => {
      console.error('Challenge error:', error);
    });

  }, [currentUser, appState, goOnline, stopHeartbeat, isUserOnline]);

  // Send challenge
  const sendChallenge = useCallback((targetUserId, challengeData) => {
    if (socket && socket.connected && currentUser) {
      console.log('Sending challenge to:', targetUserId);
      console.log('Challenge sent by:', currentUser);

      socket.emit('send-challenge', {
        targetUserId,
        challenger: currentUser,
        challengeData,
        timestamp: new Date()
      });
    } else {
      console.error('Cannot send challenge - socket not connected or no current user');
    }
  }, [currentUser]);

  // Fetch online users from API
  const fetchOnlineUsers = useCallback(async () => {
    try {
      console.log('Fetching online users from API...');
      const response = await axios.get('http://192.168.1.21:7700/api/getUserOnline');
      console.log("API returned online users count:", response.data.users?.length || 0);
      
      // Always update from API call
      setOnlineUsers(response.data.users || []);
      
      return response.data.users || [];
    } catch (error) {
      console.error('Error fetching online users from API:', error);
      return [];
    }
  }, []);

  // Manual refresh
  const refreshOnlineUsers = useCallback(async () => {
    console.log('Manual refresh triggered');
    
    // Try socket first
    if (socket && socket.connected) {
      socket.emit('request-online-users');
      // Give socket a moment to respond
      setTimeout(async () => {
        await fetchOnlineUsers();
      }, 500);
    } else {
      // Fallback to API immediately
      await fetchOnlineUsers();
    }
  }, [fetchOnlineUsers]);

  // Initialize on mount
  useEffect(() => {
    if (isInitialized.current) return;
    isInitialized.current = true;
    
    console.log('Initializing OnlineStatusProvider...');
    
    const initialize = async () => {
      // Load user data first (this will fetch fresh data)
      const user = await loadUserData();
      
      // Initialize socket
      initializeSocket();
      
      // Set up socket listeners
      setupSocketListeners();
      
      // If we have a user and app is active, go online
      if (user && appState === 'active') {
        console.log('Initial user found and app active, going online');
        await goOnline(user);
      }
      
      // Fetch online users
      setTimeout(() => {
        fetchOnlineUsers();
      }, 1000);
    };
    
    initialize();

    return () => {
      console.log('Cleaning up OnlineStatusProvider...');
      
      // Stop heartbeat
      stopHeartbeat();
      
      // Set user offline when unmounting (app closing)
      if (currentUser) {
        const userId = currentUser.ObjuserId || currentUser._id;
        goOffline(userId);
      }
      
      // Clean up socket
      if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
        socket = null;
      }
    };
  }, []);

  // Set up app state listener
  useEffect(() => {
    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [handleAppStateChange]);

  // Update socket listeners when dependencies change
  useEffect(() => {
    if (socket) {
      setupSocketListeners();
    }
  }, [setupSocketListeners]);

  const value = useMemo(
    () => ({
      onlineUsers,
      currentUser,
      isUserOnline,
      appState,
      connectionStatus,
      sendChallenge,
      fetchOnlineUsers: refreshOnlineUsers,
      socket,
      getUserData, // Expose this function
      // Debug methods
      goOnline: () => currentUser && goOnline(currentUser),
      goOffline: () => currentUser && goOffline(currentUser.ObjuserId || currentUser._id),
    }),
    [onlineUsers, currentUser, isUserOnline, appState, connectionStatus, sendChallenge, refreshOnlineUsers, goOnline, goOffline, getUserData]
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