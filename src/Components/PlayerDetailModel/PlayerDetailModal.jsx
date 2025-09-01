import React, { useEffect, useMemo } from 'react';
import { View, Text, Modal, TouchableOpacity, Image, Alert, StyleSheet } from 'react-native';
import {Picker} from "@react-native-picker/picker"
import Icon from 'react-native-vector-icons/MaterialIcons';
import axios from 'axios';

const PlayerDetailModal = ({
  player,
  setSelectedPlayer,
  visible,
  onClose,
  selectedCategory,
  setSelectedCategory,
  playerRanking,
  setPlayerRanking,
  activeStatTab,
  setActiveStatTab,
  overAllRank,
  setOverAllRank,
  overAllBattingRank,
  setOverAllBattingRank,
  wicketRankingList = [],
  scoreRankingList = [],
  selectedPlayer,
  questionAvailable,
  handleModalClose,
  handleSelectOpponent,
  handleCreateRoom,
  navigation,
  profileUrls = {},
  setShowQuestionWarningModal // Make sure this is passed from parent
}) => {
  const { economy, average } = calculateBowlerStats(player || {});

  // Get unique categories
  const categories = useMemo(() => {
    if (!player?.Questions) return [];
    const uniqueSet = new Set(player.Questions.map(q => q.category));
    return Array.from(uniqueSet);
  }, [player]);

  const handleCategoryChange = async (category) => {
    setSelectedCategory(category);

    if (!category) {
      setPlayerRanking('-');
      return;
    }

    try {
      const response = await axios.post(
        `http://192.168.1.21:7700/api/bowlerCategoryRank`,
        {
          playerName: player?.Name,
          category,
        },
      );

      if (response?.data) {
        setPlayerRanking(response.data.rank);
        console.log("Got player's category wicket ranking", response.data);
      }
    } catch (error) {
      console.log('Error getting category wicket ranking', error.message);
      // Fallback to local calculation if API fails
      const categoryQuestions = player.Questions.filter(
        q => q.category === category,
      );
      const totalPoints = categoryQuestions.reduce((sum, q) => {
        return sum + parseInt(q.Points || 0, 10);
      }, 0);
      setPlayerRanking(totalPoints);
    }
  };

  // Calculate strike rate
  const calculateStrikeRate = (playerData) => {
    if (!playerData?.totalBallsFaced || playerData.totalBallsFaced === 0) return '0.00';
    const strikeRate = (playerData.BestScore / playerData.totalBallsFaced) * 100;
    return strikeRate.toFixed(2);
  };

  // Initialize category ranking when player or category changes
  useEffect(() => {
    if (player?.Name && selectedCategory) {
      handleCategoryChange(selectedCategory);
    }
  }, [player, selectedCategory]);

  // Set initial category if none selected
  useEffect(() => {
    if (visible && player?.Questions?.length > 0 && !selectedCategory) {
      setSelectedCategory(player.Questions[0]?.category);
    }
  }, [visible, player]);

  // Update overall rankings
  useEffect(() => {
    if (visible && player?.Name) {
      // Wicket Ranking
      const wicketIndex = wicketRankingList.findIndex(
        user => user.Name === player.Name,
      );
      setOverAllRank(wicketIndex !== -1 ? wicketIndex + 1 : null);

      // Score Ranking
      const scoreIndex = scoreRankingList.findIndex(
        user => user.Name === player.Name,
      );
      setOverAllBattingRank(scoreIndex !== -1 ? scoreIndex + 1 : null);
    }
  }, [visible, wicketRankingList, scoreRankingList, player]);

  if (!player) return null;

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.detailModalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Player Statistics</Text>
            <TouchableOpacity onPress={onClose}>
              <Icon name="close" size={24} color="#F26F21" />
            </TouchableOpacity>
          </View>

          {/* Player Info */}
          <View style={styles.playerProfileSection}>
            {player.profileImgKey ? (
              <Image
                source={{
                  uri: profileUrls[player._id] || 'https://via.placeholder.com/40',
                }}
                style={styles.playerAvatarLarge}
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Icon name="person" size={40} color="white" />
              </View>
            )}
            <View style={styles.playerInfo}>
              <Text style={styles.playerName}>{player.Name}</Text>
              <Text style={styles.playerTeam}>
                {player.TeamName || 'No Team'}
              </Text>
            </View>
          </View>

          {/* Category Rank Row */}
          {categories.length > 0 && (
            <View style={styles.rankRow}>
              <Text style={styles.rankLabel}>Category Rank</Text>
              <Text style={styles.rankValue}>
                {playerRanking !== '-' ? `#${playerRanking}` : '--'}
              </Text>

              <View style={[styles.rankDropdown, {backgroundColor: '#4A399F'}]}>
                <Picker
                  selectedValue={selectedCategory}
                  dropdownIconColor="#fff"
                  style={styles.rankPicker}
                  onValueChange={handleCategoryChange}
                  mode="dropdown"
                >
                  <Picker.Item
                    label="Select Category"
                    value={null}
                    style={styles.pickerItem}
                    color="#fff"
                  />
                  {categories.map((cat, index) => (
                    <Picker.Item
                      key={index}
                      label={cat}
                      value={cat}
                      style={styles.pickerItem}
                      color={selectedCategory === cat ? '#F26F21' : '#fff'}
                    />
                  ))}
                </Picker>
              </View>
            </View>
          )}

          {/* Tabs */}
          <View style={styles.tabsContainer}>
            <TouchableOpacity
              style={[
                styles.tabButton,
                activeStatTab === 'bowler' && styles.activeTab,
              ]}
              onPress={() => setActiveStatTab('bowler')}
            >
              <Text style={[
                styles.tabText,
                activeStatTab === 'bowler' && styles.activeTabText
              ]}>
                Bowler
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.tabButton,
                activeStatTab === 'batsman' && styles.activeTab,
              ]}
              onPress={() => setActiveStatTab('batsman')}
            >
              <Text style={[
                styles.tabText,
                activeStatTab === 'batsman' && styles.activeTabText
              ]}>
                Batsman
              </Text>
            </TouchableOpacity>
          </View>

          {/* Stats Table */}
          {activeStatTab === 'bowler' ? (
            <View style={styles.statsContainer}>
              <StatRow label="Wickets Taken" value={player.WicketCount || '0'} />
              <StatRow label="Economy Rate" value={economy} />
              <StatRow label="Bowling Average" value={average} />
              <StatRow label="Total Overs" value={player.totalOverBowled || '0'} />
              <StatRow label="Runs Conceded" value={player.totalRunGiven || '0'} />
              <StatRow label="Overall Rank" value={overAllRank || '--'} />
            </View>
          ) : (
            <View style={styles.statsContainer}>
              <StatRow label="Total Score" value={player.TotalScore || '0'} />
              <StatRow label="Total Sixes" value={player.TotalSixes || '0'} />
              <StatRow label="Total Fours" value={player.TotalFours || '0'} />
              <StatRow label="Best Score" value={player.BestScore || '0'} />
              <StatRow label="Strike Rate" value={calculateStrikeRate(player)} />
              <StatRow label="Overall Rank" value={overAllBattingRank || '--'} />
            </View>
          )}

          {/* Start Button */}
          <TouchableOpacity
            style={[styles.startButton, !selectedPlayer && styles.disabledButton]}
            activeOpacity={0.7}
            disabled={!selectedPlayer}
            onPress={() => {
              if (!questionAvailable) {
                setShowQuestionWarningModal(true);
              } else if (selectedPlayer?.Questions?.length < 6) {
                Alert.alert(
                  'Error',
                  'Selected player must have at least 6 questions',
                );
              } else {
                handleSelectOpponent(selectedPlayer);
                const filteredQuestions = selectedCategory
                  ? selectedPlayer.Questions.filter(
                      q => q.category?.toLowerCase().trim() === 
                        selectedCategory.toLowerCase().trim()
                    ).slice(0, 6)
                  : selectedPlayer.Questions.slice(0, 6);
                
                handleCreateRoom(selectedPlayer);
                setTimeout(() => {
                  navigation.navigate('GamePage', {
                    questions: filteredQuestions,
                    opponent: selectedPlayer,
                  });
                }, 500);
              }
            }}
          >
            <Text style={styles.startButtonText}>START BATTING</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

