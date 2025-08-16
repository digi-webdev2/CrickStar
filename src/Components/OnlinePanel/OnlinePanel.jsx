import React, { useState, useEffect } from 'react';
import { View, Text, Image, TouchableOpacity, ScrollView, Modal, TextInput, StyleSheet, ActivityIndicator, Animated } from 'react-native';
import { useOnlineStatus } from "../../Utility/OnlineStatusContext";

export default function OnlinePanel() {
    const { 
        onlineUsers, 
        currentUser, 
        isUserOnline, 
        appState, 
        sendChallenge, 
        fetchOnlineUsers,
        socket 
    } = useOnlineStatus();

    const [selectedGameType, setSelectedGameType] = useState('cricket');
    const [challengeMessage, setChallengeMessage] = useState('Want to play a game?');
    const [showChallengeModal, setShowChallengeModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [pendingChallenges, setPendingChallenges] = useState([]);
    const [filterStatus, setFilterStatus] = useState('all'); // all, online, away, busy
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [spinValue] = useState(new Animated.Value(0));

    // Animation for refresh button
    const spin = spinValue.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '360deg']
    });

    const startSpin = () => {
        spinValue.setValue(0);
        Animated.timing(spinValue, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true
        }).start();
    };

    // Listen for challenge-related socket events
    useEffect(() => {
        if (!socket) return;

        // Handle incoming challenges
        socket.on('challenge-received', (challengeData) => {
            setPendingChallenges(prev => [...prev, challengeData]);
            // Show notification or popup
            alert(`Challenge received from ${challengeData.challenger.name}!`);
        });

        // Handle challenge responses
        socket.on('challenge-accepted', (data) => {
            alert(`${data.acceptedBy.name} accepted your challenge!`);
            // Redirect to game or show game setup
        });

        socket.on('challenge-declined', (data) => {
            alert(`${data.declinedBy.name} declined your challenge.`);
        });

        socket.on('challenge-sent', (response) => {
            if (response.status === 'delivered') {
                alert('Challenge sent successfully!');
            } else if (response.status === 'user-offline') {
                alert('User is currently offline.');
            }
        });

        return () => {
            socket.off('challenge-received');
            socket.off('challenge-accepted');
            socket.off('challenge-declined');
            socket.off('challenge-sent');
        };
    }, [socket]);

    // Filter users based on selected filter
    const filteredUsers = onlineUsers.filter(user => {
        if (filterStatus === 'all') return true;
        return user.status === filterStatus;
    }).filter(user => 
        // Exclude current user
        user.userId !== (currentUser?.objectId || currentUser?._id)
    );

    // Handle challenge send
    const handleSendChallenge = () => {
        if (!selectedUser) return;

        const challengeData = {
            gameType: selectedGameType,
            message: challengeMessage,
            gameSettings: {
                overs: selectedGameType === 'cricket' ? 5 : undefined,
                difficulty: 'intermediate',
                venue: 'Default Stadium'
            }
        };

        sendChallenge(selectedUser.userId, challengeData);
        setShowChallengeModal(false);
        setChallengeMessage('Want to play a game?');
    };

    // Handle challenge response
    const handleChallengeResponse = (challengeId, response, challengerId) => {
        socket.emit(`${response}-challenge`, { challengeId, challengerId });
        setPendingChallenges(prev => 
            prev.filter(challenge => challenge.challengeId !== challengeId)
        );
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

    // Get status color
    const getStatusColor = (status) => {
        switch (status) {
            case 'online': return '#4CAF50';
            case 'away': return '#FF9800';
            case 'busy': return '#F44336';
            default: return '#9E9E9E';
        }
    };

    // Get status icon
    const getStatusIcon = (status) => {
        switch (status) {
            case 'online': return '🟢';
            case 'away': return '🟡';
            case 'busy': return '🔴';
            default: return '⚫';
        }
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.panelHeader}>
                <View style={styles.headerTitle}>
                    <Text style={styles.headerTitleText}>Online Players</Text>
                    <Text style={styles.userCount}>({filteredUsers.length} online)</Text>
                </View>
                
                <View style={styles.headerActions}>
                    <TouchableOpacity 
                        style={[styles.refreshBtn, isRefreshing && styles.refreshing]}
                        onPress={handleRefresh}
                        disabled={isRefreshing}
                    >
                        {isRefreshing ? (
                            <Animated.View style={{ transform: [{ rotate: spin }] }}>
                                <Text>🔄</Text>
                            </Animated.View>
                        ) : (
                            <Text>🔄</Text>
                        )}
                        <Text style={styles.refreshBtnText}>
                            {isRefreshing ? 'Refreshing...' : 'Refresh'}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Current User Status */}
            {currentUser && (
                <View style={styles.currentUserStatus}>
                    <View style={styles.userInfo}>
                        <Image 
                            source={{ uri: currentUser.avatar || '/default-avatar.png' }} 
                            style={[styles.avatar, styles.smallAvatar]}
                        />
                        <View style={styles.userDetails}>
                            <Text style={styles.userName}>{currentUser.name}</Text>
                            <View style={styles.statusIndicator}>
                                <View 
                                    style={[styles.statusDot, { backgroundColor: getStatusColor(isUserOnline ? 'online' : 'offline') }]}
                                ></View>
                                <Text style={styles.statusText}>
                                    {isUserOnline ? 'Online' : 'Offline'} 
                                    {appState !== 'active' && ` (${appState})`}
                                </Text>
                            </View>
                        </View>
                    </View>
                </View>
            )}

            {/* Pending Challenges */}
            {pendingChallenges.length > 0 && (
                <View style={styles.pendingChallenges}>
                    <Text style={styles.pendingChallengesTitle}>Pending Challenges</Text>
                    {pendingChallenges.map(challenge => (
                        <View key={challenge.challengeId} style={styles.challengeItem}>
                            <View style={styles.challengeInfo}>
                                <Image 
                                    source={{ uri: challenge.challenger.userData.avatar || '/default-avatar.png' }}
                                    style={[styles.avatar, styles.smallAvatar]}
                                />
                                <View style={styles.challengeDetails}>
                                    <Text style={styles.challengerName}>
                                        {challenge.challenger.userData.name}
                                    </Text>
                                    <Text style={styles.gameType}>{challenge.challengeData.gameType}</Text>
                                    <Text style={styles.challengeMessage}>
                                        "{challenge.challengeData.message}"
                                    </Text>
                                </View>
                            </View>
                            <View style={styles.challengeActions}>
                                <TouchableOpacity 
                                    style={styles.acceptBtn}
                                    onPress={() => handleChallengeResponse(
                                        challenge.challengeId, 
                                        'accept', 
                                        challenge.challenger.userId
                                    )}
                                >
                                    <Text style={styles.challengeBtnText}>✅ Accept</Text>
                                </TouchableOpacity>
                                <TouchableOpacity 
                                    style={styles.declineBtn}
                                    onPress={() => handleChallengeResponse(
                                        challenge.challengeId, 
                                        'decline', 
                                        challenge.challenger.userId
                                    )}
                                >
                                    <Text style={styles.challengeBtnText}>❌ Decline</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    ))}
                </View>
            )}

            {/* Filter Tabs */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterTabs}>
                <TouchableOpacity 
                    style={[styles.filterTab, filterStatus === 'all' && styles.activeFilterTab]}
                    onPress={() => setFilterStatus('all')}
                >
                    <Text style={styles.filterTabText}>All ({onlineUsers.length})</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                    style={[styles.filterTab, filterStatus === 'online' && styles.activeFilterTab]}
                    onPress={() => setFilterStatus('online')}
                >
                    <Text style={styles.filterTabText}>Online ({onlineUsers.filter(u => u.status === 'online').length})</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                    style={[styles.filterTab, filterStatus === 'away' && styles.activeFilterTab]}
                    onPress={() => setFilterStatus('away')}
                >
                    <Text style={styles.filterTabText}>Away ({onlineUsers.filter(u => u.status === 'away').length})</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                    style={[styles.filterTab, filterStatus === 'busy' && styles.activeFilterTab]}
                    onPress={() => setFilterStatus('busy')}
                >
                    <Text style={styles.filterTabText}>Busy ({onlineUsers.filter(u => u.status === 'busy').length})</Text>
                </TouchableOpacity>
            </ScrollView>

            {/* Online Users List */}
            <ScrollView style={styles.usersList}>
                {filteredUsers.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyStateText}>No users {filterStatus === 'all' ? 'online' : filterStatus} right now</Text>
                        <TouchableOpacity style={styles.refreshBtn} onPress={handleRefresh}>
                            <Text style={styles.refreshBtnText}>Refresh</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    filteredUsers.map(user => (
                        <View key={user.userId} style={styles.userItem}>
                            <View style={styles.userAvatar}>
                                <Image 
                                    source={{ uri: user.userData.avatar || '/default-avatar.png' }}
                                    style={styles.avatar}
                                />
                                <View 
                                    style={[styles.statusIndicator, { backgroundColor: getStatusColor(user.status) }]}
                                >
                                    <Text style={styles.statusIcon}>{getStatusIcon(user.status)}</Text>
                                </View>
                            </View>
                            
                            <View style={styles.userInfoContainer}>
                                <Text style={styles.userName}>{user.userData.name}</Text>
                                <View style={styles.userMeta}>
                                    <Text style={styles.userLevel}>Level {user.userData.level}</Text>
                                    <Text style={styles.userStatus}>{user.status}</Text>
                                    {user.currentActivity && (
                                        <Text style={styles.userActivity}>• {user.currentActivity}</Text>
                                    )}
                                </View>
                                <View style={styles.userStats}>
                                    <Text style={styles.userStat}>🏆 {user.userData.stats?.wins || 0} wins</Text>
                                    <Text style={styles.userStat}>🎯 {user.userData.stats?.totalMatches || 0} games</Text>
                                </View>
                                {user.userData.preferences?.gameTypes && (
                                    <View style={styles.gameTypes}>
                                        {user.userData.preferences.gameTypes.map(game => (
                                            <Text key={game} style={styles.gameTag}>{game}</Text>
                                        ))}
                                    </View>
                                )}
                            </View>
                            
                            <View style={styles.userActions}>
                                {user.isAvailableForChallenge && user.status === 'online' ? (
                                    <TouchableOpacity 
                                        style={styles.challengeBtn}
                                        onPress={() => {
                                            setSelectedUser(user);
                                            setShowChallengeModal(true);
                                        }}
                                    >
                                        <Text style={styles.challengeBtnText}>⚔️ Challenge</Text>
                                    </TouchableOpacity>
                                ) : (
                                    <TouchableOpacity style={[styles.challengeBtn, styles.disabledBtn]} disabled>
                                        <Text style={styles.challengeBtnText}>
                                            {user.status === 'busy' ? 'Busy' : 'Unavailable'}
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>
                    ))
                )}
            </ScrollView>

            {/* Challenge Modal */}
            <Modal
                visible={showChallengeModal}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setShowChallengeModal(false)}
            >
                <TouchableOpacity 
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setShowChallengeModal(false)}
                >
                    <TouchableOpacity 
                        style={styles.challengeModal}
                        activeOpacity={1}
                        onPress={(e) => e.stopPropagation()}
                    >
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Challenge {selectedUser?.userData?.name}</Text>
                            <TouchableOpacity 
                                style={styles.closeBtn}
                                onPress={() => setShowChallengeModal(false)}
                            >
                                <Text style={styles.closeBtnText}>✕</Text>
                            </TouchableOpacity>
                        </View>
                        
                        <View style={styles.modalBody}>
                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Game Type:</Text>
                                <View style={styles.select}>
                                    <TextInput
                                        style={styles.selectInput}
                                        value={selectedGameType}
                                        onChangeText={setSelectedGameType}
                                        editable={false}
                                    />
                                    <View style={styles.selectOptions}>
                                        <TouchableOpacity onPress={() => setSelectedGameType('cricket')}>
                                            <Text style={selectedGameType === 'cricket' ? styles.selectedOption : styles.option}>Cricket</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity onPress={() => setSelectedGameType('football')}>
                                            <Text style={selectedGameType === 'football' ? styles.selectedOption : styles.option}>Football</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity onPress={() => setSelectedGameType('tennis')}>
                                            <Text style={selectedGameType === 'tennis' ? styles.selectedOption : styles.option}>Tennis</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </View>
                            
                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Message:</Text>
                                <TextInput
                                    style={styles.textarea}
                                    value={challengeMessage}
                                    onChangeText={setChallengeMessage}
                                    placeholder="Add a message..."
                                    maxLength={100}
                                    multiline
                                />
                            </View>
                            
                            {selectedGameType === 'cricket' && (
                                <View style={styles.gameSettings}>
                                    <Text style={styles.gameSettingsTitle}>Game Settings</Text>
                                    <View style={styles.formGroup}>
                                        <Text style={styles.formLabel}>Overs:</Text>
                                        <View style={styles.select}>
                                            <TextInput
                                                style={styles.selectInput}
                                                value="5 Overs"
                                                editable={false}
                                            />
                                            <View style={styles.selectOptions}>
                                                <TouchableOpacity>
                                                    <Text style={styles.selectedOption}>5 Overs</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity>
                                                    <Text style={styles.option}>10 Overs</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity>
                                                    <Text style={styles.option}>20 Overs</Text>
                                                </TouchableOpacity>
                                            </View>
                                        </View>
                                    </View>
                                </View>
                            )}
                        </View>
                        
                        <View style={styles.modalFooter}>
                            <TouchableOpacity 
                                style={styles.cancelBtn}
                                onPress={() => setShowChallengeModal(false)}
                            >
                                <Text style={styles.cancelBtnText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                                style={styles.sendBtn}
                                onPress={handleSendChallenge}
                            >
                                <Text style={styles.sendBtnText}>Send Challenge</Text>
                            </TouchableOpacity>
                        </View>
                    </TouchableOpacity>
                </TouchableOpacity>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: '#f5f5f5',
    },
    panelHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
        paddingBottom: 15,
        borderBottomWidth: 2,
        borderBottomColor: '#f0f0f0',
    },
    headerTitle: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    headerTitleText: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
    },
    userCount: {
        backgroundColor: '#4CAF50',
        color: 'white',
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 12,
        fontSize: 12,
        fontWeight: 'bold',
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    refreshBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#2196F3',
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 6,
        gap: 8,
    },
    refreshing: {
        backgroundColor: '#ccc',
    },
    refreshBtnText: {
        color: 'white',
        fontSize: 14,
    },
    currentUserStatus: {
        backgroundColor: '#667eea',
        backgroundImage: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: 15,
        borderRadius: 12,
        marginBottom: 20,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        borderWidth: 2,
        borderColor: '#f0f0f0',
    },
    smallAvatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
    },
    userDetails: {
        flex: 1,
    },
    userName: {
        fontWeight: 'bold',
        fontSize: 16,
        color: 'white',
    },
    statusIndicator: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    statusText: {
        fontSize: 12,
        color: 'white',
        opacity: 0.9,
    },
    statusIcon: {
        fontSize: 8,
    },
    pendingChallenges: {
        backgroundColor: '#fff3cd',
        borderWidth: 1,
        borderColor: '#ffeaa7',
        borderRadius: 8,
        padding: 15,
        marginBottom: 20,
    },
    pendingChallengesTitle: {
        fontSize: 16,
        color: '#856404',
        marginBottom: 15,
        fontWeight: 'bold',
    },
    challengeItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: 'white',
        padding: 12,
        borderRadius: 8,
        marginBottom: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    challengeInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        flex: 1,
    },
    challengeDetails: {
        gap: 2,
    },
    challengerName: {
        fontWeight: 'bold',
        color: '#333',
    },
    gameType: {
        fontSize: 12,
        color: '#666',
        textTransform: 'capitalize',
    },
    challengeMessage: {
        fontSize: 12,
        color: '#888',
        fontStyle: 'italic',
    },
    challengeActions: {
        flexDirection: 'row',
        gap: 8,
    },
    acceptBtn: {
        backgroundColor: '#4CAF50',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 4,
    },
    declineBtn: {
        backgroundColor: '#f44336',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 4,
    },
    challengeBtnText: {
        color: 'white',
        fontSize: 12,
        fontWeight: 'bold',
    },
    filterTabs: {
        backgroundColor: '#f5f5f5',
        borderRadius: 8,
        padding: 4,
        marginBottom: 20,
    },
    filterTab: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 6,
    },
    activeFilterTab: {
        backgroundColor: 'white',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    filterTabText: {
        fontSize: 14,
    },
    usersList: {
        flex: 1,
    },
    userItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'white',
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
        borderWidth: 2,
        borderColor: 'transparent',
    },
    userAvatar: {
        position: 'relative',
        marginRight: 16,
    },
    userInfoContainer: {
        flex: 1,
        gap: 4,
    },
    userMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        fontSize: 12,
        color: '#666',
    },
    userLevel: {
        backgroundColor: '#e3f2fd',
        color: '#1976d2',
        paddingVertical: 2,
        paddingHorizontal: 6,
        borderRadius: 4,
        fontWeight: 'bold',
        fontSize: 12,
    },
    userStatus: {
        textTransform: 'capitalize',
        fontSize: 12,
        color: '#666',
    },
    userActivity: {
        color: '#888',
        fontSize: 12,
    },
    userStats: {
        flexDirection: 'row',
        gap: 12,
        fontSize: 12,
        color: '#666',
    },
    userStat: {
        fontSize: 12,
        color: '#666',
    },
    gameTypes: {
        flexDirection: 'row',
        gap: 4,
        marginTop: 4,
        flexWrap: 'wrap',
    },
    gameTag: {
        backgroundColor: '#f0f0f0',
        color: '#666',
        paddingVertical: 2,
        paddingHorizontal: 6,
        borderRadius: 4,
        fontSize: 10,
        textTransform: 'capitalize',
    },
    userActions: {
        marginLeft: 16,
    },
    challengeBtn: {
        backgroundColor: '#ff6b6b',
        backgroundImage: 'linear-gradient(135deg, #ff6b6b, #ffa500)',
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 6,
    },
    disabledBtn: {
        backgroundColor: '#ccc',
    },
    challengeBtnText: {
        color: 'white',
        fontSize: 14,
        fontWeight: 'bold',
    },
    emptyState: {
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 40,
        paddingHorizontal: 20,
    },
    emptyStateText: {
        color: '#666',
        fontSize: 16,
        marginBottom: 16,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    challengeModal: {
        backgroundColor: 'white',
        borderRadius: 12,
        width: '90%',
        maxWidth: 500,
        maxHeight: '80%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    modalTitle: {
        fontSize: 18,
        color: '#333',
        fontWeight: 'bold',
    },
    closeBtn: {
        width: 30,
        height: 30,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeBtnText: {
        fontSize: 20,
        color: '#666',
    },
    modalBody: {
        padding: 20,
    },
    formGroup: {
        marginBottom: 16,
    },
    formLabel: {
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 6,
    },
    select: {
        borderWidth: 2,
        borderColor: '#f0f0f0',
        borderRadius: 6,
    },
    selectInput: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        fontSize: 14,
    },
    selectOptions: {
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
    },
    option: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        fontSize: 14,
    },
    selectedOption: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        fontSize: 14,
        backgroundColor: '#e3f2fd',
        color: '#2196F3',
    },
    textarea: {
        borderWidth: 2,
        borderColor: '#f0f0f0',
        borderRadius: 6,
        padding: 12,
        fontSize: 14,
        minHeight: 60,
        textAlignVertical: 'top',
    },
    gameSettings: {
        backgroundColor: '#f8f9fa',
        padding: 16,
        borderRadius: 8,
        marginTop: 16,
    },
    gameSettingsTitle: {
        color: '#333',
        fontSize: 14,
        marginBottom: 12,
        fontWeight: 'bold',
    },
    modalFooter: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 12,
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
    },
    cancelBtn: {
        backgroundColor: '#f5f5f5',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 6,
    },
    cancelBtnText: {
        color: '#666',
        fontSize: 14,
        fontWeight: 'bold',
    },
    sendBtn: {
        backgroundColor: '#4CAF50',
        backgroundImage: 'linear-gradient(135deg, #4CAF50, #45a049)',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 6,
    },
    sendBtnText: {
        color: 'white',
        fontSize: 14,
        fontWeight: 'bold',
    },
});