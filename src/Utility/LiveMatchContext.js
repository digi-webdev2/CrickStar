// LiveMatchContext.js
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';

// Create context
const LiveMatchContext = createContext();

// Create socket connection
const socket = io('http://192.168.1.10:7700', {
  transports: ['websocket'],
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
});

// Provider component
export const LiveMatchProvider = ({ children }) => {
  const [liveMatchList, setLiveMatchList] = useState([]);

  // Memoized function to handle score updates
  const handleScoreUpdate = useCallback((matchId, liveData) => {
    setLiveMatchList(prevMatches => {
      const matchExists = prevMatches.some(match => match.matchId === matchId);

      if (!matchExists) {
        return [...prevMatches, { ...liveData, matchId }];
      }

      return prevMatches.map(match =>
        match.matchId === matchId
          ? {
              ...match,
              batsman: { 
                ...match.batsman,
                ...(liveData.batsman || {}), 
              },
              bowler: {
                ...match.bowler,
                ...(liveData.bowler || {}),
              },
              isLive: liveData.isLive ?? match.isLive,
            }
          : match
      );
    });
  }, []);

  // Join match room and set up listeners
  const joinLiveMatchRoom = useCallback(
    matchId => {
      console.log(`Joining match room: ${matchId}`);
      socket.emit('join-match-room', {matchId});

      // Set up score update listener
      socket.on(`score-update-${matchId}`, liveData => {
        console.log(`Score update for match ${matchId}`, liveData);
        handleScoreUpdate(matchId, liveData);
      });

      // Set up error listener
      socket.on(`error-${matchId}`, error => {
        console.error(`Error for match ${matchId}:`, error);
      });
    },
    [handleScoreUpdate],
  );

  const fetchLiveMatches = async () => {
    try {
      console.log('Fetching live matches...');
      const res = await axios.get('http://192.168.1.10:7700/api/liveMatches');
      const matches = res.data;
      console.log('Fetched matches:', matches);
      setLiveMatchList(matches);

      // Join rooms for all matches
      matches.forEach(match => {
        if (match.matchId) {
          joinLiveMatchRoom(match.matchId);
        }
      });
    } catch (err) {
      console.error('Failed to fetch live matches:', err);
    }
  };

  useEffect(() => {
    // Connection listeners
    socket.on('connect', () => {
      console.log('Connected to socket server');
      fetchLiveMatches();
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from socket server');
    });

    socket.on('connect_error', err => {
      console.error('Connection error:', err);
    });

    // Global match listeners
    socket.on('match-started', newMatch => {
      console.log('New match started:', newMatch);
      if (newMatch.matchId) {
        joinLiveMatchRoom(newMatch.matchId);
        setLiveMatchList(prev => [...prev, newMatch]);
      }
    });

    socket.on('match-ended', matchId => {
      console.log('Match ended:', matchId);
      setLiveMatchList(prev => prev.filter(match => match.matchId !== matchId));
    });

    // Initial fetch
    fetchLiveMatches();

    return () => {
      console.log('Cleaning up socket listeners');
      // Remove all listeners to prevent duplicates
      socket.off('connect');
      socket.off('disconnect');
      socket.off('connect_error');
      socket.off('match-started');
      socket.off('match-ended');

      // Remove all score update listeners
      liveMatchList.forEach(match => {
        if (match.matchId) {
          socket.off(`score-update-${match.matchId}`);
          socket.off(`error-${match.matchId}`);
        }
      });
    };
  }, [joinLiveMatchRoom]);

  return (
    <LiveMatchContext.Provider value={{ liveMatchList, socket }}>
      {children}
    </LiveMatchContext.Provider>
  );
};

// Custom hook to use the context
export const useLiveMatches = () => {
  const context = useContext(LiveMatchContext);
  if (context === undefined) {
    throw new Error('useLiveMatches must be used within a LiveMatchProvider');
  }
  return context;
};