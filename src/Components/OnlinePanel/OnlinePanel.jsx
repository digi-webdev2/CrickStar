
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Image, TouchableOpacity,Dimensions, ScrollView, Modal, TextInput, StyleSheet, Animated, Alert, RefreshControl } from 'react-native';
import { useOnlineStatus } from "../../Utility/OnlineStatusContext";
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import NotificationManager from '../../Utility/NotificationManager';
import RNFS from 'react-native-fs';
import OnlineDot from './OnlineDot';
import Tooltip from "react-native-walkthrough-tooltip";
import AsyncStorage from "@react-native-async-storage/async-storage";

const {width, height} = Dimensions.get('window');
const responsiveSize = (size, factor = 0.7) => {
  const scaleFactor =
    Math.min(width, height) / (Platform.OS === 'ios' ? 375 : 360);
  return size + (scaleFactor * size - size) * factor;
};

export default function OnlinePanel() {
    const [refreshing, setRefreshing] = useState(false);
    const navigation = useNavigation();
    const { 
        onlineUsers, 
        currentUser, 
        isUserOnline, 
        appState, 
        sendChallenge, 
        fetchOnlineUsers,
        socket,
        getUserData
    } = useOnlineStatus();

    const [challengeMessage, setChallengeMessage] = useState('Want to play a game?');
    const [showChallengeModal, setShowChallengeModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [pendingChallenges, setPendingChallenges] = useState([]);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [spinValue] = useState(new Animated.Value(0));
    const [showUserDetails, setShowUserDetails] = useState(false);
    const [userDetails, setUserDetails] = useState(null);
    const [overs, setOvers] = useState('5');
    const [difficulty, setDifficulty] = useState('intermediate');
    const [showInAppChallenge, setShowInAppChallenge] = useState(false);
    const [inAppChallengeData, setInAppChallengeData] = useState(null);

    const [showTip, setShowTip] = useState(false);

    useEffect(() => {
        const checkFirstTime = async () => {
        const seen = await AsyncStorage.getItem("seenPullToRefreshTip");
        if (!seen) {
            setShowTip(true);
            await AsyncStorage.setItem("seenPullToRefreshTip", "true");
            setTimeout(() => {
                setShowTip(false);
            }, 5000);
        }
        };
        checkFirstTime();
    }, []);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await fetchOnlineUsers(); // Actually fetch fresh data
        } catch (error) {
            console.error('Error refreshing users:', error);
            Alert.alert('Error', 'Could not refresh user list');
        } finally {
            setRefreshing(false);
        }
    }, [fetchOnlineUsers]);

    // Animation for refresh button
    // const spin = spinValue.interpolate({
    //     inputRange: [0, 1],
    //     outputRange: ['0deg', '360deg']
    // });

    const startSpin = () => {
        spinValue.setValue(0);
        Animated.timing(spinValue, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true
        }).start();
    };

    // Show in-app challenge notification
    const showInAppChallengeNotification = useCallback((challengeData) => {
        console.log('Showing in-app challenge notification:', challengeData);
        setInAppChallengeData(challengeData);
        setShowInAppChallenge(true);
        
        // Auto hide after 10 seconds
        setTimeout(() => {
            setShowInAppChallenge(false);
        }, 10000);
    }, []);

    // Set up notification listeners when component is focused
    useFocusEffect(
        useCallback(() => {
            console.log('OnlinePanel focused - setting up notification listeners');

            // Subscribe to foreground notifications
            const unsubscribeForeground = NotificationManager.subscribeToForegroundMessages((remoteMessage) => {
                console.log('Foreground message in OnlinePanel:', remoteMessage);
                
                if (remoteMessage.data?.type === 'challenge') {
                    handleIncomingChallengeNotification(remoteMessage.data);
                } else if (remoteMessage.data?.type === 'challenge_response') {
                    handleChallengeResponseNotification(remoteMessage.data);
                }
            });

            // Handle background notifications that might have queued up
            setTimeout(async () => {
                const displayedNotifications = await NotificationManager.getDisplayedNotifications();
                console.log('Checking for displayed notifications:', displayedNotifications.length);
            }, 1000);

            return () => {
                if (unsubscribeForeground) {
                    unsubscribeForeground();
                }
            };
        }, [])
    );

    // Handle incoming challenge notifications
    const handleIncomingChallengeNotification = useCallback((challengeData) => {
        console.log('Handling incoming challenge notification:', challengeData);
        
        // Add to pending challenges if not already present
        setPendingChallenges(prev => {
            const exists = prev.find(challenge => challenge.challengeId === challengeData.challengeId);
            if (!exists) {
                return [...prev, {
                    challengeId: challengeData.challengeId,
                    challenger: {
                        userId: challengeData.challengerId,
                        userData: { 
                            Name: challengeData.challengerName,
                            profileImgKey: challengeData.challengerAvatar,
                            Questions: challengeData.Questions
                        }
                    },
                    challengeData: {
                        gameType: 'cricket',
                        message: challengeData.message,
                        gameSettings: challengeData.gameSettings
                    },
                    timestamp: challengeData.timestamp,
                    fromNotification: true
                }];
            }
            return prev;
        });
    }, []);

    // Handle challenge response notifications
    const handleChallengeResponseNotification = useCallback((responseData) => {
        console.log('Handling challenge response notification:', responseData);
        
        const message = responseData.response === 'accepted' 
            ? `${responseData.responderName} accepted your challenge!`
            : `${responseData.responderName} declined your challenge.`;
            
        Alert.alert(
            'Challenge Response',
            message,
            [{ text: 'OK' }]
        );

        if (responseData.response === 'accepted') {
            // Navigate to game preparation
            // You can add navigation logic here if needed
        }
    }, []);

    // Listen for socket events
    useEffect(() => {
        if (!socket) return;

        // Real-time challenge received
        socket.on('challenge-received', (challengeData) => {
            console.log('Real-time challenge received:', challengeData);
            
            // Show in-app notification if user is active
            if (appState === 'active') {
                showInAppChallengeNotification(challengeData);
            }
            
            // Add to pending challenges
            setPendingChallenges(prev => {
                const exists = prev.find(challenge => challenge.challengeId === challengeData.challengeId);
                if (!exists) {
                    return [...prev, challengeData];
                }
                return prev;
            });
        });

        socket.on('challenge-accepted', async (data) => {
            console.log('Challenge accepted:', data);
            
            try {
                // Fetch fresh data for both users
                const [challengerData] = await Promise.all([
                    getUserData(currentUser._id),
                    getUserData(data.acceptedBy._id || data.acceptedBy.userId)
                ]);

                Alert.alert(
                    'Challenge Accepted!',
                    `${data.acceptedBy.Name || data.acceptedBy.UserName} accepted your challenge! Starting game...`,
                    [
                        { 
                            text: 'Start Game', 
                            onPress: () => {
                                navigation.navigate('GamePage', {
                                    questions: challengerData.Questions,
                                    // opponent: acceptorData,
                                    challengeData: data.challengeData || {},
                                    // isChallenger: true
                                });
                            }
                        }
                    ]
                );
            } catch (error) {
                console.error('Error preparing game data:', error);
                Alert.alert('Error', 'Failed to start game. Please try again.');
            }
        });

        socket.on('challenge-declined', (data) => {
            Alert.alert(
                'Challenge Declined',
                `${data.declinedBy.Name || data.declinedBy.UserName} declined your challenge.`,
                [{ text: 'OK' }]
            );
        });

        socket.on('challenge-sent', (response) => {
            if (response.status === 'delivered') {
                Alert.alert(
                    'Challenge Sent!',
                    `Your challenge has been sent${response.sentViaPush ? ' via notification' : ''}. Wait for their response!`,
                    [{ text: 'OK' }]
                );
            } else if (response.status === 'user-offline') {
                Alert.alert(
                    'Challenge Sent',
                    'User is currently offline, but they will receive a push notification.',
                    [{ text: 'OK' }]
                );
            }
        });

        socket.on('challenge-error', (error) => {
            console.error('Challenge error:', error);
            Alert.alert('Error', 'Failed to send challenge. Please try again.');
        });

        return () => {
            socket.off('challenge-received');
            socket.off('challenge-accepted');
            socket.off('challenge-declined');
            socket.off('challenge-sent');
            socket.off('challenge-error');
        };
    }, [socket, appState, showInAppChallengeNotification, getUserData, currentUser, navigation]);

    // Filter out current user
    const filteredUsers = onlineUsers.filter(user => 
        user.userId !== (currentUser?.objectId || currentUser?._id)
    );


    // Handle challenge send - always cricket
    const handleSendChallenge = () => {
        if (!selectedUser) return;

        console.log("Sending cricket challenge to:", selectedUser);
        console.log("Challenge sent by:", currentUser);

        const challengeData = {
            gameType: 'cricket',
            message: challengeMessage,
            gameSettings: {
                overs: parseInt(overs),
                difficulty: difficulty,
                venue: 'Default Stadium'
            },
            challengerName: currentUser?.Name || currentUser?.UserName,
            challengerAvatar: currentUser?.profileImgKey,
            Questions: currentUser?.Questions,
        };
       
        console.log("Sending challenge with data:", challengeData);
        sendChallenge(selectedUser.userId, challengeData);
        setShowChallengeModal(false);
        setChallengeMessage('Want to play a game?');
        setOvers('5');
        setDifficulty('intermediate');
    };

    // Handle challenge response with navigation
    const handleChallengeResponse = async (challengeId, response, challengerId, challengeData) => {
        try {
            console.log("Handling challenge response:", response, "for challenge:", challengeId);
            
            // Emit socket response
            socket.emit(`${response}-challenge`, { challengeId, challengerId });
            
            // Remove from pending challenges
            setPendingChallenges(prev => 
                prev.filter(challenge => challenge.challengeId !== challengeId)
            );

            // Cancel the notification if it exists
            await NotificationManager.cancelNotification(`challenge_${challengeId}`);

            if (response === 'accept') {
                try {
                    // Fetch fresh data for both users
                    const [challengerData, currentUserData] = await Promise.all([
                        getUserData(challengerId),
                        getUserData(currentUser._id)
                    ]);

                    console.log("Navigating to GamePage with:");
                    console.log("- Current user questions:", currentUserData.Questions?.length);
                    console.log("- Opponent data:", challengerData.Name);
                    console.log("- Challenge data:", challengeData);

                    // Navigate to game page
                    navigation.navigate('GamePage', {
                        questions: currentUserData.Questions, 
                        opponent: challengerData, 
                        // challengeData: challengeData?.gameSettings || challengeData || {},
                        // isChallenger: false 
                    });

                } catch (error) {
                    console.error('Error preparing game data:', error);
                    Alert.alert('Error', 'Failed to start game. Please try again.');
                }
            } else {
                Alert.alert('Response Sent', 'Challenge declined.');
            }

        } catch (error) {
            console.error('Error handling challenge response:', error);
            Alert.alert('Error', 'Failed to respond to challenge. Please try again.');
        }
    };

    // Handle in-app challenge response
    const handleInAppChallengeResponse = async (response) => {
        if (!inAppChallengeData) return;
        
        const challengerId = inAppChallengeData.challenger?.userId || inAppChallengeData.challenger?.userData?.userId;
        await handleChallengeResponse(
            inAppChallengeData.challengeId, 
            response, 
            challengerId,
            inAppChallengeData.challengeData
        );
        setShowInAppChallenge(false);
        setInAppChallengeData(null);
    };

    // Refresh online users
    const handleRefresh = async () => {
        setIsRefreshing(true);
        startSpin();
        try {
            await fetchOnlineUsers();
        } catch (error) {
            console.error('Error refreshing users:', error);
        } finally {
            setIsRefreshing(false);
        }
    };

    // Clear all notifications when leaving screen
    useEffect(() => {
        return () => {
            // Clean up notifications when component unmounts
            NotificationManager.cancelNotificationsByTag('challenges');
        };
    }, []);

    // Get status color
    const getStatusColor = (status) => {
        switch (status) {
            case 'online': return '#4CAF50';
            case 'away': return '#FF9800';
            case 'busy': return '#F44336';
            default: return '#9E9E9E';
        }
    };

    // Show user details modal
    const showDetailsModal = (user) => {
        setUserDetails(user);
        setShowUserDetails(true);
    };

    // Format stats
    const formatStat = (value) => {
        return value || value === 0 ? value : 'N/A';
    };

    console.log("filtered userrrsss", filteredUsers);
    
