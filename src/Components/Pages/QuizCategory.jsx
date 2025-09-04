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
import React, {useEffect, useState, useRef} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/MaterialIcons';
import axios from 'axios';
import AppLayout from '../Layouts/AppLayout';
import {useNavigation} from '@react-navigation/native';
import uuid from 'react-native-uuid';
import {launchCamera, launchImageLibrary} from 'react-native-image-picker';
import RNFS from 'react-native-fs';
import MatchAnimationModal from '../MatchAnimationModal/MatchAnimationModal';
import PlayerDetailModal from '../PlayerDetailModel/PlayerDetailModal';
import LinearGradient from 'react-native-linear-gradient';
import Categories from '../Categories';

const {width, height} = Dimensions.get('window');
const responsiveSize = (size, factor = 0.7) => {
  const scaleFactor =
    Math.min(width, height) / (Platform.OS === 'ios' ? 375 : 360);
  return size + (scaleFactor * size - size) * factor;
};

const QuizCategory = () => {
  const [docName, setDocName] = useState('');
  const [teamName, setTeamName] = useState('');
  const [hq, setHq] = useState('');
  const [style, setStyle] = useState('');
  const [quizCategories, setQuizCategories] = useState([]);
  const [usersModalVisible, setUsersModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState('Recent');
  const [searchQuery, setSearchQuery] = useState('');
  const [allUsers, setAllUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [actualName, setActualName] = useState('');
  const [questionAvailable, setQuestionAvailable] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [profileUrls, setProfileUrls] = useState({});
  const [recentUsersProfile, setRecentUsersProfile] = useState({});
  const [showQuestionWarningModal, setShowQuestionWarningModal] = useState(false);
  const [showMatchModal, setShowMatchModal] = useState(false);
  const [currentOpponent, setCurrentOpponent] = useState(null);
  const [playerRanking, setPlayerRanking] = useState('-');
  const [imageViewerModalVisible, setImageViewerModalVisible] = useState(false);
  const [recentUsers, setRecentUsers] = useState([]);
  const [playerDetailModalVisible, setPlayerDetailModalVisible] = useState(false);
  const [selectedPlayerDetail, setSelectedPlayerDetail] = useState(null);
  const [dupUser, setDupUser] = useState([]);
  const [activeStatTab, setActiveStatTab] = useState('bowler');
  const [overAllRank, setOverAllRank] = useState();
  const [wicketRankingList, setWicketRankingList] = useState([]);
  const [overAllBattingRank, setOverAllBattingRank] = useState();
  const [scoreRankingList, setScoreRankingList] = useState([]);
  const navigation = useNavigation();
  const scrollViewRef = useRef();
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);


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
          `http://192.168.1.3:7700/api/getAllCategories`,
        );
        console.log("quiz categoriessssss", response.data)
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
          `http://192.168.1.3:7700/api/getAllUsers`,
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
          `http://192.168.1.3:7700/api/recentMatchesByPlayer/${data.ObjuserId}`,
        );

        if (response) {
          setRecentUsers(response.data.data);
          setFilteredUsers(response.data.data);
          loadProfileImagesForRecent(response.data.data);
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
          `http://192.168.1.3:7700/api/checkUserAddQuestions/${data.ObjuserId}`,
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
          axios.get(`http://192.168.1.3:7700/api/mostWicketByUser`),
          axios.get(`http://192.168.1.3:7700/api/playerRankingByScore`),
        ]);

        if (wicketRes?.data?.data) {
          setWicketRankingList(wicketRes.data.data);
        }

        if (scoreRes?.data?.data) {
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
        `http://192.168.1.3:7700/api/createLiveRoom`,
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
    const query = searchQuery.toLowerCase();

    let filtered = [];

    if (searchQuery || selectedCategory) {
      if (activeTab === "All") {
        filtered = allUsers.filter(user => {

          const nameMatch = user.Name.toLowerCase().includes(query);

          const { economy, average } = calculateBowlerStats(user);
          const avgString = average.toString();
          const econString = economy.toString();

          const statMatch = avgString.includes(query) || econString.includes(query);

          return nameMatch || statMatch || categoryMatch;
        });
      } else if (activeTab === "Recent") {
        filtered = recentUsers?.filter(user => {
          const nameMatch = user.OpponentName.toLowerCase().includes(query);

          const opponentUser = allUsers.find(u => u.Name === user.OpponentName);
          const { economy, average } = opponentUser
            ? calculateBowlerStats(opponentUser)
            : { economy: '—', average: '—' };

          const avgString = average.toString();
          const econString = economy.toString();

          const statMatch = avgString.includes(query) || econString.includes(query);

          return nameMatch || statMatch ;
        }) || [];
      }
    } else {
      filtered = activeTab === "All" ? allUsers : recentUsers || [];
    }

    setFilteredUsers(filtered);
  }, [searchQuery, allUsers, recentUsers, activeTab, selectedCategory]);


  useEffect(() => {

    if (selectedCategory) {
      if(activeTab === "All"){
        const filtered = allUsers.filter(user =>
          user.Questions?.some(
            question =>
              question.category?.toLowerCase() === selectedCategory.toLowerCase(),
          ),
        );
        setFilteredUsers(filtered);
      } else if(activeTab === "Recent"){
        const filtered = recentUsers.filter(user =>
          user.Category?.toLowerCase() === selectedCategory?.toLowerCase() || ''
        );
        setFilteredUsers(filtered);
      }
    }
  }, [selectedCategory, allUsers, recentUsers]);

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
      onPress={() =>
        setSelectedCategory(prev =>
          prev === item.Name ? null : item.Name
        )
      }

    >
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

  const calculateBowlerStats = (player) => {
    const economy = (player.totalRunGiven || 0) / (player.totalOverBowled || 1);
    const average = (player.totalRunGiven || 0) / (player.WicketCount || 1);
    return {
      economy: economy.toFixed(2),
      average: average.toFixed(2),
    };
  };

  const renderUserItem = ({item}) => {
    if (actualName === item.Name) {
      return null;
    }

    const {economy, average} = calculateBowlerStats(item);
    const isSelected = selectedPlayer?._id === item._id;
    return (
      <TouchableOpacity
        style={[styles.userItem, isSelected && styles.selectedUserItem, styles.gradientBorder]}
        onPress={() => {
          // Toggle selection - if already selected, deselect
          if (isSelected) {
            setSelectedPlayer(null);
            setSelectedPlayerDetail(null);
          } else {
            setSelectedPlayer(item);
            setSelectedPlayerDetail(item);
          }
        }
      }>
          <LinearGradient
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
          />
        <View style={styles.userMainInfo}>
          <Text style={styles.userName}>{item.Name}</Text>
        </View>
        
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

  function getRelativeTime(date) {
    const isoRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
    if (typeof date !== 'string' || !isoRegex.test(date) || isNaN(Date.parse(date))) {
      return 'N/A';
    }

    const now = new Date();
    const target = new Date(date);
    const secondsDiff = Math.floor((now - target) / 1000);
    const absSeconds = Math.abs(secondsDiff);

    // If within 24 hours → show relative hours/mins/secs
    if (absSeconds < 60) return `${absSeconds}s ago`;
    const minutes = Math.floor(absSeconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;

    // Strip time for day comparisons
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate());
    const diffDays = Math.round((startOfTarget - startOfToday) / (1000 * 60 * 60 * 24));

    // Special day labels
    if (diffDays === 0) return "Today";
    if (diffDays === -1) return "Yesterday";
    if (diffDays === 1) return "Tomorrow";

    // Within 7 days → show weekday name
    if (Math.abs(diffDays) < 7) {
      return target.toLocaleDateString(undefined, { weekday: 'long' });
  }

  // Weeks ago / in weeks
  const weeks = Math.floor(Math.abs(diffDays) / 7);
  if (diffDays < 0) {
    return weeks === 1 ? "1 week ago" : `${weeks} weeks ago`;
  } else {
    return weeks === 1 ? "In 1 week" : `In ${weeks} weeks`;
  }
}




  const renderRecentUserItem = ({item, index}) => {
    // Find the opponent user from allUsers, needed for stats and detail
    const opponentUser = allUsers.find(user => user.Name === item.OpponentName);
    console.log(opponentUser)
    // Get stats if available, otherwise fallback
    const {economy, average} = opponentUser
      ? calculateBowlerStats(opponentUser)
      : {economy: '—', average: '—'};

    // For selection and showing correct style/detail
    const isSelected = selectedPlayer?.Name === item.OpponentName && selectedPlayer?.index === index;;

    return (
      <TouchableOpacity
        key={item._id}
        style={[styles.userItemRecent, isSelected && styles.selectedUserItem , styles.gradientBorder]}
        onPress={() => {
          // Toggle selection
          if (isSelected) {
            setSelectedPlayer(null);
            setSelectedPlayerDetail(null);
          } else {
            setSelectedPlayer(
              opponentUser
                ? { ...opponentUser, index }
                : {
                    Name: item.OpponentName,
                    _id: item._id,
                    index,
                  }
            );
          }
        }}
      >
        <LinearGradient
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
        />
        <View style={styles.userMainInfoRecent}>
            <Text style={styles.userName}>{item.OpponentName}</Text>
            <Text style={styles.userTeam}>
              {item.Category} • {getRelativeTime(item.DateOfMatch)}
            </Text>
        </View>
        <View style={styles.imageContainerStatus}>
          <View style={{position: "relative"}}>
            <Image
              source={
                item.Score >= 22
                  ? require('../../../assets/win-background.png')
                  : require('../../../assets/loss-background.png')
              }
              style={styles.status}
              onError={() => console.log('Failed to load background image')}
            />
            <Text
              style={[
                styles.resultText,
                { right: item.Score >= 22 ? 7 : 8 }
              ]}
            >
              {item.Score >= 22 ? 'W' : 'L'}
            </Text>
          </View>
        </View>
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

  const handleImageUpload = async (source) => {
    try {
      const userData = await AsyncStorage.getItem('userData');
      const data = JSON.parse(userData);

      setUploading(true);

      if (source === 'camera') {
        const hasPermission = await requestCameraPermission();
        if (!hasPermission) {
          Alert.alert(
            'Permission Denied',
            'Camera permission is required to take a photo.'
          );
          setUploading(false);
          return;
        }
      }

      let result;
      if (source === 'camera') {
        result = await launchCamera({ mediaType: 'photo', quality: 0.8 });
      } else {
        result = await launchImageLibrary({ mediaType: 'photo', quality: 0.8 });
      }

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

      // 🔄 Save a local copy in app's document directory
      const localPath = `${RNFS.DocumentDirectoryPath}/${fileName}`;
      await RNFS.copyFile(imageUri, localPath);

      // 👉 Save local path to AsyncStorage so profile can load instantly
      await AsyncStorage.setItem('profileImage', `file://${localPath}`);
      setProfileImage(`file://${localPath}`);

      // 🔄 Delete old image from S3 if exists
      const keyRes = await axios.get(
        `http://192.168.1.3:7700/api/getProfileImageKey/${data.ObjuserId}`
      );
      const existingKey = keyRes?.data?.ProfileKey;

      if (existingKey) {
        try {
          await axios.delete(
            `https://somprazquiz.digilateral.com/deleteObjectcric`,
            { params: { fileName: existingKey } }
          );
        } catch (deleteErr) {
          console.warn('Failed to delete old image:', deleteErr);
        }
      }

      // 🆕 Get presigned URL for upload
      const presignedResponse = await axios.post(
        'https://somprazquiz.digilateral.com/getPresignedUrlcric',
        { fileName, fileType }
      );
      const presignedUrl = presignedResponse.data.uploadUrl;

      // ☁️ Upload image to S3
      const response = await fetch(imageUri);
      const blob = await response.blob();

      const s3Response = await fetch(presignedUrl, {
        method: 'PUT',
        body: blob,
        headers: { 'Content-Type': fileType },
      });

      if (!s3Response.ok) throw new Error('S3 upload failed');

      // 🔑 Save new key to backend
      await axios.patch(
        `http://192.168.1.3:7700/api/addProfileImage/${data.ObjuserId}`,
        { key: fileName }
      );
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
        `http://192.168.1.3:7700/api/getProfileImageKey/${data.ObjuserId}`,
      );
      const existingKey = keyRes?.data?.ProfileKey;

      if (existingKey) {
        await axios.delete(
          `https://somprazquiz.digilateral.com/deleteObjectcric`,
          {params: {fileName: existingKey}},
        );

        // Remove from backend
        // await axios.patch(
        //   `http://192.168.1.3:7700/api/removeProfileImage/${data.ObjuserId}`,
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
          `http://192.168.1.3:7700/api/getProfileImageKey/${data.ObjuserId}`,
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
          // console.log('playersss', player);
          const key = player.profileImg;
          const id = player._id;
          // console.log('s3 keyyyyy', key);

          if (key && !profileUrls[id]) {
            try {
              const imageAPI = `https://somprazquiz.digilateral.com/downloadObjectcric/${key}`;
              const imageRes = await axios.get(imageAPI);
              if (imageRes.data?.downloadUrl?.url) {
                newUrls[id] = imageRes.data.downloadUrl.url;
                // console.log('got s3 imagessss', newUrls);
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
<AppLayout>
  <KeyboardAvoidingView
    style={{ flex: 1 }}
    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
  >
      {/* Fixed Header Section - No ScrollView wrapper */}
      <ScrollView style={[styles.headerContainer, {display: keyboardVisible && 'none'}]}>
           <TouchableOpacity onPress={()=> navigation.navigate('OnlinePanel')} style={{marginLeft:9}}>
            <Icon name="people" size={28} color="green" />
          </TouchableOpacity>
        <View style={[styles.profileSection, styles.gradientBorder]}>
          
          <LinearGradient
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
          />

       

          <Pressable
            style={styles.docInfo}
            onPress={() => navigation.navigate('Profile')}
          >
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
                    numberOfLines={1}
                  >
                    {actualName}
                  </Text>
                  <Text allowFontScaling={false} style={styles.roleText}>
                    {hq}
                  </Text>
                </View>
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
            </View>
            <View style={styles.ViewStatsText}>
              <Text allowFontScaling={false} style={styles.statsText}>
                My stats
              </Text> 
              <Icon name="chevron-right" size={20} color="black" />
            </View>
          </Pressable>
        </View>
        
        {/* <View style={styles.quizHeader}>
          <Text style={styles.quizText}>QUIZ CATEGORY</Text>
          <TouchableOpacity onPress={() => setModalVisible(true)}>
            <Text style={styles.viewAllText}>View All</Text>
          </TouchableOpacity>
        </View> */}

        {/* <View style={styles.categoryGrid}>
          {quizCategories.slice(0, 3).map((item, index) => (
            <View key={item._id} style={styles.categoryItem}>
              {renderCategoryItem({item, index})}
            </View>
          ))}
        </View> */}
        <Categories quizCategories={quizCategories} selectedCategory={selectedCategory} setSelectedCategory={setSelectedCategory} />   
      </ScrollView>
      {/* Fixed Tabs and Search Section */}
      <View style={{ backgroundColor: '#1C2E6E' }}>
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
              Recent Matches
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
              placeholder="Search by name, avg or economy"
              placeholderTextColor="#888"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>
      </View>

          <View style={styles.tableHeading}>
            <Text style={styles.tableHeadingText}>NAME</Text>
            <View style={styles.tableSubHeading}>
              <Text style={styles.tableHeadingText}>Econ</Text>
              <Text style={styles.tableHeadingText}>Avg</Text>
            </View>
          </View>
      {/* Scrollable Content Area - Only this part scrolls */}
      <View style={{flex: 1, backgroundColor: '#1C2E6E'}}>
        <ScrollView
          style={styles.scrollableContent}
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
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.usersListContent}
            />
          ) : (
            <FlatList
              data={filteredUsers.slice(0, 10)}
              renderItem={renderRecentUserItem}
              scrollEnabled={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.usersListContent}
            />
          )}

          {/* View All Users Button */}
          <TouchableOpacity
            style={styles.viewAllButton}
            onPress={() => setUsersModalVisible(true)}>
            <Text style={styles.viewAllButtonText}>View More</Text>
            <Icon name="chevron-right" size={20} color="#F26F21" />
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* All your existing modals remain the same */}
      <PlayerDetailModal
        player={selectedPlayer}
        setSelectedPlayer={setSelectedPlayer}
        visible={playerDetailModalVisible}
        onClose={() => {
          setSelectedCategory(null)
          setPlayerDetailModalVisible(false)
        }}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        playerRanking={playerRanking}
        setPlayerRanking={setPlayerRanking}
        activeStatTab={activeStatTab}
        setActiveStatTab={setActiveStatTab}
        overAllRank={overAllRank}
        setOverAllRank={setOverAllRank}
        overAllBattingRank={overAllBattingRank}
        setOverAllBattingRank={setOverAllBattingRank}
        wicketRankingList={wicketRankingList}
        scoreRankingList={scoreRankingList}
        selectedPlayer={selectedPlayer}
        questionAvailable={questionAvailable}
        handleSelectOpponent={handleSelectOpponent}
        handleCreateRoom={handleCreateRoom}
        navigation={navigation}
        profileUrls={profileUrls}
      />
      {/* All quiz categories Modal */}
      {/* <Modal
        animationType="slide"
        transparent={true}
        // visible={modalVisible}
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
      </Modal> */}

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
                {activeTab==="All"? "All Users" : "Recent Matches"}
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
            {activeTab === "All" ? (
            <FlatList
              data={filteredUsers}
              renderItem={renderUserItem}
              keyExtractor={item => item._id}
              style={styles.usersList}
              contentContainerStyle={styles.usersListContent}
              nestedScrollEnabled
            /> ): (
              <FlatList
                data={filteredUsers}
                renderItem={renderRecentUserItem}
                keyExtractor={item => item._id}
                style={styles.usersList}
                contentContainerStyle={styles.usersListContent}
                nestedScrollEnabled
              />
            )}
          </View>
        </View>
      </Modal>

      {/* Add question Modal  */}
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

      {/* Fixed Bottom Button ok start batting */}
      <View style={[styles.fixedBottomContainer, { bottom: keyboardVisible ? 30 : 0 }]}>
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
</AppLayout>
);
};


const styles = StyleSheet.create({
  headerContainer: {
    backgroundColor: '#002147',
    padding: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
  },
  profileSection: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    backdropFilter: 'blur(2px)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',

  },
  gradientBorder: {
    borderRadius: responsiveSize(15),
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
    borderTopLeftRadius: responsiveSize(15),
  },
  gradientBottomRight: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: '20%',
    height: responsiveSize(2),
    borderBottomRightRadius: responsiveSize(15),
  },
  gradientBottomLeft: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: '20%',
    height: responsiveSize(2),
    borderBottomRightRadius: responsiveSize(15),
  },
  gradientTopRight: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '20%',
    height: responsiveSize(2),
    borderBottomRightRadius: responsiveSize(15),
  },
  gradientLeftTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: responsiveSize(2),
    height: '50%',
    borderTopLeftRadius: responsiveSize(15),
    borderBottomLeftRadius: responsiveSize(15),
  },
  gradientRightTop: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: responsiveSize(2),
    height: '50%',
    borderTopRightRadius: responsiveSize(15),
    borderBottomRightRadius: responsiveSize(15),
  },

  gradientRightBottom: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: '50%',
    height: responsiveSize(2),
    borderRightBottomRadius: responsiveSize(15),
  },
  gradientLeftBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: '50%',
    height: responsiveSize(2),
    borderBottomRightRadius: responsiveSize(15),
  },
  subContainer: {
    backgroundColor: '#4A399F',
    borderRadius: 4,
    padding: width * 0.04,
  },
  docInfo: {
    width: '100%',
    borderRadius: 5,
    padding: width * 0.04,
  },
  dataContainer: {
    flexDirection: 'row',
    gap: width * 0.04,
    width: "100%"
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
    flexDirection: "row",
    justifyContent: "space-between",
  },
  nameText: {
    fontSize: width * 0.05,
    color: 'white',
    fontWeight: 'bold',
  },
  roleText: {
    fontSize: width * 0.035,
    color: 'white',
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
    backgroundColor: '#004100ff',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    width: '95%',
    backgroundColor: 'rgba(1, 12, 69, 1)',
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
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    backdropFilter: 'blur(2px)',
    borderRadius: 10,
    padding: 7,
    marginBottom: 6,
    justifyContent: 'space-between',
    position: 'relative'
  },
  userItemRecent:{
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    backdropFilter: 'blur(2px)',
    borderRadius: 10,
    padding: 5,
    marginBottom: 8,
    justifyContent: 'space-between',
    position: 'relative'
  },
  userMainInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  userMainInfoRecent: {
    flex: 1,
  },
  userName: {
    color: 'white',
    fontSize: 14,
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
    flexShrink: 1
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
    // fontWeight: 'bold',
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
  userScore: {
    color: '#888',
    fontSize: 12,
  },
  viewAllButton: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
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
  },
  statsText: {
    fontWeight: 'bold',
    color: 'black',
  },
  nameContainer: {
    flex:1,
  },
  teamLogoSmall: {
    width: 45,
    height: 45,
    borderRadius: 15,
    borderColor: '#e0e0e0',
  },
  imageContainerStatus: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute', 
    left: '55%',
    transform: [{ translateX: -50 }]
  },
  status: {
    width: 24, // adjust to your image size
    height: 24,
    resizeMode: 'contain',
  },
  resultText: {
    position: 'absolute',
    top: 4, // distance from top
    fontSize: 10,
    fontWeight: 'bold',
    color: '#fff',
  },
  teamLogoTable: {
    width: 30,
    height: 35,
    position: 'absolute', 
    left: '65%', 
    transform: [{ translateX: -50 }]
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
    marginBottom: 5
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
    // flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 36,
    backgroundColor: '#1C2E6E',
  },

  tableHeadingText: {
    color: 'rgba(255, 255, 255, 0.3)',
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
  viewButton:{
    backgroundColor: "#F26F21",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 100,
    marginRight: 5
  },
  viewButtonText: {
    color: "white",
    fontSize: 13,
  }
});

export default QuizCategory;
