import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  FlatList,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Keyboard,
  Dimensions,
  Pressable,
  ActivityIndicator,
  Image,
  Alert,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import React, {useEffect, useState, useMemo, useRef} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/MaterialIcons';
import axios from 'axios';
import BottomNavigator from '../Navigator/BottomNavigator';
import {useNavigation} from '@react-navigation/native';
import uuid from 'react-native-uuid';
import {launchCamera, launchImageLibrary} from 'react-native-image-picker';
import BackButton from './BackButton';
import RNFS from 'react-native-fs';
import MatchAnimationModal from '../MatchAnimationModal/MatchAnimationModal';
import {Picker} from '@react-native-picker/picker';

const {width, height} = Dimensions.get('window');

const QuizCategory = () => {
  const [docName, setDocName] = useState('');
  const [teamName, setTeamName] = useState('');
  const [hq, setHq] = useState('');
  const [style, setStyle] = useState('');
  const [quizCategories, setQuizCategories] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [usersModalVisible, setUsersModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState('Recent');
  const [searchQuery, setSearchQuery] = useState('');
  const [allUsers, setAllUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [actualName, setActualName] = useState('');
  const [questionAvailable, setQuestionAvailable] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [profileUrls, setProfileUrls] = useState({});
  const [recentUsersProfile, setRecentUsersProfile] = useState({});
  const [showQuestionWarningModal, setShowQuestionWarningModal] =
    useState(false);
  const [showMatchModal, setShowMatchModal] = useState(false);
  const [currentOpponent, setCurrentOpponent] = useState(null);
  const [defaultCategory, setDefaultCategory] = useState();

  const [playerRanking, setPlayerRanking] = useState('-');

  const [imageViewerModalVisible, setImageViewerModalVisible] = useState(false);
  const [recentUsers, setRecentUsers] = useState([]);
  const [playerDetailModalVisible, setPlayerDetailModalVisible] =
    useState(false);
  const [selectedPlayerDetail, setSelectedPlayerDetail] = useState(null);

  const [refreshKey, setRefreshKey] = useState(0);
  const [dupUser, setDupUser] = useState([]);
  const [activeStatTab, setActiveStatTab] = useState('bowler');
  const [overAllRank, setOverAllRank] = useState();
  const [wicketRankingList, setWicketRankingList] = useState([]);
  const [overAllBattingRank, setOverAllBattingRank] = useState();
  const [scoreRankingList, setScoreRankingList] = useState([]);

  const navigation = useNavigation();
  const scrollViewRef = useRef();
  useEffect(() => {
    const docInfo = async () => {
      const userData = await AsyncStorage.getItem('userData');
      const data = JSON.parse(userData);
      setDocName(data.userName); 
      setHq(data.HQ);
      setStyle(data.Style);
      setActualName(data.Name);
      console.log('team name', data.TeamName);
      setTeamName(data.TeamName);
    };
    docInfo();
  }, []);

  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow',
      () => {
        setKeyboardVisible(true);
      },
    );
    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => {
        setKeyboardVisible(false);
      },
    );

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  useEffect(() => {
    const getAllQuiz = async () => {
      try {
        const response = await axios.get(
          `http://192.168.1.7:7700/api/getAllCategories`,
        );
        if (response) {
          setQuizCategories(response.data);
        }
      } catch (error) {
        console.error('Error fetching categories:', error);
      }
    };
    getAllQuiz();
  }, []);

  useEffect(() => {
    const fetchAllUsers = async () => {
      try {
        const response = await axios.get(
          `http://192.168.1.7:7700/api/getAllUsers`,
        );
        if (response) {
          setAllUsers(response.data);
          console.log('all users data', response.data);
          setFilteredUsers(response.data);
          setDupUser(response.data);
          loadProfileImages(response.data);
        }
      } catch (error) {
        console.error('Error fetching users:', error);
      }
    };
    fetchAllUsers();
  }, []);

  useEffect(() => {
    const fetchRecentUsers = async () => {
      try {
        const userData = await AsyncStorage.getItem('userData');
        const data = JSON.parse(userData);

        const response = await axios.get(
          `http://192.168.1.7:7700/api/recentMatchesByPlayer/${data.ObjuserId}`,
        );

        if (response) {
          console.log('got recent users', response);
          setRecentUsers(response.data.data);
          loadProfileImagesForRecent(response.data.data);
          // console.log("s333",response.data.data.userDetails);
        }
      } catch (error) {
        console.error('Error fetching recent users:', error);
      }
    };
    fetchRecentUsers();
  }, []);

  useEffect(() => {
    const isQuestionAvailable = async () => {
      try {
        const userData = await AsyncStorage.getItem('userData');
        const data = JSON.parse(userData);

        const response = await axios.get(
          `http://192.168.1.7:7700/api/checkUserAddQuestions/${data.ObjuserId}`,
        );

        console.log('isQuestionAvailable repsonse', response.data.status);
        if (response.data.status === true) {
          setQuestionAvailable(true);
        }
      } catch (error) {
        console.log(
          'somthing went wrong while getting isQuestionAvailable',
          error,
        );
      }
    };
    isQuestionAvailable();
  }, []);

  useEffect(() => {
    const fetchRankings = async () => {
      try {
        // Call both APIs in parallel
        const [wicketRes, scoreRes] = await Promise.all([
          axios.get(`http://192.168.1.7:7700/api/mostWicketByUser`),
          axios.get(`http://192.168.1.7:7700/api/playerRankingByScore`),
        ]);

        if (wicketRes?.data?.data) {
          console.log('Wicket ranking:', wicketRes.data.data);
          setWicketRankingList(wicketRes.data.data);
        }

        if (scoreRes?.data?.data) {
          console.log('Score ranking:', scoreRes.data.data);
          setScoreRankingList(scoreRes.data.data);
        }
      } catch (error) {
        console.log('Error while fetching rankings:', error);
      }
    };

    fetchRankings();
  }, []);

  const handleCreateRoom = async selectedPlayer => {
    console.log('live match api call!!');
    console.log('bowlers data', selectedPlayer);
    console.log('bowlers name', selectedPlayer.Name);
    console.log('bowlers name', selectedPlayer.TeamName);
    try {
      const userData = await AsyncStorage.getItem('userData');
      const data = JSON.parse(userData);
      console.log('batsman data', data);
      console.log('batsman name', data.Name);
      console.log('batsman name', data.TeamName);

      const response = await axios.post(
        `http://192.168.1.7:7700/api/createLiveRoom`,
        {
          batsman: {
            name: data.Name,
            teamName: data.TeamName,
          },
          bowler: {
            name: selectedPlayer.Name,
            teamName: selectedPlayer.TeamName,
          },
        },
      );
      if (response.status === 201) {
        console.log('Room created successfully:', response.data);
        await AsyncStorage.setItem(
          'MatchId',
          JSON.stringify(response.data.matchId),
        );
      }
    } catch (error) {
      console.error('Error creating room:', error);
    }
  };

  useEffect(() => {
    if (searchQuery) {
      const filtered = allUsers.filter(user => {
        // Check if search query matches name (case insensitive)
        const nameMatch = user.Name.toLowerCase().includes(
          searchQuery.toLowerCase(),
        );

        // Convert stats to strings for comparison
        const {economy, average} = calculateBowlerStats(user);
        const avgString = average.toString();
        const econString = economy.toString();

        // Check if search query matches average or economy
        const statMatch =
          avgString.includes(searchQuery) || econString.includes(searchQuery);

        return nameMatch || statMatch;
      });
      setFilteredUsers(filtered);
    } else {
      setFilteredUsers(allUsers);
    }
  }, [searchQuery, allUsers]);

  useEffect(() => {
    if (selectedCategory) {
      const filtered = allUsers.filter(user =>
        user.Questions?.some(
          question =>
            question.category?.toLowerCase() === selectedCategory.toLowerCase(),
        ),
      );
      setFilteredUsers(filtered);
    }
  }, [selectedCategory, allUsers]);

  const getCategoryIcon = categoryName => {
    switch (categoryName.toLowerCase()) {
      case 'history':
        return 'history';
      case 'sports':
        return 'sports';
      case 'astronomy':
        return 'wb-sunny';
      case 'politics':
        return 'gavel';
      case 'science':
        return 'science';
      case 'mathematics':
        return 'calculate';
      default:
        return 'help-outline';
    }
  };

  const renderCategoryItem = ({item, index}) => (
    <TouchableOpacity
      style={styles.categoryItem}
      onPress={() => setSelectedCategory(item.Name)}>
      <View
        style={[
          styles.quizContainer,
          selectedCategory === item.Name && styles.selectedCategory,
        ]}>
        <Icon name={getCategoryIcon(item.Name)} size={30} color="#FFFFFF" />
        <Text allowFontScaling={false} style={styles.categoryText}>
          {item.Name}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderModalItem = ({item}) => (
    <TouchableOpacity
      style={styles.modalItem}
      onPress={() => {
        setSelectedCategory(item.Name);
        setModalVisible(false);
      }}>
      <Icon name={getCategoryIcon(item.Name)} size={24} color="#FFFFFF" />
      <Text allowFontScaling={false} style={styles.modalItemText}>
        {item.Name}
      </Text>
    </TouchableOpacity>
  );

  useEffect(() => {
    // Clear selection when tab changes
    setSelectedPlayer(null);
    setSelectedPlayerDetail(null);
  }, [activeTab]);

  const calculateBowlerStats = player => {
    const economy = (player.totalRunGiven || 0) / (player.totalOverBowled || 1);
    const average = (player.totalRunGiven || 0) / (player.WicketCount || 1);
    return {
      economy: economy.toFixed(2),
      average: average.toFixed(2),
    };
  };

  const handleViewPlayersData = async category => {
    try {
      const response = await axios.post(
        `http://192.168.1.7:7700/api/bowlerCategoryRank`,
        {
          playerName: selectedPlayer.Name,
          category,
        },
      );

      if (response?.data) {
        setPlayerRanking(response.data.rank);
        // setSelectedCategory(response.data.categoryName);
        console.log("Got player's category wicket ranking", response.data);
      }
    } catch (error) {
      console.log('Error getting category wicket ranking', error.message);
    }
  };

  useEffect(() => {
    if (!selectedPlayer) return;

    const finalCategory =
      selectedCategory ||
      defaultCategory ||
      selectedPlayer.Questions[0]?.category;

    handleViewPlayersData(finalCategory);
  }, [selectedPlayer, selectedCategory, defaultCategory]);

  const renderUserItem = ({item}) => {
    if (actualName === item.Name) {
      return null;
    }

    const {economy, average} = calculateBowlerStats(item);
    const isSelected = selectedPlayer?._id === item._id;
    return (
      <TouchableOpacity
        style={[styles.userItem, isSelected && styles.selectedUserItem]}
        onPress={() => {
          // Toggle selection - if already selected, deselect
          if (isSelected) {
            setSelectedPlayer(null);
            setSelectedPlayerDetail(null);
          } else {   
            setSelectedPlayer(item);
            setSelectedPlayerDetail(item);
          }
          console.log('rendered items', item);
        }}>
        <View style={styles.userMainInfo}>
          <Text style={styles.userName}>{item.Name}</Text>
          {/* <Text style={styles.userTeam}>{item.TeamName || 'No Team'}</Text> */}
          {item.TeamName && (
            <Image
              source={{
                uri: `file://${
                  RNFS.DocumentDirectoryPath
                }/undefined/200x200/${item.TeamName.replace(/\s+/g, '')}.png`,
              }}
              style={styles.teamLogoTable}
              // defaultSource={require('../../assets/default-team.png')}
              onError={() => console.log('Failed to load team logo')}
            />
          )}
        </View>

        {selectedPlayer?._id === item._id ? (
          // setDefaultCategory(selectedPlayer.Questions[0]?.category),
          <TouchableOpacity
            style={styles.viewButton}
            onPress={() => setPlayerDetailModalVisible(true)}>
            <Text style={styles.viewButtonText}>View</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.bowlerStatsContainer}>
            <View style={styles.statItem}>
              {/* <Text style={styles.statLabel}>Econ</Text> */}
              <Text style={styles.statValue}>{economy}</Text>
            </View>
            <View style={styles.statItem}>
              {/* <Text style={styles.statLabel}>Avg</Text> */}
              <Text style={styles.statValue}>{average}</Text>
            </View>
          </View>
        )}

        {selectedPlayer?._id === item._id && (
          <Icon name="check-circle" size={24} color="#4CAF50" />
        )}
      </TouchableOpacity>
    );
  };

  const PlayerDetailModal = ({player, visible, onClose}) => {
    if (!player) return null;

    const [localSelectedCategory, setLocalSelectedCategory] = useState(null);
    const {economy, average} = calculateBowlerStats(player);
    console.log('playerrrr from the modal', player);
    // setSelectedCategory(player.Questions[0].category);
    // Get unique categories for dropdown
    const categories = useMemo(() => {
      const uniqueSet = new Set(player?.Questions?.map(q => q.category));
      return Array.from(uniqueSet);
    }, [player]);

    // Handle dropdown value change
    const handleCategoryChange = category => {
      // If clicking the same category, don't recalculate
      if (selectedCategory === category) return;

      setSelectedCategory(category);

      if (!category) {
        setPlayerRanking('-');
        return;
      }

      // Calculate points for the selected category
      const categoryQuestions = player.Questions.filter(
        q => q.category === category,
      );
      const totalPoints = categoryQuestions.reduce((sum, q) => {
        return sum + parseInt(q.Points || 0);
      }, 0);

      // If you have actual ranking data, use that instead
      // For now using totalPoints as a placeholder

      setPlayerRanking(totalPoints);
    };

    const capitalizeFirstLetter = str => {
      if (!str) return null;
      return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    };

    useEffect(() => {
      if (visible && selectedCategory) {
        const normalized = capitalizeFirstLetter(selectedCategory);
        setSelectedCategory(normalized);
      }
    }, [visible, selectedCategory]);

    // if (!selectedCategory) {
    //   console.log('call hua!');
    //   setSelectedCategory(player.Questions[0].category);
    // }

    const calculateStrikeRate = player => {
      if (!player.totalBallsFaced || player.totalBallsFaced === 0)
        return '0.00';
      const strikeRate = (player.BestScore / player.TotalBallFaced) * 100;
      return strikeRate.toFixed(2);
    };

    useEffect(() => {
      if (
        visible &&
        Array.isArray(wicketRankingList) &&
        Array.isArray(scoreRankingList) &&
        player?.Name
      ) {
        // Wicket Ranking
        const wicketIndex = wicketRankingList.findIndex(
          user => user.Name === player.Name,
        );
        if (wicketIndex !== -1) {
          setOverAllRank(wicketIndex + 1);
        } else {
          setOverAllRank(null);
        }

        // Score Ranking
        const scoreIndex = scoreRankingList.findIndex(
          user => user.Name === player.Name,
        );
        if (scoreIndex !== -1) {
          setOverAllBattingRank(scoreIndex + 1);
        } else {
          setOverAllBattingRank(null);
        }

        console.log(
          'Got ranks → Bowling:',
          wicketIndex + 1,
          'Batting:',
          scoreIndex + 1,
        );
      }
    }, [visible, wicketRankingList, scoreRankingList, player]);

    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={visible}
        onRequestClose={onClose}>
        <View style={styles.modalContainer1}>
          <View style={styles.detailModalContent}>
            {/* Header */}
            <View style={styles.modalHeader1}>
              <Text style={styles.modalTitle1}>Player Statistics</Text>
              <TouchableOpacity onPress={onClose}>
                <Icon name="close" size={24} color="#F26F21" />
              </TouchableOpacity>
            </View>

            {/* Player Info */}
            <View style={styles.playerProfileSection}>
              {player.profileImgKey ? (
                <Image
                  source={{
                    uri:
                      profileUrls[player._id] ||
                      'https://via.placeholder.com/40',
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

                <View
                  style={[styles.rankDropdown, {backgroundColor: '#4A399F'}]}>
                  <Picker
                    selectedValue={selectedCategory}
                    dropdownIconColor="#fff"
                    style={styles.rankPicker}
                    onValueChange={handleCategoryChange}
                    mode="dropdown">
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

            {/* Tabs for Bowler/Batsman */}
            <View style={playerStatsModalTabs.tabsContainer}>
              <TouchableOpacity
                style={[
                  playerStatsModalTabs.tabButton,
                  activeStatTab === 'bowler' && playerStatsModalTabs.activeTab,
                ]}
                onPress={() => setActiveStatTab('bowler')}>
                <Text
                  style={[
                    playerStatsModalTabs.tabText,
                    activeStatTab === 'bowler' &&
                      playerStatsModalTabs.activeTabText,
                  ]}>
                  Bowler
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  playerStatsModalTabs.tabButton,
                  activeStatTab === 'batsman' && playerStatsModalTabs.activeTab,
                ]}
                onPress={() => setActiveStatTab('batsman')}>
                <Text
                  style={[
                    playerStatsModalTabs.tabText,
                    activeStatTab === 'batsman' &&
                      playerStatsModalTabs.activeTabText,
                  ]}>
                  Batsman
                </Text>
              </TouchableOpacity>
            </View>

            {/* Stat Table - Conditionally rendered based on active tab */}
            {activeStatTab === 'bowler' ? (
              <View style={styles.statsContainer}>
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Wickets Taken</Text>
                  <Text style={styles.statValue}>
                    {player.WicketCount || '0'}
                  </Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Economy Rate</Text>
                  <Text style={styles.statValue}>{economy}</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Bowling Average</Text>
                  <Text style={styles.statValue}>{average}</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Total Overs</Text>
                  <Text style={styles.statValue}>
                    {player.totalOverBowled || '0'}
                  </Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Runs Conceded</Text>
                  <Text style={styles.statValue}>
                    {player.totalRunGiven || '0'}
                  </Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Overall Rank</Text>
                  <Text style={styles.statValue}>{overAllRank || '0'}</Text>
                </View>
              </View>
            ) : (
              <View style={styles.statsContainer}>
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Total Score</Text>
                  <Text style={styles.statValue}>
                    {player.TotalScore || '0'}
                  </Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Total Sixes</Text>
                  <Text style={styles.statValue}>
                    {player.TotalSixes || '0'}
                  </Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Total Fours</Text>
                  <Text style={styles.statValue}>
                    {player.TotalFours || '0'}
                  </Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Best Score</Text>
                  <Text style={styles.statValue}>
                    {player.BestScore || '0'}
                  </Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Strike Rate</Text>
                  <Text style={styles.statValue}>
                    {calculateStrikeRate(player) || '0'}
                  </Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Overall Rank</Text>
                  <Text style={styles.statValue}>
                    {overAllBattingRank || '0'}
                  </Text>
                </View>
              </View>
            )}

            <TouchableOpacity
              style={[
                styles.startButton,
                !selectedPlayer && styles.disabledButton,
                {marginTop: 8},
              ]}
              activeOpacity={0.7}
              disabled={!selectedPlayer}
              onPress={() => {
                handleModalClose();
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
                        q =>
                          q.category?.toLowerCase().trim() ===
                          selectedCategory.toLowerCase().trim(),
                      ).slice(0, 6)
                    : selectedPlayer.Questions.slice(0, 6);

                  console.log(
                    'questions before sending to game page',
                    filteredQuestions,
                  );

                  console.log('selected player', selectedCategory);
                  handleCreateRoom(selectedPlayer);
                  setTimeout(() => {
                    setShowMatchModal(false);
                    navigation.navigate('GamePage', {
                      questions: filteredQuestions,
                      opponent: selectedPlayer,
                    });
                  }, 5000);
                }
              }}>
              <Text style={styles.startButtonText}>START BATTING</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };

  const renderRecentUserItem = ({item}) => {
    // Find the opponent user from allUsers, needed for stats and detail
    // console.log('calling from modal', item);
    const opponentUser = allUsers.find(user => user.Name === item.OpponentName);

    // Get stats if available, otherwise fallback
    const {economy, average} = opponentUser
      ? calculateBowlerStats(opponentUser)
      : {economy: '—', average: '—'};

    // For selection and showing correct style/detail
    const isSelected = selectedPlayer?.Name === item.OpponentName;

    return (
      <TouchableOpacity
        style={[styles.userItem, isSelected && styles.selectedUserItem]}
        onPress={() => {
          // Toggle selection
          if (isSelected) {
            setSelectedPlayer(null);
            setSelectedPlayerDetail(null);
          } else {
            setSelectedPlayer(
              opponentUser || {
                Name: item.OpponentName,
                _id: item._id,
              },
            );
            setSelectedPlayerDetail(opponentUser);
          }
        }}>
        <View style={styles.userMainInfoRecent}>
          <Text style={styles.userName}>{item.OpponentName}</Text>
          <Text style={styles.userTeam}>
            {item.Category} • {item.DateOfMatch}
          </Text>
        </View>

        {isSelected ? (
          <TouchableOpacity
            style={styles.viewButton}
            onPress={() => setPlayerDetailModalVisible(true)}>
            <Text style={styles.viewButtonText}>View</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.bowlerStatsContainer}>
            <View style={styles.statItem}>
              {/* <Text style={styles.statLabel}>Econ</Text> */}
              <Text style={styles.statValue}>{economy}</Text>
            </View>
            <View style={styles.statItem}>
              {/* <Text style={styles.statLabel}>Avg</Text> */}
              <Text style={styles.statValue}>{average}</Text>
            </View>
          </View>
        )}

        {isSelected && <Icon name="check-circle" size={24} color="#4CAF50" />}
      </TouchableOpacity>
    );
  };

  const clearCategoryFilter = () => {
    console.log('clear filer se horq hai');
    setSelectedCategory(null);
    setFilteredUsers(allUsers);
  };

  const requestCameraPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message: 'This app needs access to your camera to take pictures.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn('Permission error:', err);
        return false;
      }
    }
    return true;
  };

  const handleImageUpload = async source => {
    try {
      const userData = await AsyncStorage.getItem('userData');
      const data = JSON.parse(userData);

      setUploading(true);

      if (source === 'camera') {
        const hasPermission = await requestCameraPermission();
        if (!hasPermission) {
          Alert.alert(
            'Permission Denied',
            'Camera permission is required to take a photo.',
          );
          setUploading(false);
          return;
        }
      }

      let result;
      if (source === 'camera') {
        result = await launchCamera({
          mediaType: 'photo',
          quality: 0.8,
        });
      } else {
        result = await launchImageLibrary({
          mediaType: 'photo',
          quality: 0.8,
        });
      }

      // ✅ Validate result
      if (
        result?.didCancel ||
        !result.assets ||
        !Array.isArray(result.assets) ||
        result.assets.length === 0
      ) {
        console.warn('Image selection canceled or failed:', result);
        setUploading(false);
        return;
      }

      const imageUri = result.assets[0].uri;
      const fileType = result.assets[0].type || 'image/jpeg';
      const fileName = `${uuid.v4()}.${fileType.split('/')[1] || 'jpg'}`;

      // 🔄 Delete old image if exists
      const keyRes = await axios.get(
        `http://192.168.1.7:7700/api/getProfileImageKey/${data.ObjuserId}`,
      );
      const existingKey = keyRes?.data?.ProfileKey;

      if (existingKey) {
        try {
          await axios.delete(
            `https://somprazquiz.digilateral.com/deleteObjectcric`,
            {params: {fileName: existingKey}},
          );
        } catch (deleteErr) {
          console.warn('Failed to delete old image:', deleteErr);
        }
      }

      // 🆕 Get presigned URL for upload
      const presignedResponse = await axios.post(
        'https://somprazquiz.digilateral.com/getPresignedUrlcric',
        {fileName, fileType},
      );
      const presignedUrl = presignedResponse.data.uploadUrl;

      // ☁️ Upload image to S3
      const response = await fetch(imageUri);
      const blob = await response.blob();

      const s3Response = await fetch(presignedUrl, {
        method: 'PUT',
        body: blob,
        headers: {
          'Content-Type': fileType,
        },
      });

      if (!s3Response.ok) throw new Error('S3 upload failed');

      // 🔑 Save new key to backend
      const res = await axios.patch(
        `http://192.168.1.7:7700/api/addProfileImage/${data.ObjuserId}`,
        {key: fileName},
      );

      // ✅ Set image for display
      setProfileImage(presignedUrl.split('?')[0]);
    } catch (error) {
      console.error('Upload error:', error);
      Alert.alert('Error', error.message || 'Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const deleteProfileImage = async () => {
    try {
      const userData = await AsyncStorage.getItem('userData');
      const data = JSON.parse(userData);

      // Get existing image key
      const keyRes = await axios.get(
        `http://192.168.1.7:7700/api/getProfileImageKey/${data.ObjuserId}`,
      );
      const existingKey = keyRes?.data?.ProfileKey;

      if (existingKey) {
        await axios.delete(
          `https://somprazquiz.digilateral.com/deleteObjectcric`,
          {params: {fileName: existingKey}},
        );

        // Remove from backend
        // await axios.patch(
        //   `http://192.168.1.7:7700/api/removeProfileImage/${data.ObjuserId}`,
        // );

        setProfileImage(null);
        Alert.alert('Success', 'Profile image deleted successfully');
      }
    } catch (error) {
      console.error('Delete error:', error);
      Alert.alert('Error', 'Failed to delete profile image');
    }
  };

  useEffect(() => {
    const getKeyAndImage = async () => {
      const userData = await AsyncStorage.getItem('userData');
      const data = JSON.parse(userData);
      try {
        const keyRes = await axios.get(
          `http://192.168.1.7:7700/api/getProfileImageKey/${data.ObjuserId}`,
        );

        if (keyRes?.data?.ProfileKey) {
          const imageAPI = `https://somprazquiz.digilateral.com/downloadObjectcric/${keyRes.data.ProfileKey}`;

          const imageRes = await axios.get(imageAPI);

          const signedUrl = imageRes?.data?.downloadUrl?.url;
          if (signedUrl) {
            setProfileImage(signedUrl);
          }
        }
      } catch (error) {
        console.log('Error getting image', error);
      } finally {
        setUploading(false);
      }
    };

    getKeyAndImage();
  }, [profileImage]);

  // Update your loadProfileImages function
  const loadProfileImages = async players => {
    try {
      const newUrls = {};

      // Process all players in parallel
      await Promise.all(
        players.map(async player => {
          if (player.profileImgKey && !profileUrls[player._id]) {
            try {
              const imageAPI = `https://somprazquiz.digilateral.com/downloadObjectcric/${player.profileImgKey}`;
              const imageRes = await axios.get(imageAPI);
              if (imageRes.data?.downloadUrl?.url) {
                newUrls[player._id] = imageRes.data.downloadUrl.url;
              }
            } catch (error) {
              console.log('Error loading image for', player._id, error);
              newUrls[player._id] = 'https://via.placeholder.com/40'; // Fallback
            }
          } else if (!player.profileImgKey) {
            newUrls[player._id] = 'https://via.placeholder.com/40'; // Fallback
          }
        }),
      );

      setProfileUrls(prev => ({...prev, ...newUrls}));
    } catch (error) {
      console.error('Error loading profile images:', error);
    }
  };

  const loadProfileImagesForRecent = async players => {
    if (!Array.isArray(players)) {
      console.error(
        'loadProfileImagesForRecent: players is not an array',
        players,
      );
      return;
    }

    try {
      const newUrls = {};

      await Promise.all(
        players.map(async player => {
          console.log('playersss', player);
          const key = player.profileImg;
          const id = player._id;
          console.log('s3 keyyyyy', key);

          if (key && !profileUrls[id]) {
            try {
              const imageAPI = `https://somprazquiz.digilateral.com/downloadObjectcric/${key}`;
              const imageRes = await axios.get(imageAPI);
              if (imageRes.data?.downloadUrl?.url) {
                newUrls[id] = imageRes.data.downloadUrl.url;
                console.log('got s3 imagessss', newUrls);
              }
              setRecentUsersProfile(prev => ({...prev, ...newUrls}));
            } catch (error) {
              console.log('Error loading image for', id, error);
              newUrls[id] = 'https://via.placeholder.com/40';
            }
          } else if (!key) {
            newUrls[id] = 'https://via.placeholder.com/40';
          }
        }),
      );

      setProfileUrls(prev => ({...prev, ...newUrls}));
    } catch (error) {
      console.error('Error loading profile images:', error);
    }
  };

  // Add this style for player avatars

  const handleSelectOpponent = opponent => {
    console.log('player has been selected', opponent);
    setCurrentOpponent(opponent);
    setShowMatchModal(true);
  };

  const handleModalClose = () => {
    console.log('calling close modal');
    setPlayerDetailModalVisible(false);
    setSelectedPlayer(null);
    setSelectedPlayerDetail(null);
    console.log('handle modal close se hora hai');
    setSelectedCategory(null);
    setRefreshKey(prev => prev + 1);
    setFilteredUsers(dupUser);
    console.log('filetered users', dupUser);
  };

  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow',
      () => {
        scrollViewRef.current?.scrollTo({
          y: 170,
          animated: true,
        });
      },
    );

    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => {
        scrollViewRef.current?.scrollTo({
          y: -170,
          animated: true,
        });
      },
    );

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);