return (
    <ScrollView
      contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
        <Tooltip
            isVisible={showTip}
            content={<Text>💡 You can refresh anytime by pulling down</Text>}
            placement="bottom"
            animated={true} // Ensures animations are enabled
            animationType="fade"
            onClose={() => setShowTip(false)}
            displayInsets={{ left: 0, right: 0 }}
            backgroundColor="#00030703"
            contentStyle={{ backgroundColor: '#8ba9d5ff' }}
        >
            {/* Anchor point for tooltip */}
            <View style={[styles.tooltipAnchor]} />
        </Tooltip>
        <LinearGradient colors={['#002147', '#003366']} style={styles.container}>
            {/* Tooltip at top */}
            {/* In-App Challenge Notification */}
            {showInAppChallenge && inAppChallengeData && (
                <View style={styles.inAppNotification}>
                    <LinearGradient colors={['#4CAF50', '#45a049']} style={styles.notificationContent}>
                        <View style={styles.notificationHeader}>
                            <Image 
                                source={{ 
                                    uri: inAppChallengeData.challenger?.userData?.profileImgKey || 'https://via.placeholder.com/150' 
                                }}
                                style={styles.notificationAvatar}
                            />
                            <View style={styles.notificationText}>
                                <Text style={styles.notificationTitle}>Cricket Challenge!</Text>
                                <Text style={styles.notificationSubtitle}>
                                    {inAppChallengeData.challenger?.userData?.Name || inAppChallengeData.challenger?.userData?.UserName} wants to play
                                </Text>
                            </View>
                            <TouchableOpacity 
                                style={styles.notificationClose}
                                onPress={() => setShowInAppChallenge(false)}
                            >
                                <Icon name="close" size={20} color="#fff" />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.notificationActions}>
                            <TouchableOpacity 
                                style={styles.notificationDecline}
                                onPress={() => handleInAppChallengeResponse('decline')}
                            >
                                <Text style={styles.notificationButtonText}>Decline</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                                style={styles.notificationAccept}
                                onPress={() => handleInAppChallengeResponse('accept')}
                            >
                                <Text style={styles.notificationButtonText}>Accept</Text>
                            </TouchableOpacity>
                        </View>
                    </LinearGradient>
                </View>
            )}

            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <TouchableOpacity 
                        onPress={() => navigation.navigate('QuizCategory')}
                        style={{
                            backgroundColor: '#1A2E6E', // Background color for icon
                            width: 35,
                            height: 35,
                            borderRadius: 20,
                            justifyContent: 'center',
                            alignItems: 'center',
                        }}
                        >
                        <Icon name="arrow-back" size={24} color="#fff" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Online Players</Text>
                </View>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 5}}>
                    <Text style={{fontSize: 10}}>🟢</Text>
                    <Text style={styles.userCount}>{filteredUsers.length} online</Text>
                </View>
                {/* <TouchableOpacity 
                    style={styles.refreshButton}
                    onPress={handleRefresh}
                    disabled={isRefreshing}
                >
                    {isRefreshing ? (
                        <Animated.View style={{ transform: [{ rotate: spin }] }}>
                            <Icon name="refresh" size={20} color="#fff" />
                        </Animated.View>
                    ) : (
                        <Icon name="refresh" size={20} color="#fff" />
                    )}
                </TouchableOpacity> */}
            </View>

            {/* Current User Status */}
            {currentUser && (
                <LinearGradient colors={['#1a3a6a', '#2a4a7a']} style={styles.currentUserCard}>
                    {/* <LinearGradient
                    colors={['rgba(255,255,255,1)', 'rgba(255,255,255,0)']}
                    style={styles.gradientTopLeft}
                    start={{x: 0, y: 0}}
                    end={{x: 1, y: 1}}
                    />
                    <LinearGradient
                    colors={['rgba(255,255,255,0)', 'rgba(255,255,255,1)']}
                    style={styles.gradientBottomRight}
                    start={{x: 0, y: 0}}
                    end={{x: 1, y: 1}}
                    />
                    <LinearGradient
                    colors={['rgba(255,255,255,1)', 'rgba(255,255,255,0)']}
                    style={styles.gradientBottomLeft}
                    start={{x: 0, y: 0}}
                    end={{x: 1, y: 1}}
                    />
                    <LinearGradient
                    colors={['rgba(255,255,255,0)', 'rgba(255,255,255,1)']}
                    style={styles.gradientTopRight}
                    start={{x: 0, y: 0}}
                    end={{x: 1, y: 1}}
                    />
                    <LinearGradient
                    colors={['rgba(255,255,255,1)', 'rgba(255,255,255,0)']}
                    style={styles.gradientLeftTop}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    />
                    
                    <LinearGradient
                    colors={['rgba(255,255,255,1)', 'rgba(255,255,255,0)']}
                    style={styles.gradientRightTop}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    /> */}
                    <View style={styles.currentUserInfo}>
                        <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: "space-between" , gap: 10}}>
                            <Text style={styles.currentUserName}>{currentUser.data.Name || currentUser.data.UserName}</Text>
                            <Text style={{color: "#ffffffc5"}}>@{currentUser.data.UserName}</Text>
                        </View>
                        <View style={styles.statusContainer}>
                            {/* <View style={[styles.statusDot, { backgroundColor: isUserOnline ? '#4CAF50' : '#9E9E9E' }]} />
                            <Text style={styles.statusText}>
                                {isUserOnline ? 'Online' : 'Offline'}
                                {appState !== 'active' && ` (${appState})`}
                            </Text> */}
                            <Text style={styles.userTeam}>{currentUser.data.TeamName || 'No team'}</Text>
                            <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                                <View>
                                    <Text style={[styles.stat, {color: "#ffffffc5"}]}>Matches: {formatStat(currentUser?.data?.TotalMatches)}</Text>
                                </View>
                                <View>
                                    <Text style={[styles.stat, {color: "#ffffffc5"}]}>Best: {formatStat(currentUser?.data?.BestScore)}</Text>
                                </View>
                                <View>
                                    <Text style={[styles.stat, {color: "#ffffffc5"}]}>Wickets: {formatStat(currentUser?.data?.WicketCount)}</Text>
                                </View>
                            </View>
                        </View>
                    </View>
                </LinearGradient>
            )}
            
            {/* Pending Challenges */}
            {pendingChallenges.length > 0 && (
                <View style={styles.pendingChallengesContainer}>
                    <Text style={styles.sectionTitle}>
                        Pending Challenges ({pendingChallenges.length})
                    </Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        {pendingChallenges.map(challenge => (
                            <LinearGradient 
                                key={challenge.challengeId}
                                colors={['#1a3a6a', '#2a4a7a']}
                                style={styles.challengeCard}
                            >
                                <View style={styles.challengeHeader}>
                                    <Image 
                                        source={{ uri: challenge.challenger?.userData?.data.profileImgKey || 'https://via.placeholder.com/150' }}
                                        style={styles.challengeAvatar}
                                    />
                                    <View>
                                        <Text style={styles.challengerName}>
                                            {challenge.challenger?.userData?.data?.Name || challenge.challenger?.userData?.data?.UserName}
                                        </Text>
                                        {challenge.fromNotification && (
                                            <Text style={styles.challengeSource}>via notification</Text>
                                        )}
                                    </View>
                                </View>
                                <Text style={styles.challengeGameType}>
                                    CRICKET
                                </Text>
                                <Text style={styles.challengeMessage}>
                                    "{challenge.challengeData?.message || 'Want to play?'}"
                                </Text>
                                <View style={styles.challengeButtons}>
                                    <TouchableOpacity 
                                        style={styles.acceptButton}
                                        onPress={() => handleChallengeResponse(
                                            challenge.challengeId, 
                                            'accept', 
                                            challenge.challenger.userId,
                                            challenge.challengeData
                                        )}
                                    >
                                        <Text style={styles.buttonText}>Accept</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity 
                                        style={styles.declineButton}
                                        onPress={() => handleChallengeResponse(
                                            challenge.challengeId, 
                                            'decline', 
                                            challenge.challenger.userId,
                                            challenge.challengeData
                                        )}
                                    >
                                        <Text style={styles.buttonText}>Decline</Text>
                                    </TouchableOpacity>
                                </View>
                            </LinearGradient>
                        ))}
                    </ScrollView>
                </View>
            )}
            
            {/* Users List */}
            <ScrollView style={styles.usersList}>
                {filteredUsers.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Icon name="people-outline" size={60} color="#4a6485" />
                        <Text style={styles.emptyStateText}>
                            No online players right now
                        </Text>
                        <TouchableOpacity style={styles.refreshBtn} onPress={handleRefresh}>
                            <Text style={styles.refreshBtnText}>Refresh List</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View>
                        <View style={{borderRadius: 15, paddingVertical: 3, backgroundColor: "#0000004b", flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, marginBottom: 10}}>
                            <Text style={{fontSize: 10, color: "white"}}>Player Profile</Text>
                            <View style={{flexDirection: 'row', alignItems: 'center', gap: 25}}>
                                <Text style={{fontSize: 10, color: "white"}}>Matches</Text>
                                <Text style={{fontSize: 10, color: "white"}}>Best</Text>
                                <Text style={{fontSize: 10, color: "white"}}>Wickets</Text>
                            </View>
                        </View>
                    {filteredUsers.map(user => (
                        <TouchableOpacity 
                            key={user.userId} 
                            style={styles.userCard}
                            onPress={() => showDetailsModal(user)}
                        >
                            

                            <View style={styles.row}>                        
                                {/* Player Info */}
                                <View style={styles.info}>
                                    <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
                                        <Text style={styles.name}>{user.userData?.data?.Name || user.userData?.data?.UserName}</Text>
                                        {/* Stats */}
                                        <View style={styles.stats}>
                                            <Text style={styles.stat}>{formatStat(user.userData?.data?.TotalMatches)} M</Text>
                                            <Text style={styles.stat}>{formatStat(user.userData?.data?.BestScore)} R</Text>
                                            <Text style={styles.stat}>{formatStat(user.userData?.data?.WicketCount)} W</Text>
                                        </View>
                                    </View>
                                <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4}}>
                                     <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                                     {/* Team Logo */}
                                        <Image 
                                            source={{
                                                uri: `file://${
                                                RNFS.DocumentDirectoryPath
                                                }/undefined/200x200/${user.userData?.data?.TeamName.replace(/\s+/g, '')}.png`,
                                            }}
                                            style={styles.logo} 
                                        />
                                        <Text style={styles.sub}>
                                            {user.userData?.data?.TeamName || 'No team'} • @{user.userData?.data?.UserName}
                                        </Text>
                                    </View>
                                    {/* Online Status */}
                                    {user.status === "online" && (
                                        <View style={styles.onlinStatus}>
                                            <OnlineDot />
                                            <Text style={{fontSize: 10, color: "white"}}>Online</Text>
                                        </View>
                                    )}
                                </View>
                                </View>
                        
                                
                            </View>
                            {/* <View style={styles.userCardLeft}>
                                <Image 
                                    source={{ uri: user.userData?.data?.profileImgKey || 'https://via.placeholder.com/150' }}
                                    style={styles.userAvatar} 
                                />
                                <View style={styles.userStatusIndicator}>
                                    <View 
                                        style={[styles.userStatusDot, { backgroundColor: getStatusColor(user.status) }]}
                                    />
                                </View>
                            </View>
                            
                            <View style={styles.userCardMiddle}>
                                <Text style={styles.userCardName}>
                                    {user.userData?.data?.Name || user.userData?.UserName}
                                </Text>
                                <Text style={styles.userCardTeam}>
                                    {user.userData?.data?.TeamName || 'No team'}
                                </Text>
                                <View style={styles.userStatsRow}>
                                    <View style={styles.statItem}>
                                        <Text style={styles.statValue}>{formatStat(user.userData?.data?.TotalMatches)}</Text>
                                        <Text style={styles.statLabel}>Matches</Text>
                                    </View>
                                    <View style={styles.statItem}>
                                        <Text style={styles.statValue}>{formatStat(user.userData?.data?.BestScore)}</Text>
                                        <Text style={styles.statLabel}>Best</Text>
                                    </View>
                                    <View style={styles.statItem}>
                                        <Text style={styles.statValue}>{formatStat(user.userData?.data?.WicketCount)}</Text>
                                        <Text style={styles.statLabel}>Wickets</Text>
                                    </View>
                                </View>
                            </View> */}
                        </TouchableOpacity>
                    ))}
                    </View>
                )}
            </ScrollView>

            {/* User Details Modal */}
            <Modal
                visible={showUserDetails}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setShowUserDetails(false)}
            >
                <View style={styles.modalOverlay}>
                    {userDetails && (
                        <View style={styles.userDetailsModal}>
                            <TouchableOpacity 
                                style={styles.modalCloseButton}
                                onPress={() => setShowUserDetails(false)}
                            >
                                <Icon name="close" size={24} color="#fff" />
                            </TouchableOpacity>
                            
                            <View style={styles.userDetailsHeader}>
                                {/* <Image 
                                    source={{ uri: userDetails.userData?.data?.profileImgKey || 'https://via.placeholder.com/150' }}
                                    style={styles.detailsAvatar}
                                /> */}
                                <Text style={styles.detailsName}>
                                    {userDetails.userData?.data?.Name || userDetails.userData?.UserName} 
                                </Text>
                                <Text style={styles.detailsTeam}>@{userDetails.userData?.data?.UserName}</Text>
                                <Text style={styles.detailsTeam}>{userDetails.userData?.data?.TeamName}</Text>
                                <View style={styles.detailsStatus}>
                                    <View 
                                        style={[styles.detailsStatusDot, { backgroundColor: getStatusColor(userDetails.status) }]}
                                    />
                                    <Text style={styles.detailsStatusText}>
                                        {userDetails.status.charAt(0).toUpperCase() + userDetails.status.slice(1)}
                                    </Text>
                                </View>
                            </View>
                            
                            <ScrollView style={styles.userDetailsBody}>
                                <View style={styles.detailsSection}>
                                    <Text style={styles.sectionTitle}>Player Information</Text>
                                    <View style={styles.detailsRow}>
                                        <View style={styles.detailItem}>
                                            <Text style={styles.detailLabel}>Role</Text>
                                            <Text style={styles.detailValue}>
                                                {userDetails.userData?.data?.Role || 'N/A'}
                                            </Text>
                                        </View>
                                        <View style={styles.detailItem}>
                                            <Text style={styles.detailLabel}>Style</Text>
                                            <Text style={styles.detailValue}>
                                                {userDetails.userData?.data?.Style || 'N/A'}
                                            </Text>
                                        </View>
                                    </View>
                                    <View style={styles.detailsRow}>
                                        <View style={styles.detailItem}>
                                            <Text style={styles.detailLabel}>Region</Text>
                                            <Text style={styles.detailValue}>
                                                {userDetails.userData?.data?.Region || 'N/A'}
                                            </Text>
                                        </View>
                                        <View style={styles.detailItem}>
                                            <Text style={styles.detailLabel}>HQ</Text>
                                            <Text style={styles.detailValue}>
                                                {userDetails.userData?.data?.HQ || 'N/A'}
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                                
                                <View style={styles.detailsSection}>
                                    <Text style={styles.sectionTitle}>Player Stats</Text>
                                    <View style={styles.statsGrid}>
                                        <View style={styles.statCard}>
                                            <Text style={styles.statCardValue}>{formatStat(userDetails.userData?.data?.TotalMatches)}</Text>
                                            <Text style={styles.statCardLabel}>Matches</Text>
                                        </View>
                                        <View style={styles.statCard}>
                                            <Text style={styles.statCardValue}>{formatStat(userDetails.userData?.data?.BestScore)}</Text>
                                            <Text style={styles.statCardLabel}>Best Score</Text>
                                        </View>
                                        <View style={styles.statCard}>
                                            <Text style={styles.statCardValue}>{formatStat(userDetails.userData?.data?.WicketCount)}</Text>
                                            <Text style={styles.statCardLabel}>Wickets</Text>
                                        </View>
                                        <View style={styles.statCard}>
                                            <Text style={styles.statCardValue}>{formatStat(userDetails.userData?.data?.TotalSixes)}</Text>
                                            <Text style={styles.statCardLabel}>Sixes</Text>
                                        </View>
                                        <View style={styles.statCard}>
                                            <Text style={styles.statCardValue}>{formatStat(userDetails.userData?.data?.TotalFours)}</Text>
                                            <Text style={styles.statCardLabel}>Fours</Text>
                                        </View>
                                        <View style={styles.statCard}>
                                            <Text style={styles.statCardValue}>{formatStat(userDetails.userData?.data?.totalOverBowled)}</Text>
                                            <Text style={styles.statCardLabel}>Overs</Text>
                                        </View>
                                    </View>
                                </View>
                            </ScrollView>
                            
                            <View style={styles.userDetailsFooter}>
                                <TouchableOpacity 
                                    style={[
                                        styles.detailsActionButton,
                                        userDetails.status !== 'online' && styles.disabledButton
                                    ]}
                                    onPress={() => {
                                        setShowUserDetails(false);
                                        setSelectedUser(userDetails);
                                        setShowChallengeModal(true);
                                    }}
                                    disabled={userDetails.status !== 'online'}
                                >
                                    <Text style={styles.detailsActionButtonText}>
                                        {userDetails.status === 'online' ? 'Challenge Player' : 'Player Unavailable'}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                </View>
            </Modal>

            {/* Cricket Challenge Modal - Simplified */}
            <Modal
                visible={showChallengeModal}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowChallengeModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.challengeModal}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>
                                Challenge {selectedUser?.userData?.Name || selectedUser?.userData?.UserName}
                            </Text>
                            <Text style={styles.modalSubtitle}>Cricket Match</Text>
                        </View>
                        
                        <ScrollView style={styles.modalBody}>
                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Message</Text>
                                <TextInput
                                    style={styles.messageInput}
                                    value={challengeMessage}
                                    onChangeText={setChallengeMessage}
                                    placeholder="Add a message..."
                                    placeholderTextColor="#7a8ca5"
                                    maxLength={100}
                                    multiline
                                />
                            </View>
                            
                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Match Settings</Text>
                                <View style={styles.settingsRow}>
                                    <View style={styles.settingItem}>
                                        <Text style={styles.settingLabel}>Overs</Text>
                                        <View style={styles.oversContainer}>
                                            {['3', '5', '10', '20'].map((over) => (
                                                <TouchableOpacity
                                                    key={over}
                                                    style={[
                                                        styles.overButton,
                                                        overs === over && styles.overButtonActive
                                                    ]}
                                                    onPress={() => setOvers(over)}
                                                >
                                                    <Text style={[
                                                        styles.overButtonText,
                                                        overs === over && styles.overButtonTextActive
                                                    ]}>
                                                        {over}
                                                    </Text>
                                                </TouchableOpacity>
                                            ))}
                                        </View>
                                    </View>
                                </View>
                                <View style={styles.settingsRow}>
                                    <View style={styles.settingItem}>
                                        <Text style={styles.settingLabel}>Difficulty</Text>
                                        <View style={styles.difficultyContainer}>
                                            {[
                                                { value: 'easy', label: 'Easy' },
                                                { value: 'intermediate', label: 'Medium' },
                                                { value: 'hard', label: 'Hard' }
                                            ].map((diff) => (
                                                <TouchableOpacity
                                                    key={diff.value}
                                                    style={[
                                                        styles.difficultyButton,
                                                        difficulty === diff.value && styles.difficultyButtonActive
                                                    ]}
                                                    onPress={() => setDifficulty(diff.value)}
                                                >
                                                    <Text style={[
                                                        styles.difficultyButtonText,
                                                        difficulty === diff.value && styles.difficultyButtonTextActive
                                                    ]}>
                                                        {diff.label}
                                                    </Text>
                                                </TouchableOpacity>
                                            ))}
                                        </View>
                                    </View>
                                </View>
                            </View>
                        </ScrollView>
                        
                        <View style={styles.modalFooter}>
                            <TouchableOpacity 
                                style={styles.cancelButton}
                                onPress={() => setShowChallengeModal(false)}
                            >
                                <Text style={styles.cancelButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                                style={styles.sendButton}
                                onPress={handleSendChallenge}
                            >
                                <Text style={styles.sendButtonText}>Send Challenge</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </LinearGradient>
    </ScrollView>
    );
}