// Helper component for stat rows
const StatRow = ({ label, value }) => (
  <>
    <View style={styles.statRow}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
    <View style={styles.divider} />
  </>
);

// Helper function for bowler stats
const calculateBowlerStats = (player) => {
  if (!player || !player.totalOverBowled || player.totalOverBowled === 0) {
    return { economy: '0.00', average: '0.00' };
  }
  
  const economy = (player.totalRunGiven / player.totalOverBowled).toFixed(2);
  const average = player.WicketCount 
    ? (player.totalRunGiven / player.WicketCount).toFixed(2) 
    : '0.00';
  
  return { economy, average };
};

// Styles
const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 20,
  },
  detailModalContent: {
    backgroundColor: '#012e61ff',
    borderRadius: 10,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  playerProfileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  playerAvatarLarge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 15,
  },
  avatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  playerTeam: {
    fontSize: 14,
    color: 'orange',
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  rankLabel: {
    fontSize: 16,
    marginRight: 10,
    color: '#fff',
  },
  rankValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F26F21',
    marginRight: 10,
  },
  rankDropdown: {
    flex: 1,
    borderRadius: 5,
    height: 40,
    justifyContent: 'center',
  },
  rankPicker: {
    color: 'white',
  },
  pickerItem: {
    fontSize: 14,
  },
    tabsContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#878181ff',
    marginBottom: 20,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#F26F21',
  },
  tabText: {
    fontSize: 16,
    color: '#666',
  },
  activeTabText: {
    color: '#F26F21',
    fontWeight: 'bold',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    width: '48%',
    backgroundColor: '#FFFFFF10',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    alignItems: 'center',
  },
  statCardLabel: {
    color: '#F26F21',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  statCardValue: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  statsContainer: {
    backgroundColor: '#2D3A6E',
    borderRadius: 10,
    padding: 15,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  statLabel: {
    color: '#A0A8C0',
    fontSize: 12,
    fontWeight: '500',
  },
  statValue: {
    color: 'white',
    fontSize: 14,
    // fontWeight: 'bold',
  },
  divider: {
    height: 1,
    backgroundColor: '#3A476E',
    marginVertical: 2,
  },
  dividerLight: {
    height: 1,
    backgroundColor: '#eee',
  },
  startButton: {
    backgroundColor: '#F26F21',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20,
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  startButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  }
});

export default PlayerDetailModal;