return (
  <View style={{flex: 1}}>
    <KeyboardAvoidingView
      style={{flex: 1}}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}>
      
      {/* Fixed Header Section - No ScrollView wrapper */}
      <View style={styles.headerContainer}>
        <View style={styles.profileSection}>
          <Pressable
            style={styles.docInfo}
            onPress={() => navigation.navigate('Profile')}>
            <View style={styles.dataContainer}>
              <Pressable
                style={styles.imageContainer}
                onPress={e => {
                  e.stopPropagation();
                  setImageViewerModalVisible(true);
                }}>
                {profileImage ? (
                  <Image
                    source={{uri: profileImage}}
                    style={styles.profileImage}
                    resizeMode="cover"
                  />
                ) : uploading ? (
                  <ActivityIndicator size="large" color="#FFFFFF" />
                ) : (
                  <View style={styles.uploadIconContainer}>
                    <Icon name="add" size={40} color="white" />
                  </View>
                )}
              </Pressable>

              <View style={styles.textContainer}>
                <View style={styles.nameContainer}>
                  <Text
                    allowFontScaling={false}
                    style={styles.nameText}
                    numberOfLines={1}>
                    {docName.length > 10
                      ? `${docName.slice(0, 9)}...`
                      : docName}
                  </Text>

                  {/* Team logo next to name */}
                  {teamName && (
                    <Image
                      source={{
                        uri: `file://${
                          RNFS.DocumentDirectoryPath
                        }/undefined/200x200/${teamName.replace(
                          /\s+/g,
                          '',
                        )}.png`,
                      }}
                      style={styles.teamLogoSmall}
                      onError={() =>
                        console.log('Failed to load team logo')
                      }
                    />
                  )}
                </View>
                <Text allowFontScaling={false} style={styles.roleText}>
                  {hq}
                </Text>
              </View>
              <View style={styles.ViewStatsText}>
                <Text allowFontScaling={false} style={styles.statsText}>
                  View stats
                </Text>
                <Icon name="chevron-right" size={20} color="black" />
              </View>
            </View>
          </Pressable>
        </View>

        <View style={styles.quizHeader}>
          <Text style={styles.quizText}>QUIZ CATEGORY</Text>
          <TouchableOpacity onPress={() => setModalVisible(true)}>
            <Text style={styles.viewAllText}>View All</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.categoryGrid}>
          {quizCategories.slice(0, 3).map((item, index) => (
            <View key={item._id} style={styles.categoryItem}>
              {renderCategoryItem({item, index})}
            </View>
          ))}
        </View>
      </View>

      {/* Fixed Tabs and Search Section */}
      <View style={{backgroundColor: '#1C2E6E', marginTop: -10}}>
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === 'Recent' && styles.activeTab,
            ]}
            onPress={() => setActiveTab('Recent')}>
            <Text
              style={[
                styles.tabText,
                activeTab === 'Recent' && styles.activeTabText,
              ]}>
              Recent
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === 'All' && styles.activeTab,
            ]}
            onPress={() => setActiveTab('All')}>
            <Text
              style={[
                styles.tabText,
                activeTab === 'All' && styles.activeTabText,
              ]}>
              All
            </Text>
          </TouchableOpacity>
        </View>

        <View style={{paddingHorizontal: 14}}>
          <View style={styles.searchContainer}>
            <Icon name="search" size={20} color="white" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name, avg or econ..."
              placeholderTextColor="#888"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          <View style={styles.tableHeading}>
            <Text style={styles.tableHeadingText}>USERNAME</Text>
            <View style={styles.tableSubHeading}>
              <Text style={styles.tableHeadingText}>Econ</Text>
              <Text style={styles.tableHeadingText}>Avg</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Scrollable Content Area - Only this part scrolls */}
      <View style={{flex: 1, backgroundColor: '#1C2E6E'}}>
        <ScrollView
          style={styles.scrollableContent}
          contentContainerStyle={{paddingBottom: 100}}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={true}>
          
          {/* Category Filter Indicator */}
          {selectedCategory && (
            <View style={styles.filterContainer}>
              <Text style={styles.filterText}>
                Filtered by: {selectedCategory}
              </Text>
              <TouchableOpacity onPress={clearCategoryFilter}>
                <Icon name="close" size={20} color="#F26F21" />
              </TouchableOpacity>
            </View>
          )}

          {activeTab === 'All' ? (
            <FlatList
              data={filteredUsers}
              renderItem={renderUserItem}
              scrollEnabled={false}
              contentContainerStyle={styles.usersListContent}
            />
          ) : (
            <FlatList
              data={recentUsers}
              renderItem={renderRecentUserItem}
              scrollEnabled={false}
              contentContainerStyle={styles.usersListContent}
            />
          )}

          {/* View All Users Button */}
          <TouchableOpacity
            style={styles.viewAllButton}
            onPress={() => setUsersModalVisible(true)}>
            <Text style={styles.viewAllButtonText}>View All Users</Text>
            <Icon name="chevron-right" size={20} color="#F26F21" />
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* All your existing modals remain the same */}
      <PlayerDetailModal
        player={selectedPlayerDetail}
        visible={playerDetailModalVisible}
        onClose={handleModalClose}
      />

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text allowFontScaling={false} style={styles.modalTitle}>
                Quiz Categories
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="close" size={24} color="#F26F21" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={quizCategories}
              renderItem={renderModalItem}
              keyExtractor={item => item._id}
              numColumns={3}
              contentContainerStyle={styles.modalList}
            />
          </View>
        </View>
      </Modal>

      {/* All Users Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={usersModalVisible}
        onRequestClose={() => setUsersModalVisible(false)}>
        <View style={styles.modalContainer}>
          <View style={[styles.modalContent, {height: '80%'}]}>
            <View style={styles.modalHeader}>
              <Text allowFontScaling={false} style={styles.modalTitle}>
                All Users
              </Text>
              <TouchableOpacity onPress={() => setUsersModalVisible(false)}>
                <Icon name="close" size={24} color="#F26F21" />
              </TouchableOpacity>
            </View>
            <View style={styles.searchContainer}>
              <Icon
                name="search"
                size={20}
                color="#F26F21"
                style={styles.searchIcon}
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by doctor name..."
                placeholderTextColor="#888"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>
            <FlatList
              data={filteredUsers}
              renderItem={renderUserItem}
              keyExtractor={item => item._id}
              style={styles.usersList}
              contentContainerStyle={styles.usersListContent}
              nestedScrollEnabled
            />
          </View>
        </View>
      </Modal>

      <Modal
        visible={showQuestionWarningModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowQuestionWarningModal(false)}>
        <View style={styles.warningModalContainer}>
          <View style={styles.warningModalContent}>
            <Text allowFontScaling={false} style={styles.warningModalTitle}>
              Add Questions
            </Text>
            <Text allowFontScaling={false} style={styles.warningModalText}>
              You need to add questions before starting the game.
            </Text>
            <View style={styles.warningModalButtonContainer}>
              <TouchableOpacity
                style={styles.warningModalButton}
                onPress={() => {
                  setShowQuestionWarningModal(false);
                  navigation.navigate('CreateQuestion');
                }}>
                <Text
                  allowFontScaling={false}
                  style={styles.warningModalButtonText}>
                  Add
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Profile Image Viewer Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={imageViewerModalVisible}
        onRequestClose={() => setImageViewerModalVisible(false)}>
        <View style={styles.imageViewerModalContainer}>
          <View style={styles.imageViewerModalContent}>
            {profileImage ? (
              <Image
                source={{uri: profileImage}}
                style={styles.largeProfileImage}
                resizeMode="contain"
              />
            ) : (
              <View style={styles.noImagePlaceholder}>
                <Icon name="person" size={80} color="#FFFFFF" />
                <Text allowFontScaling={false} style={styles.noImageText}>
                  No Profile Image
                </Text>
              </View>
            )}

            <View style={styles.imageOptionsContainer}>
              <TouchableOpacity
                style={styles.imageOptionButton}
                onPress={async () => {
                  setImageViewerModalVisible(false);
                  await handleImageUpload('camera');
                }}>
                <Icon name="photo-camera" size={30} color="#FFFFFF" />
                <Text
                  allowFontScaling={false}
                  style={styles.imageOptionText}>
                  Camera
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.imageOptionButton}
                onPress={async () => {
                  setImageViewerModalVisible(false);
                  await handleImageUpload('gallery');
                }}>
                <Icon name="photo-library" size={30} color="#FFFFFF" />
                <Text
                  allowFontScaling={false}
                  style={styles.imageOptionText}>
                  Gallery
                </Text>
              </TouchableOpacity>

              {profileImage && (
                <TouchableOpacity
                  style={styles.imageOptionButton}
                  onPress={async () => {
                    setImageViewerModalVisible(false);
                    await deleteProfileImage();
                  }}>
                  <Icon name="delete" size={30} color="#FF3B30" />
                  <Text
                    allowFontScaling={false}
                    style={[styles.imageOptionText, {color: '#FF3B30'}]}>
                    Delete
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={styles.closeImageViewerButton}
              onPress={() => setImageViewerModalVisible(false)}>
              <Icon name="close" size={30} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <MatchAnimationModal
        visible={showMatchModal}
        onClose={() => setShowMatchModal(false)}
        opponent={currentOpponent}
      />

      {/* Fixed Bottom Button */}
      <View style={styles.fixedBottomContainer}>
        <TouchableOpacity
          style={[
            styles.startButton,
            !selectedPlayer && styles.disabledButton,
          ]}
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
                    q =>
                      q.category?.toLowerCase().trim() ===
                      selectedCategory.toLowerCase().trim(),
                  ).slice(0, 6)
                : selectedPlayer.Questions.slice(0, 6);

              console.log(
                'questions before sending to game page',
                filteredQuestions,
              );
              handleCreateRoom(selectedPlayer);
              setTimeout(() => {
                setShowMatchModal(false);
                navigation.navigate('GamePage', {
                  questions: filteredQuestions,
                  opponent: selectedPlayer,
                });
              }, 5000);
            }
          }}>
          <Text style={styles.startButtonText}>START BATTING</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
    <BottomNavigator />
  </View>
);
};
 