const styles = StyleSheet.create({
   tooltipAnchor: {
        width: '100%',
        backgroundColor: 'transparent',
        zIndex: 10,
    },
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#fff',
        marginRight: 10,
    },
    userCount: {
        fontSize: 16,
        color: '#7a8ca5',
    },
    refreshButton: {
        backgroundColor: '#1a3a6a',
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    currentUserCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        marginHorizontal: 20,
        marginTop: 10,
        borderRadius: 50,
        
    },
    currentUserAvatar: {
        width: 60,
        height: 60,
        borderRadius: 30,
        borderWidth: 2,
        borderColor: '#fff',
    },
    currentUserInfo: {
        marginHorizontal: 15,
        flex: 1,
    },
    currentUserName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#fff',
    },
    statusContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    statusDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        marginRight: 5,
    },
    statusText: {
        fontSize: 14,
        color: '#b3c5e5',
    },
    userTeam: {
        fontSize: 12,
        color: '#7a8ca5',
    },
    pendingChallengesContainer: {
        paddingHorizontal: 20,
        marginTop: 20,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 15,
    },
    challengeCard: {
        borderRadius: 12,
        padding: 15,
        marginRight: 15,
        width: 280,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
    },
    challengeHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    challengeAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 10,
    },
    challengerName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#fff',
    },
    challengeSource: {
        fontSize: 10,
        color: '#7a8ca5',
        fontStyle: 'italic',
        marginTop: 2,
    },
    challengeGameType: {
        fontSize: 14,
        color: '#b3c5e5',
        marginBottom: 5,
    },
    challengeMessage: {
        fontSize: 14,
        color: '#7a8ca5',
        fontStyle: 'italic',
        marginBottom: 15,
    },
    challengeButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    acceptButton: {
        backgroundColor: '#4CAF50',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 6,
        flex: 1,
        marginRight: 10,
        alignItems: 'center',
    },
    declineButton: {
        backgroundColor: '#F44336',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 6,
        flex: 1,
        alignItems: 'center',
    },
    buttonText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    usersList: {
        flex: 1,
        paddingHorizontal: 20,
        marginTop: 10,
    },
    emptyState: {
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 50,
    },
    emptyStateText: {
        color: '#7a8ca5',
        fontSize: 16,
        marginTop: 15,
        marginBottom: 20,
    },
    refreshBtn: {
        backgroundColor: '#1a3a6a',
        paddingVertical: 12,
        paddingHorizontal: 25,
        borderRadius: 6,
    },
    refreshBtnText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    userCard: {
        flexDirection: 'row',
        backgroundColor: 'rgba(26, 58, 106, 0.6)',
        borderRadius: 12,
        marginBottom: 12,
        position: 'relative',
        alignItems: 'center',
    },
    onlinStatus: {
        flexDirection: "row",
        alignItems: "center",
        gap: 2,
        backgroundColor: "rgba(0, 0, 0, 0.3)",
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 12,
        zIndex: 10,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 5,
        paddingHorizontal: 15,
        backgroundColor: "#3b3b7675",
        borderRadius: 12,
    },
    logo: {
        width: 20,
        height: 20,
        backgroundColor: "transparent",
    },
    info: {
        flex: 1,
    },
    name: {
        fontSize: 16,
        fontWeight: "600",
        color: "#FFD700",
    },
    sub: {
        fontSize: 11,
        color: "#ccc",
    },
    stats: {
        flexDirection: "row",
        gap: 25,
    },
    stat: {
        fontSize: 10,
        fontWeight: "500",
        color: "#fff",
    },
    userCardLeft: {
        position: 'relative',
    },
    userAvatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        borderWidth: 2,
        borderColor: '#4a6485',
    },
    userStatusIndicator: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#002147',
        width: 18,
        height: 18,
        borderRadius: 9,
        justifyContent: 'center',
        alignItems: 'center',
    },
    userStatusDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
    },
    userCardMiddle: {
        flex: 1,
        marginLeft: 15,
    },
    userCardName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#fff',
    },
    userCardTeam: {
        fontSize: 12,
        color: '#7a8ca5',
        marginTop: 2,
    },
    userStatsRow: {
        flexDirection: 'row',
        marginTop: 8,
    },
    statItem: {
        marginRight: 15,
    },
    statValue: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#fff',
    },
    statLabel: {
        fontSize: 10,
        color: '#7a8ca5',
        marginTop: 2,
    },
    userCardRight: {
        marginLeft: 10,
    },
    availabilityIndicator: {
        width: 12,
        height: 12,
        borderRadius: 6,
    },
    disabledButton: {
        backgroundColor: '#7a8ca5',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    userDetailsModal: {
        backgroundColor: '#1a3a6a',
        borderRadius: 16,
        width: '90%',
        maxHeight: '80%',
        overflow: 'hidden',
    },
    modalCloseButton: {
        position: 'absolute',
        top: 15,
        right: 15,
        zIndex: 1,
        backgroundColor: 'rgba(0, 33, 71, 0.5)',
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
    },
    userDetailsHeader: {
        alignItems: 'center',
        paddingTop: 30,
        paddingBottom: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#2a4a7a',
    },
    detailsAvatar: {
        width: 100,
        height: 100,
        borderRadius: 50,
        borderWidth: 3,
        borderColor: '#4a6485',
    },
    detailsName: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#fff',
        marginTop: 15,
    },
    detailsTeam: {
        fontSize: 16,
        color: '#b3c5e5',
        marginTop: 5,
    },
    detailsStatus: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
        backgroundColor: 'rgba(0, 33, 71, 0.5)',
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 20,
    },
    detailsStatusDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        marginRight: 6,
    },
    detailsStatusText: {
        fontSize: 14,
        color: '#fff',
    },
    userDetailsBody: {
        padding: 20,
    },
    detailsSection: {
        marginBottom: 25,
    },
    detailsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 15,
    },
    detailItem: {
        flex: 1,
        marginRight: 10,
    },
    detailLabel: {
        fontSize: 12,
        color: '#7a8ca5',
        marginBottom: 5,
    },
    detailValue: {
        fontSize: 16,
        color: '#fff',
        fontWeight: 'bold',
    },
    statsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginTop: 10,
    },
    statCard: {
        width: '48%',
        backgroundColor: 'rgba(0, 33, 71, 0.5)',
        borderRadius: 8,
        padding: 15,
        marginBottom: 10,
        alignItems: 'center',
    },
    statCardValue: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
    },
    statCardLabel: {
        fontSize: 12,
        color: '#7a8ca5',
        marginTop: 5,
    },
    userDetailsFooter: {
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: '#2a4a7a',
    },
    detailsActionButton: {
        backgroundColor: '#4CAF50',
        paddingVertical: 15,
        borderRadius: 8,
        alignItems: 'center',
    },
    detailsActionButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    challengeModal: {
        backgroundColor: '#1a3a6a',
        borderRadius: 16,
        width: '90%',
        maxHeight: '70%',
        overflow: 'hidden',
    },
    modalHeader: {
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#2a4a7a',
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#fff',
        textAlign: 'center',
    },
    modalSubtitle: {
        fontSize: 16,
        color: '#b3c5e5',
        marginTop: 5,
        textAlign: 'center',
    },
    modalBody: {
        padding: 20,
    },
    formGroup: {
        marginBottom: 20,
    },
    formLabel: {
        fontSize: 14,
        color: '#b3c5e5',
        marginBottom: 10,
        fontWeight: 'bold',
    },
    messageInput: {
        backgroundColor: 'rgba(0, 33, 71, 0.5)',
        borderRadius: 8,
        padding: 15,
        color: '#fff',
        minHeight: 100,
        textAlignVertical: 'top',
        borderWidth: 1,
        borderColor: '#4a6485',
    },
    settingsRow: {
        marginBottom: 15,
    },
    settingItem: {
        width: '100%',
    },
    settingLabel: {
        fontSize: 14,
        color: '#b3c5e5',
        marginBottom: 10,
        fontWeight: 'bold',
    },
    oversContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    overButton: {
        backgroundColor: 'rgba(0, 33, 71, 0.5)',
        borderRadius: 8,
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderWidth: 1,
        borderColor: '#4a6485',
        flex: 1,
        marginHorizontal: 2,
        alignItems: 'center',
    },
    overButtonActive: {
        backgroundColor: '#4a6485',
        borderColor: '#fff',
    },
    overButtonText: {
        color: '#7a8ca5',
        fontWeight: 'bold',
    },
    overButtonTextActive: {
        color: '#fff',
    },
    difficultyContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    difficultyButton: {
        backgroundColor: 'rgba(0, 33, 71, 0.5)',
        borderRadius: 8,
        paddingVertical: 12,
        paddingHorizontal: 15,
        borderWidth: 1,
        borderColor: '#4a6485',
        flex: 1,
        marginHorizontal: 2,
        alignItems: 'center',
    },
    difficultyButtonActive: {
        backgroundColor: '#4a6485',
        borderColor: '#fff',
    },
    difficultyButtonText: {
        color: '#7a8ca5',
        fontWeight: 'bold',
        fontSize: 12,
    },
    difficultyButtonTextActive: {
        color: '#fff',
    },
    modalFooter: {
        flexDirection: 'row',
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: '#2a4a7a',
    },
    cancelButton: {
        backgroundColor: 'rgba(0, 33, 71, 0.5)',
        paddingVertical: 15,
        borderRadius: 8,
        flex: 1,
        marginRight: 10,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#4a6485',
    },
    cancelButtonText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    sendButton: {
        backgroundColor: '#4CAF50',
        paddingVertical: 15,
        borderRadius: 8,
        flex: 1,
        alignItems: 'center',
    },
    sendButtonText: {
        color: '#fff',
        fontWeight: 'bold',
    },
     inAppNotification: {
        position: 'absolute',
        top: 50,
        left: 20,
        right: 20,
        zIndex: 1000,
        elevation: 10,
        borderRadius: 12,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    notificationContent: {
        padding: 16,
    },
    notificationHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    notificationAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 12,
    },
    notificationText: {
        flex: 1,
    },
    notificationTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#fff',
    },
    notificationSubtitle: {
        fontSize: 14,
        color: '#e8f5e8',
        marginTop: 2,
    },
    notificationClose: {
        padding: 4,
    },
    notificationActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 8,
    },
    notificationDecline: {
        flex: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 8,
        marginRight: 8,
        alignItems: 'center',
    },
    notificationAccept: {
        flex: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 8,
        alignItems: 'center',
    },
    notificationButtonText: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#fff',
    },