const selectedPlayerModal = {
  viewButton: {
    backgroundColor: '#F26F21',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    marginRight: 10,
  },
  viewButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
  },
  modalContainer1: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  detailModalContent: {
    width: '90%',
    backgroundColor: '#1E2B5E',
    borderRadius: 12,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeader1: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#2D3A6E',
  },
  modalTitle1: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  playerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalPlayerImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 15,
  },
  modalPlayerPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  playerHeaderInfo: {
    flex: 1,
  },
  modalPlayerName: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalPlayerTeam: {
    color: '#F26F21',
    fontSize: 14,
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
  playerProfileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 25,
  },
  playerAvatarLarge: {
    width: 70,
    height: 70,
    borderRadius: 35,
    marginRight: 15,
    borderWidth: 2,
    borderColor: '#F26F21',
  },
  avatarPlaceholder: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#2D3A6E',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
    borderWidth: 2,
    borderColor: '#F26F21',
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  playerTeam: {
    color: '#F26F21',
    fontSize: 14,
    fontWeight: '500',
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
};

const playerStatsModalTabs = StyleSheet.create({
  tabsContainer: {
    flexDirection: 'row',
    marginVertical: 10,
    marginHorizontal: 16,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#2A4073',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#F26F21',
  },
  tabText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  activeTabText: {
    color: 'white',
  },
});