gradientBorder: {
  borderRadius: 50,
  borderWidth: 1,
  borderColor: 'rgba(255,255,255,0.2)',
  overflow: 'hidden',
},
gradientTopLeft: {
  position: 'absolute',
  top: 0,
  left: 0,
  width: '20%',
  height: responsiveSize(2),
  borderTopLeftRadius: 50,
},
gradientBottomRight: {
  position: 'absolute',
  bottom: 0,
  right: 0,
  width: '20%',
  height: responsiveSize(2),
  borderBottomRightRadius: 50,
},
gradientBottomLeft: {
  position: 'absolute',
  bottom: 0,
  left: 0,
  width: '20%',
  height: responsiveSize(2),
  borderBottomLeftRadius: 50,
},
gradientTopRight: {
  position: 'absolute',
  top: 0,
  right: 0,
  width: '20%',
  height: responsiveSize(2),
  borderTopRightRadius: 50,
},
gradientLeftTop: {
  position: 'absolute',
  top: 0,
  left: 0,
  width: responsiveSize(2),
  height: '50%',
  borderTopLeftRadius: 50,
  borderBottomLeftRadius: 50,
},
gradientRightTop: {
  position: 'absolute',
  top: 0,
  right: 0,
  width: responsiveSize(2),
  height: '50%',
  borderTopRightRadius: 50,
  borderBottomRightRadius: 50,
},
});