const styles = StyleSheet.create({
  headerContainer: {
    backgroundColor: '#002147',
    padding: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
  },
  profileSection: {
    backgroundColor: '#E5E4E2',
    borderRadius: 8,
    // padding: 5,
    marginBottom: 16,
  },
  subContainer: {
    backgroundColor: '#4A399F',
    borderRadius: 4,
    padding: width * 0.04,
  },
  docInfo: {
    width: '100%',
    backgroundColor: '#E5E4E2',
    borderRadius: 5,
    padding: width * 0.04,
    marginBottom: height * 0.02,
  },
  dataContainer: {
    flexDirection: 'row',
    gap: width * 0.04,
    // marginBottom: height * 0.02,
  },
  imageContainer: {
    padding: 5,
    backgroundColor: '#00000029',
    borderRadius: 83,
    height: 83,
    width: 83,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
    marginBottom: 15,
  },
  nameText: {
    fontSize: width * 0.06,
    color: 'black',
    fontWeight: 'bold',
    width: 100,
  },
  roleText: {
    fontSize: width * 0.035,
    color: 'black',
    marginTop: -15,
  },
  startButton: {
    backgroundColor: '#F26F21',
    paddingVertical: height * 0.015,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: width * 0.04,
  },
  quizHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  quizText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  categoryGrid: {
    flexDirection: 'row',
    // flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 66,
    marginTop: 15,
    marginLeft: -60,
    // marginBottom: 20,
  },
  viewAllText: {
    color: '#F26F21',
    fontWeight: 'bold',
    fontSize: width * 0.04,
  },
  gridContainer: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  categoryItem: {
    width: '48%',
    aspectRatio: 1,
    marginBottom: -60,
  },
  categoryText: {
    color: 'white',
    marginTop: 5,
    textAlign: 'center',
    fontSize: 10,
    fontWeight: 'bold',
  },
  quizContainer: {
    width: 77,
    padding: 6,
    backgroundColor: '#228B22',
    flex: 1,
    alignItems: 'center',
    borderRadius: 10,
  },
  selectedCategory: {
    backgroundColor: '#F26F21',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    width: '90%',
    backgroundColor: '#4A399F',
    borderRadius: 10,
    padding: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#FFFFFF30',
    paddingBottom: 10,
  },
  modalTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalList: {
    paddingBottom: 10,
  },
  modalItem: {
    width: 80,
    padding: 6,
    margin: 6,
    backgroundColor: '#E29625',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },

  modalItemText: {
    color: 'black',
    marginTop: 5,
    textAlign: 'center',
    fontSize: 10,
    fontWeight: 'bold',
  },
  // New styles
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#1C2E6E',
    borderBottomWidth: 1,
    borderBottomColor: '#3A476E',
    marginHorizontal: 16,
  },
  tabButton: {
    flex: 1,
    padding: 10,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#009AFF',
  },
  tabText: {
    color: 'white',
    fontSize: 16,
  },
  activeTabText: {
    color: 'white',
    fontWeight: 'bold',
  },
  searchContainer: {
    flexDirection: 'row',
    backgroundColor: '#2D3A6E',
    borderRadius: 20,
    paddingHorizontal: 15,
    alignItems: 'center',
    marginVertical: 10,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: 'white',
    height: 40,
    paddingLeft: 10,
  },
  filterContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF20',
    borderRadius: 5,
    padding: 10,
    marginBottom: 15,
  },
  filterText: {
    color: 'white',
  },
  usersList: {
    paddingBottom: 20,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF10',
    borderRadius: 10,
    padding: 3,
    marginBottom: 8,
    justifyContent: 'space-between',
  },
  userMainInfo: {
    flex: 1,
    marginRight: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginRight: 80,
  },
  userMainInfoRecent: {
    flex: 1,
    // marginLeft: 1,
  },
  userName: {
    color: 'white',
    // fontWeight: 'bold',
    fontSize: 16,
  },
  userRole: {
    color: '#F26F21',
    fontSize: 14,
  },
  userTeam: {
    color: '#888',
    fontSize: 12,
    marginTop: 2,
  },
  bowlerStatsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  statItem: {
    alignItems: 'center',
    marginHorizontal: 8,
    minWidth: 40,
  },
  statLabel: {
    color: '#F26F21',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  statValue: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  selectedUserItem: {
    borderWidth: 1,
    borderColor: '#F26F21',
    backgroundColor: '#FFFFFF20',
  },
  userStyle: {
    color: '#888',
    fontSize: 12,
  },
  challengeButton: {
    backgroundColor: '#F26F21',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 5,
  },
  challengeButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  viewAllUsersButton: {
    backgroundColor: '#F26F21',
    padding: 10,
    borderRadius: 5,
    alignItems: 'center',
    marginTop: 10,
  },
  viewAllUsersText: {
    color: 'white',
    fontWeight: 'bold',
  },
  bottomContainer: {
    marginTop: 20,
    paddingBottom: 20,
  },
  disabledButton: {
    backgroundColor: '#A0A0A0',
    opacity: 0.7,
  },
  selectedUserItem: {
    borderWidth: 1,
    borderColor: '#F26F21',
  },
  userScore: {
    color: '#888',
    fontSize: 12,
  },
  viewAllButton: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    // marginTop: 8,
    marginBottom: 5,
  },
  viewAllButtonText: {
    color: '#F26F21',
    fontWeight: 'bold',
    marginRight: 5,
  },
  warningModalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 20,
  },
  warningModalContent: {
    backgroundColor: '#4A399F',
    borderRadius: 15,
    padding: 20,
    width: '80%',
    maxWidth: 400,
  },
  warningModalTitle: {
    color: '#FFD700',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 15,
  },
  warningModalText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  warningModalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  warningModalButton: {
    backgroundColor: '#6C63FF',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 25,
    minWidth: 100,
    alignItems: 'center',
  },
  warningModalButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  profileImage: {
    width: '97%',
    height: '100%',
    borderRadius: 40,
  },
  uploadIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadText: {
    color: 'white',
    fontSize: 12,
    marginTop: 4,
  },
  backButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 40 : 20,
    left: 19,
    zIndex: 100,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 20,
    padding: 8,
  },
  imageViewerModalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  imageViewerModalContent: {
    width: '90%',
    backgroundColor: '#4A399F',
    borderRadius: 15,
    padding: 20,
    alignItems: 'center',
  },
  largeProfileImage: {
    width: '100%',
    height: 300,
    borderRadius: 10,
    marginBottom: 20,
  },
  noImagePlaceholder: {
    width: '100%',
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#00000020',
    borderRadius: 10,
    marginBottom: 20,
  },
  noImageText: {
    color: '#FFFFFF',
    marginTop: 10,
    fontSize: 16,
  },
  imageOptionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: 10,
  },
  imageOptionButton: {
    alignItems: 'center',
    padding: 10,
  },
  imageOptionText: {
    color: '#FFFFFF',
    marginTop: 5,
    fontSize: 14,
  },
  closeImageViewerButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#00000050',
    borderRadius: 20,
    padding: 5,
  },
  ViewStatsText: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    top: 80,
  },
  statsText: {
    fontWeight: 'bold',
    color: 'black',
  },
  nameContainer: {
    // flex:1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    // justifyContent:'space-around',
  },
  teamLogoSmall: {
    width: 60,
    height: 70,
    borderRadius: 15,
    // borderWidth: 1,
    borderColor: '#e0e0e0',
    left: 35,
  },
  teamLogoTable: {
    width: 30,
    height: 40,
    borderRadius: 15,
    // borderWidth: 1,
    borderColor: '#e0e0e0',
    left: 30,
  },
  playerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 10,
  },
  matchInfo: {
    color: '#888',
    fontSize: 12,
    marginTop: 4,
  },
  noUsersText: {
    color: '#888',
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
  },
  scrollableContent: {
    flex: 1,
    backgroundColor: '#1C2E6E',
    paddingHorizontal: 16,
  },
  usersListContent: {
    paddingBottom: 20,
  },
  fixedBottomContainer: {
    padding: 16,
    backgroundColor: '#1C2E6E',
    borderTopWidth: 1,
    borderTopColor: '#3A476E',
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    // justifyContent: 'space-between',
    backgroundColor: '#2D3A6E',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 24,
  },

  rankLabel: {
    color: '#F26F21',
    fontWeight: '700',
    fontSize: 12,
    flex: 1,
  },

  rankValue: {
    color: '#FFF',
    fontWeight: '800',
    fontSize: 16,
    textAlign: 'center',
    flex: 1,
  },

  rankDropdown: {
    borderRadius: 8,
    height: 40,
    width: 150,
    justifyContent: 'center',
    backgroundColor: '#4A399F',
  },
  rankPicker: {
    color: '#fff',
  },
  pickerItem: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: -50,
  },

  // For Android dropdown styling
  pickerDropdown: {
    backgroundColor: '#4A399F',
    borderRadius: 8,
    borderWidth: 0,
  },

  tableHeading: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
  },

  tableHeadingText: {
    color: '#F26F21',
    fontWeight: 'bold',
  },
  tableSubHeading: {
    flexDirection: 'row',
    gap: 30,
    marginRight: 10,
    marginBottom: 6,
  },

  liveMatchButton:{
    // backgroundColor: '#F26F21',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 5,
    marginLeft: 10,
    width: 110,
    flexDirection: 'row',
    alignItems: 'center', 
  },

  liveMatchText:{
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12, 
  },

  ...selectedPlayerModal,
});

export default QuizCategory;
