import AsyncStorage from '@react-native-async-storage/async-storage';
import {useNavigation} from '@react-navigation/native';
import axios from 'axios';
import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Alert,
  ScrollView,
  SafeAreaView,
  Modal,
  FlatList,
  AppState,
  TextInput,
  Image,
  Animated,
  Easing,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import BackButton from './BackButton';
import LinearGradient from 'react-native-linear-gradient';
import Tts from 'react-native-tts';
import {io} from 'socket.io-client';
import Video from 'react-native-video';

const {width, height} = Dimensions.get('window');

const QuizGame = ({route}) => {
  const {questions, opponent} = route.params;
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(180);
  const [gameOver, setGameOver] = useState(false);
  const [selectedOption, setSelectedOption] = useState(null);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [opponentName, setOpponentName] = useState('');
  const [passedQuestions, setPassedQuestions] = useState([]);
  const [answeredQuestions, setAnsweredQuestions] = useState([]);
  const [screenData, setScreenData] = useState(Dimensions.get('window'));

  const [foursCount, setFoursCount] = useState(0);
  const [sixesCount, setSixesCount] = useState(0);
  const [outCount, setOutCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [dotCount, setDotCount] = useState(0);
  const [gameStartTime, setGameStartTime] = useState(Date.now());
  const outCountRef = useRef(0);

  const [showContinueModal, setShowContinueModal] = useState(false);
  const [usersList, setUsersList] = useState([]);
  const [showUsersModal, setShowUsersModal] = useState(false);
  const [sesstionCount, setSessionCount] = useState(1);
  const [searchQuery, setSearchQuery] = useState();

  // Store all completed games data
  const [completedGames, setCompletedGames] = useState([]);
  const [sessionTotalScore, setSessionTotalScore] = useState(0);

  const [currentOpponent, setCurrentOpponent] = useState(opponent);
  const [isDeclared, setIsDeclared] = useState(false);
  const [isMultiGameSession, setIsMultiGameSession] = useState(false);
  const [totalSessionPasses, setTotalSessionPasses] = useState(0);
  const [showGameOverModal, setShowGameOverModal] = useState(false);
  const [gameOverMessage, setGameOverMessage] = useState('');
  const [sessionSummary, setSessionSummary] = useState({
    totalGames: 0,
    totalScore: 0,
  });
  const [currentQuestions, setCurrentQuestions] = useState(questions);
  const [reportModal, setReportModal] = useState(false);
  const [reportText, setReportText] = useState('');

  const [animationValue] = useState(new Animated.Value(0));
  const [showHitAnimation, setShowHitAnimation] = useState(false);
  const [hitType, setHitType] = useState(null); // '4', '6', or 'out'

  const [pitchAnimation] = useState(new Animated.Value(0));
  const [crowdAnimation] = useState(new Animated.Value(0));
  const [profileUrls, setProfileUrls] = useState({});

  const [profileImage, setProfileImage] = useState(null);
  const [opponentImage, setOpponentImage] = useState(null);
  const [uploading, setUploading] = useState(true);
  const [reportSubmittedModal, setReportSubmittedModal] = useState(false);

  const currentQuestion = currentQuestions[currentQuestionIndex];
  const navigation = useNavigation();
  const appState = useRef(AppState.currentState);

  const [crowdCheer, setCrowdCheer] = useState(false);
  const [wicketAnimation, setWicketAnimation] = useState(false);
  const [boundaryAnimation, setBoundaryAnimation] = useState(false);
  const [weatherEffect, setWeatherEffect] = useState('sunny');

  const [stumpsAnimation] = useState(new Animated.Value(0));
  const [boundaryRopeAnimation] = useState(new Animated.Value(0));
  const [scoreBoardAnimation] = useState(new Animated.Value(0));
  const [crowdWaveAnimation] = useState(new Animated.Value(0));

  const [showPauseModal, setShowPauseModal] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const [matchId, setMatchId] = useState(null);

  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaError, setMediaError] = useState(false);

  const isDotRef = useRef(false);
  const scrollViewRef = useRef();
  const wicketUpdatedRef = useRef(false);
  const socket = io('http://192.168.1.15:7700');
  const bowlingSpeeds = [126, 132, 140, 138, 128, 134, 136, 144, 131, 129];
  const [randomSpeed, setRandomSpeed] = useState(null);
  useEffect(() => {
    const speed =
      bowlingSpeeds[Math.floor(Math.random() * bowlingSpeeds.length)];
    setRandomSpeed(speed);
  }, [currentQuestionIndex]);

  useEffect(() => {
    // Pitch rolling animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pitchAnimation, {
          toValue: 1,
          duration: 8000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(pitchAnimation, {
          toValue: 0,
          duration: 8000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ]),
    ).start();

    // Crowd cheering animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(crowdAnimation, {
          toValue: 1,
          duration: 3000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(crowdAnimation, {
          toValue: 0,
          duration: 3000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, []);

  const triggerAnimation = type => {
    setHitType(type);
    setShowHitAnimation(true);
    animationValue.setValue(0);

    // Trigger additional animations based on shot type
    if (type === '4') {
      setBoundaryAnimation(true);
      setCrowdCheer(true);
      Animated.timing(boundaryRopeAnimation, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }).start(() => {
        setBoundaryAnimation(false);
      });
    } else if (type === '6') {
      setCrowdCheer(true);
      Animated.timing(crowdWaveAnimation, {
        toValue: 1,
        duration: 1500,
        useNativeDriver: true,
      }).start();
    } else if (type === 'out') {
      setWicketAnimation(true);
      Animated.timing(stumpsAnimation, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }).start(() => {
        setWicketAnimation(false);
      });
    }

    // Score board animation
    Animated.timing(scoreBoardAnimation, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start(() => {
      setTimeout(() => {
        Animated.timing(scoreBoardAnimation, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }).start();
      }, 1000);
    });

    // Original animation sequence
    Animated.sequence([
      Animated.timing(animationValue, {
        toValue: 1,
        duration: 500,
        easing: Easing.elastic(1),
        useNativeDriver: true,
      }),
      Animated.delay(1000),
      Animated.timing(animationValue, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setShowHitAnimation(false);
      setCrowdCheer(false);
      if (type === 'out') {
        endGame('Wrong answer!', true);
      } else {
        moveToNextQuestion();
      }
    });
  };

  useEffect(() => {
    const onChange = result => {
      setScreenData(result.window);
    };
    const subscription = Dimensions.addEventListener('change', onChange);
    return () => subscription?.remove();
  }, []);

  useEffect(() => {
    if (timeLeft > 0 && !gameOver && !showPauseModal && !isPaused) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (!gameOver && !showPauseModal && !isPaused) {
      endGame('Time Up! Innings Over');
    }
  }, [timeLeft, gameOver, showPauseModal, isPaused]);

  const handleTimerPress = () => {
    setIsPaused(true); // Pause the timer
  };

  const handlePause = () => {
    setIsPaused(false); // Resume the timer
  };

  useEffect(() => {
    const getOpponentName = async () => {
      const userData = await AsyncStorage.getItem('userData');
      const usersMatchID = await AsyncStorage.getItem('MatchId');
      const data = JSON.parse(userData);
      setMatchId(JSON.parse(usersMatchID));
      setOpponentName(data.Name);
    };
    getOpponentName();
  }, []);

  useEffect(() => {
    if (currentQuestionIndex === 6 && !gameOver && !showContinueModal) {
      // Store current game data before showing continue modal
      storeCurrentGameData();
      setShowContinueModal(true);
      setIsMultiGameSession(true);
    }
  }, [currentQuestionIndex]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        // App came to foreground
      } else if (nextAppState.match(/inactive|background/)) {
        if (!gameOver) {
          endGame('Game ended - app closed');
        }
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, [gameOver]);

  const storeCurrentGameData = () => {
    const gameEndTime = Date.now();
    const timePlayed = Math.floor((gameEndTime - gameStartTime) / 1000);
    // console.log('upar before sending', dotToSend);
    const currentGameData = {
      Score: score.toString(),
      Category: questions[0]?.category || 'General',
      BallsCount: currentQuestionIndex.toString(), // 6 balls completed
      Time: timePlayed.toString(),
      OpponentName: currentOpponent?.Name || 'Opponent',
      FoursCount: foursCount.toString(),
      SixCount: sixesCount.toString(),
      OutCount: outCount.toString(),
      TotalCorrectCount: correctCount.toString(),
      TotalDotCount: dotCount.toString(),
      IsDeclared: isDeclared.toString(),
    };

    console.log('Storing current game data:', currentGameData);

    setCompletedGames(prevGames => [...prevGames, currentGameData]);
    setSessionTotalScore(prevTotal => prevTotal + score);
  };

  const handleOptionSelect = (option, index) => {
    if (gameOver || showResult) return;
    setSelectedOption(option);
    setSelectedOptionIndex(index);

    scrollViewRef.current?.scrollTo({
      y: 150,
      animated: true,
    });
  };

  const handleHit = () => {
    if (!selectedOption || gameOver || showResult) return;

    setShowResult(true);

    setTimeout(() => {
      const isCorrect = selectedOption.isCorrect;
      const points = parseInt(currentQuestion.Points) || 10;

      if (isCorrect) {
        // Batch state updates
        const newScore = score + points;
        setScore(newScore);
        setCorrectCount(prev => prev + 1);
        setAnsweredQuestions(prev => [...prev, currentQuestionIndex]);

        // Local variables to track latest counts
        let updatedFours = foursCount;
        let updatedSixes = sixesCount;

        if (points === 4) {
          updatedFours += 1;
          setFoursCount(updatedFours);
        }
        if (points === 6) {
          updatedSixes += 1;
          setSixesCount(updatedSixes);
        }

        // Send everything including sixes and fours
        sendScoreUpdate(
          matchId,
          sessionTotalScore + newScore,
          (currentQuestionIndex % 6) + 1,
          updatedSixes,
          updatedFours,
        );

        triggerAnimation(points.toString());
      } else {
        // Wicket handling - single source of truth
        wicketCount();
        const newOutCount = outCount + 1;
        setOutCount(newOutCount);
        outCountRef.current = newOutCount;

        // updateBowlerStats(true);
        triggerAnimation('out');
      }
    }, 1500);

    scrollViewRef.current?.scrollTo({
      y: -150,
      animated: true,
    });
  };

  const wicketCount = async () => {
    try {
      const totalRunGiven = sessionTotalScore + score;

      console.log('wickets before sending', totalRunGiven);
      console.log('wickets before sending1', sessionTotalScore);
      console.log('wickets before sending2', score);
      console.log('wickets before sending session', sesstionCount);
      console.log('questionss', questions);
      console.log('questionss22', questions[0]?.category);

      const response = await axios.patch(
        `http://192.168.1.15:7700/api/addWicketCount/${currentOpponent._id}`,
        {
          totalRunGiven: totalRunGiven.toString(),
          totalOverBowled: sesstionCount,
          categoryName: questions[0]?.category,
        },
      );

      if (response?.data?.success) {
        console.log("Bowler's wicket count updated:", response.data);
        wicketCountPerQuestion();
      } else {
        console.warn('Wicket update response:', response.data);
      }
    } catch (error) {
      console.log("Error while updating bowler's wicket count:", error.message);
    }
  };

  const handlePass = () => {
    if (gameOver) return;

    const totalPassesInSession = totalSessionPasses + 1;
    const newDotCount = dotCount + 1;

    // Update session state
    setPassedQuestions([...passedQuestions, currentQuestionIndex]);
    setTotalSessionPasses(totalPassesInSession);
    setDotCount(newDotCount); // ensure +1 is committed immediately

    if (totalPassesInSession >= 3) {
      console.log('Final dot count:', dotCount);
      isDotRef.current = true;
      endGame('Maximum dot balls reached');
      return;
    }

    if (currentQuestionIndex < questions.length - 1) {
      moveToNextQuestion();
    } else {
      endGame('Quiz completed!');
    }

    scrollViewRef.current?.scrollTo({
      y: -150,
      animated: true,
    });
  };

  const moveToNextQuestion = () => {
    const newIndex = currentQuestionIndex + 1;
    setCurrentQuestionIndex(newIndex);
    setSelectedOption(null);
    setSelectedOptionIndex(null);
    setShowResult(false);
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get(
        'http://192.168.1.15:7700/api/getAllUsers',
      );
      setUsersList(response.data);
      console.log('Fetched users from:', response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
      Alert.alert('Error', 'Failed to fetch users list');
    }
  };

  const calculateBowlerStats = player => {
    const economy = (player.totalRunGiven || 0) / (player.totalOverBowled || 1);
    const average = (player.totalRunGiven || 0) / (player.WicketCount || 1);
    return {
      economy: economy.toFixed(2),
      average: average.toFixed(2),
    };
  };

  const endGame = async (message, skipUpdateStats = false) => {
    const dotToSend = isDotRef.current ? dotCount + 1 : dotCount;
    if (gameOver) return;
    setGameOver(true);
    handleEndLiveMatch();
    if (!showContinueModal && !skipUpdateStats) {
      try {
        await updateBowlerStats();
      } catch (error) {
        console.error('Final update failed:', error);
      }
    }

    // Store current game data if not already stored
    let finalCompletedGames = [...completedGames];
    let finalSessionScore = sessionTotalScore;

    if (
      currentQuestionIndex > 0 &&
      !completedGames.some(
        game =>
          game.OpponentName === (currentOpponent?.Name || 'Opponent') &&
          parseInt(game.BallsCount) === currentQuestionIndex,
      )
    ) {
      const gameEndTime = Date.now();
      const timePlayed = Math.floor((gameEndTime - gameStartTime) / 1000);
      console.log('before sendinggggg', dotToSend.toString());
      const finalGameData = {
        Score: score.toString(),
        Category: questions[0]?.category || 'General',
        BallsCount: currentQuestionIndex.toString(),
        Time: timePlayed.toString(),
        OpponentName: currentOpponent?.Name || 'Opponent',
        FoursCount: foursCount.toString(),
        SixCount: sixesCount.toString(),
        OutCount: outCount.toString(),
        TotalCorrectCount: correctCount.toString(),
        TotalDotCount: dotToSend.toString(),
        IsDeclared: isDeclared.toString(),
      };

      finalCompletedGames = [...completedGames, finalGameData];
      finalSessionScore = sessionTotalScore + score;
    }

    setGameOverMessage(message);
    setSessionSummary({
      totalGames: finalCompletedGames.length,
      totalScore: finalSessionScore,
    });

    // Send all game data to API
    if (finalCompletedGames.length > 0) {
      try {
        const userData = await AsyncStorage.getItem('userData');
        const {ObjuserId} = JSON.parse(userData);

        // Loop through all completed games and send each one
        for (let i = 0; i < finalCompletedGames.length; i++) {
          const gameData = finalCompletedGames[i];
          try {
            await axios.patch(
              `http://192.168.1.15:7700/api/addScoreUser/${ObjuserId}`,
              gameData,
            );
          } catch (err) {
            console.error(`Error saving game ${i + 1}:`, err);
          }
        }

        // Show success modal
        setShowGameOverModal(true);
      } catch (error) {
        console.error('Error saving scores:', error);
        // Show error modal
        setGameOverMessage(`${message}\n(Some scores may not have been saved)`);
        setShowGameOverModal(true);
      }
    } else {
      setShowGameOverModal(true);
    }
  };

  const updateBowlerStats = async (isWicket = false) => {
    console.log('getting called on wicket too');
    console.log('getting called on wicket to', sessionTotalScore);
    console.log('getting called on wicket t', score);

    try {
      const payload = {
        totalRunGiven: score.toString(),
        totalOverBowled: sesstionCount,
        category: questions[0]?.category,
      };

      if (isWicket && !wicketUpdatedRef.current) {
        payload.wickets = 1;
        wicketUpdatedRef.current = true;
      }

      await axios.patch(
        `http://192.168.1.15:7700/api/perOverUpdation/${currentOpponent._id}`,
        payload,
      );
    } catch (error) {
      console.error('Bowler stats update failed:', error);
      throw error;
    }
  };

  const handleContinue = async continuePlaying => {
    setShowContinueModal(false);
    wicketUpdatedRef.current = false; // Reset wicket flag

    if (!continuePlaying) {
      try {
        await updateBowlerStats();
        await endGame('Game ended by player');
      } catch {
        await endGame('Game ended (stats may not have saved)');
      }
      return;
    }

    try {
      await updateBowlerStats();

      if (totalSessionPasses >= 3) {
        await endGame('Maximum Dot ball reached');
        return;
      }

      // Increment session count before fetching users
      const newSessionCount = sesstionCount + 1;
      setSessionCount(newSessionCount);

      await fetchUsers();
      setShowUsersModal(true);
    } catch (error) {
      Alert.alert('Error', 'Continue with next over anyway?', [
        {
          text: 'Yes',
          onPress: () => {
            setSessionCount(prev => prev + 1);
            fetchUsers();
            setShowUsersModal(true);
          },
        },
        {text: 'No'},
      ]);
    }
  };

  const wicketCountPerQuestion = async () => {
    try {
      const response = await axios.post(
        `http://192.168.1.15:7700/api/wicketCountPerQuestion`,
        {
          questionId: currentQuestions[currentQuestionIndex]._id,
          bowlerId: currentOpponent._id,
        },
      );
      if (response.data.success) {
        console.log('Wicket count per question updated successfully');
      }
    } catch (error) {
      console.error('Error updating wicket count per question:', error);
    }
  };

  const nextInningsForLive = async selectedUser => {
    console.log('agla player', selectedUser);
    try {
      const response = await axios.patch(
        `http://192.168.1.15:7700/api/newInnings`,
        {
          nextBowler: selectedUser,
          matchId: matchId,
        },
      );

      if (response) {
        console.log('Next innings updated successfully', response.data);
      }
    } catch (error) {
      console.log('Error updating next innings:', error);
    }
  };

  const handleUserSelect = selectedUser => {
    console.log('selected user', selectedUser);
    setShowUsersModal(false);
    setCurrentOpponent(selectedUser);

    nextInningsForLive(selectedUser);
    // ✅ Update questions using state
    if (selectedUser.Questions && selectedUser.Questions.length > 0) {
      setCurrentQuestions(selectedUser.Questions);
    } else {
      console.warn('Selected user has no questions:', selectedUser);
      // Handle case where user has no questions
      // You might want to show an alert or use default questions
    }

    // Reset current game states for new match
    setCurrentQuestionIndex(0);
    setScore(0);
    setTimeLeft(180);
    setSelectedOption(null);
    setSelectedOptionIndex(null);
    setShowResult(false);
    setPassedQuestions([]);
    setAnsweredQuestions([]);
    setFoursCount(0);
    setSixesCount(0);
    setOutCount(0);
    outCountRef.current = 0;
    setCorrectCount(0);
    setDotCount(0);
    setGameOver(false);
    setIsDeclared(false);
    setGameStartTime(Date.now());
  };

  const handleDeclare = () => {
    setIsDeclared(true);
    endGame('Innings declared by player');
  };

  // Calculate responsive dimensions
  const isSmallScreen = screenData.height < 700;
  const isMediumScreen = screenData.height < 900;
  const ballSize = isSmallScreen ? 24 : isMediumScreen ? 20 : 20;
  const ballsPerRow = Math.floor((screenData.width - 80) / (ballSize + 10));

  const getCricketBallRows = () => {
    const rows = [];
    for (let i = 0; i < currentQuestions.length; i += ballsPerRow) {
      rows.push(currentQuestions.slice(i, i + ballsPerRow));
    }
    return rows;
  };

  const cricketBallRows = getCricketBallRows();
  const shouldShowDeclareButton = isMultiGameSession;

  const handleReportSubmit = async () => {
    try {
      if (!reportText.trim()) {
        Alert.alert('Error', 'Please enter your report description');
        return;
      }
      console.log('curr ques', currentQuestions[currentQuestionIndex]);
      const response = await axios.post(
        `http://192.168.1.15:7700/api/reportQuestionByUser/${currentQuestions[currentQuestionIndex]?._id}`,
        {
          Query: reportText,
        },
      );

      if (response.data.success) {
        // Alert.alert('Success', 'Thank you for reporting this question');
        setReportSubmittedModal(true);
        setReportModal(false);
        setReportText('');
        // endGame('Please Start a new game');
        moveToNextQuestion();
      }
    } catch (error) {
      console.error('Error reporting question:', error);
      Alert.alert('Error', 'Failed to submit report');
    }
  };

  const handleEndLiveMatch = async () => {
    try {
      const response = await axios.patch(
        `http://192.168.1.15:7700/api/endLiveMatch`,
        {
          matchId: matchId,
        },
      );

      if (response) {
        console.log('Match ended successfully', response.data);
      }
    } catch (error) {
      console.log('Error ending live match:', error);
    }
  };

  useEffect(() => {
    const getKeyAndImage = async () => {
      try {
        const userData = await AsyncStorage.getItem('userData');
        const data = JSON.parse(userData);

        // 1. Logged-in user's image
        let userProfileUrl = null;
        const keyRes = await axios.get(
          `http://192.168.1.15:7700/api/getProfileImageKey/${data.ObjuserId}`,
        );
        if (keyRes?.data?.ProfileKey) {
          // const imageAPI = `https://somprazquiz.digilateral.com/downloadObjectcric/${keyRes.data.ProfileKey}`;
          const imageAPI = "";
          const imageRes = await axios.get(imageAPI);
          userProfileUrl = imageRes?.data?.downloadUrl?.url || null;
        }

        // 2. Opponent's image
        let opponentProfileUrl = null;
        if (currentOpponent?.profileImgKey) {
          // const oppImageAPI =  `https://somprazquiz.digilateral.com/downloadObjectcric/${currentOpponent.profileImgKey}`;
          const oppImageAPI = "";
          const oppImageRes = await axios.get(oppImageAPI);
          opponentProfileUrl = oppImageRes?.data?.downloadUrl?.url || null;
        }

        // Set both profile images in state
        setProfileImage(userProfileUrl); // for user
        setOpponentImage(opponentProfileUrl); // for opponent (make sure you have this useState)
      } catch (error) {
        console.log('Error getting image(s)', error);
      } finally {
        setUploading(false);
      }
    };

    getKeyAndImage();
  }, [currentOpponent]);

  const ProfileImage = ({imageUrl, size = 40}) => {
    return imageUrl ? (
      <Image
        source={{uri: imageUrl}}
        style={{width: size, height: size, borderRadius: size / 2}}
      />
    ) : (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: '#ccc',
          justifyContent: 'center',
          alignItems: 'center',
        }}>
        <Icon name="person" size={size * 0.6} color="#fff" />
      </View>
    );
  };

  const CricketStadiumBackground = () => {
    return (
      <View style={styles.stadiumContainer}>
        {/* Sky gradient */}
        <LinearGradient
          colors={
            weatherEffect === 'evening'
              ? ['#FF6B35', '#F7931E', '#87CEEB']
              : ['#87CEEB', '#98D8E8', '#B8E6B8']
          }
          style={styles.skyGradient}
        />

        {/* Stadium stands */}
        <View style={styles.stadiumStands}>
          <Animated.View
            style={[
              styles.crowdSection,
              {
                transform: [
                  {
                    translateY: crowdWaveAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -3],
                    }),
                  },
                ],
              },
            ]}>
            <View style={styles.crowdDots}>
              {[...Array(20)].map((_, i) => (
                <View
                  key={i}
                  style={[
                    styles.crowdDot,
                    {backgroundColor: i % 3 === 0 ? '#FF6B35' : '#4A90E2'},
                  ]}
                />
              ))}
            </View>
          </Animated.View>
        </View>

        {/* Floodlights */}
        <View style={styles.floodlights}>
          <View style={styles.floodlight} />
          <View style={styles.floodlight} />
          <View style={styles.floodlight} />
        </View>
      </View>
    );
  };

  const LiveScoreboard = () => {
    return (
      <Animated.View
        style={[
          newBg.liveScoreboard,
          {
            transform: [
              {
                scale: scoreBoardAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 1.05],
                }),
              },
            ],
          },
        ]}>
        {/* Player VS Player Header */}
        <View style={styles.headerContainer}>
          <View style={styles.opponentContainer}>
            <View style={styles.playerVsContainer}>
              <View style={styles.playerInfo}>
                <ProfileImage imageUrl={profileImage} />
                <View style={styles.playerDetails}>
                  <Text allowFontScaling={false} style={styles.nameText}>
                    {opponentName?.split(' ')[0] || ''}
                  </Text>
                  <Text allowFontScaling={false} style={styles.roleText}>
                    Batsman
                  </Text>
                </View>
              </View>

              <Image
                source={require('../../../assets/vs.png')}
                style={styles.vsIcon}
              />

              <View style={styles.playerInfo}>
                <ProfileImage imageUrl={opponentImage} />
                <View style={styles.playerDetails}>
                  <Text allowFontScaling={false} style={styles.nameText}>
                    {currentOpponent?.Name?.split(' ')[0] || 'Opponent'}
                  </Text>
                  <Text allowFontScaling={false} style={styles.roleText}>
                    Bowler
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Live Match Header */}
        <View style={newBg.scoreboardHeader}>
          <View style={newBg.liveIndicator}>
            <View style={newBg.liveDot} />
            <Text allowFontScaling={false} style={newBg.liveText}>
              LIVE
            </Text>
          </View>
          <View style={styles.progressMainContainer}>
            {cricketBallRows.map((row, rowIndex) => (
              <View key={rowIndex} style={styles.progressRowContainer}>
                {row.map((question, questionIndexInRow) => {
                  const questionIndex =
                    rowIndex * ballsPerRow + questionIndexInRow;
                  const points = question.Points || 10;
                  const isSpecialPoints = points === '4' || points === '6';

                  let backgroundColor;
                  if (
                    answeredQuestions.includes(questionIndex) ||
                    passedQuestions.includes(questionIndex)
                  ) {
                    backgroundColor = isSpecialPoints ? '#FF0000' : '#0067AB';
                  } else {
                    backgroundColor = '#0067AB';
                  }

                  return (
                    <View
                      key={questionIndex}
                      style={[
                        styles.cricketBall,
                        {
                          width: ballSize,
                          height: ballSize,
                          borderRadius: ballSize / 2,
                          backgroundColor: backgroundColor,
                          borderWidth:
                            questionIndex <= currentQuestionIndex ? 2 : 1,
                          borderColor:
                            questionIndex === currentQuestionIndex
                              ? '#FFD700'
                              : questionIndex < currentQuestionIndex
                              ? '#2E8B57'
                              : '#333',
                        },
                      ]}>
                      <View style={styles.ballStitching} />
                      <View
                        style={[
                          styles.ballStitching,
                          styles.ballStitchingVertical,
                        ]}
                      />

                      {answeredQuestions.includes(questionIndex) && (
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.ballText,
                            {fontSize: isSmallScreen ? 8 : 10},
                          ]}>
                          {points}
                        </Text>
                      )}

                      {passedQuestions.includes(questionIndex) && (
                        <Image
                          source={require('../../../assets/whiteBall.png')} // Replace with your PNG path
                          style={[
                            styles.ballImage,
                            {
                              width: ballSize * 0.4,
                              height: ballSize * 0.4,
                            },
                          ]}
                          resizeMode="contain"
                        />
                      )}
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        </View>

        {/* Scoreboard Content */}
        <View style={newBg.scoreboardContent}>
          <View style={newBg.teamScore}>
            <Text allowFontScaling={false} style={newBg.teamName}>
              {opponentName?.split(' ')[0]}
            </Text>
            <Text allowFontScaling={false} style={newBg.score}>
              {sessionTotalScore + score}
            </Text>
          </View>

          <View style={newBg.matchInfo}>
            <Text allowFontScaling={false} style={newBg.oversInfo}>
              Over {Math.floor(currentQuestionIndex / 6) + 1}
            </Text>
            <Text allowFontScaling={false} style={newBg.ballInfo}>
              Ball {(currentQuestionIndex % 6) + 1}
            </Text>
          </View>

          <View style={newBg.statsContainer}>
            <View style={newBg.statItem}>
              <Text allowFontScaling={false} style={newBg.statLabel}>
                4s
              </Text>
              <Text allowFontScaling={false} style={newBg.statValue}>
                {foursCount}
              </Text>
            </View>
            <View style={newBg.statItem}>
              <Text allowFontScaling={false} style={newBg.statLabel}>
                6s
              </Text>
              <Text allowFontScaling={false} style={newBg.statValue}>
                {sixesCount}
              </Text>
            </View>
            <View style={newBg.statItem}>
              <Text allowFontScaling={false} style={newBg.statLabel}>
                Dots
              </Text>
              <Text allowFontScaling={false} style={newBg.statValue}>
                {dotCount}
              </Text>
            </View>
          </View>
        </View>
      </Animated.View>
    );
  };

  const commentaryPhrases = {
    correct: {
      1: ['Nice single!', 'Quick run taken.', 'They get one run.'],
      4: [
        "That's four! Beautiful shot.",
        'Hit to the boundary for four!',
        "Great timing, it's a four.",
      ],
      6: [
        'Six runs! What a hit!',
        "That's out of the ground!",
        'Big six! Smashed it!',
      ],
    },
    incorrect: ["That's out!", 'Wicket down!', 'Clean bowled!', 'Caught out!'],
  };

  const CricketCommentary = () => {
    const getCommentary = () => {
      if (showResult && selectedOption) {
        const points = currentQuestion.Points
          ? parseInt(currentQuestion.Points)
          : 1;

        if (selectedOption.isCorrect) {
          const options =
            commentaryPhrases.correct[points] || commentaryPhrases.correct[1];
          return options[Math.floor(Math.random() * options.length)];
        } else {
          return commentaryPhrases.incorrect[
            Math.floor(Math.random() * commentaryPhrases.incorrect.length)
          ];
        }
      }

      return ''; // No commentary if no result yet
    };

    // return (
    //   <View style={styles.commentaryBox}>
    //     <View style={styles.commentaryHeader}>
    //       <Icon name="mic" size={16} color="#FF6B35" />
    //       <Text allowFontScaling={false}  style={styles.commentaryLabel}>COMMENTARY</Text>
    //     </View>
    //     <Text allowFontScaling={false}  style={styles.commentaryText}>{getCommentary()}</Text>
    //   </View>
    // );
  };

  useEffect(() => {
    const currentHour = new Date().getHours();
    if (currentHour >= 18 || currentHour <= 6) {
      setWeatherEffect('evening');
    } else {
      setWeatherEffect('sunny');
    }
  }, []);

  useEffect(() => {
    // Crowd wave animation
    const crowdWave = () => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(crowdWaveAnimation, {
            toValue: 1,
            duration: 2000,
            useNativeDriver: true,
          }),
          Animated.timing(crowdWaveAnimation, {
            toValue: 0,
            duration: 2000,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    };

    crowdWave();
  }, []);

  useEffect(() => {
    Tts.setDefaultLanguage('en-gb-x-gbg-network');
    Tts.setDefaultRate(0.5);
    Tts.setDefaultPitch(1.1);

    const startListener = Tts.addEventListener('tts-start', e =>
      console.log('start', e),
    );
    const finishListener = Tts.addEventListener('tts-finish', e =>
      console.log('finish', e),
    );
    const cancelListener = Tts.addEventListener('tts-cancel', e =>
      console.log('cancel', e),
    );

    return () => {
      startListener.remove();
      finishListener.remove();
      cancelListener.remove();
      Tts.stop();
    };
  }, []);

  useEffect(() => {
    if (showResult && selectedOption) {
      const points = currentQuestion.Points
        ? parseInt(currentQuestion.Points)
        : 1;

      let ttsText = '';
      if (selectedOption.isCorrect) {
        const options =
          commentaryPhrases.correct[points] || commentaryPhrases.correct[1];
        ttsText = options[Math.floor(Math.random() * options.length)];
      } else {
        ttsText =
          commentaryPhrases.incorrect[
            Math.floor(Math.random() * commentaryPhrases.incorrect.length)
          ];
      }

      Tts.stop();
      Tts.speak(ttsText);
    } else {
      Tts.stop();
    }
  }, [showResult, selectedOption, currentQuestion]);

  // Tts.voices().then(voices => {
  //   console.log('Available voices:', voices);
  // });

  // 📍Call this every time the batsman scores or bowler bowls
  const sendScoreUpdate = (matchId, batsmanRuns, bowlerBalls, sixes, fours) => {
    console.log(
      'getting live socket data',
      matchId,
      batsmanRuns,
      bowlerBalls,
      sixes,
      fours,
    );

    socket.emit('update-score', {
      matchId,
      updatedData: {
        batsman: {
          runs: batsmanRuns,
          sixes: sixes,
          fours: fours,
        },
        bowler: {
          balls: bowlerBalls,
        },
      },
    });
  };

  const getMediaUrl = mediaUrl => {
    if (!mediaUrl) return null;
    console.log("media url", mediaUrl);
    return `http://192.168.1.15:7700/uploads/${mediaUrl}`;
  };

  const renderQuestionMedia = () => {
    if (!currentQuestion?.mediaType || !currentQuestion?.mediaUrl) {
      return null;
    }

    const mediaUrl = getMediaUrl(currentQuestion.mediaUrl);

    if (currentQuestion.mediaType === 'image') {
      return (
        <View style={styles.mediaContainer}>
          {mediaLoading && (
            <ActivityIndicator
              size="large"
              color="#F26F21"
              style={styles.mediaLoader}
            />
          )}
          {mediaError ? (
            <Text style={styles.mediaError}>Failed to load image</Text>
          ) : (
            <Image
              source={{uri: mediaUrl}}
              style={styles.questionImage}
              onLoadStart={() => setMediaLoading(true)}
              onLoad={() => setMediaLoading(false)}
              onError={() => {
                setMediaLoading(false);
                setMediaError(true);
              }}
              resizeMode="contain"
            />
          )}
        </View>
      );
    }

    if (currentQuestion.mediaType === 'video') {
      return (
        <View style={styles.mediaContainer}>
          {mediaLoading && (
            <ActivityIndicator
              size="large"
              color="#F26F21"
              style={styles.mediaLoader}
            />
          )}
          {mediaError ? (
            <Text style={styles.mediaError}>Failed to load video</Text>
          ) : (
            <Video
              source={{uri: mediaUrl}}
              style={styles.questionVideo}
              controls={true}
              paused={true}
              muted={true}
              resizeMode="contain"
              onLoadStart={() => setMediaLoading(true)}
              onLoad={() => setMediaLoading(false)}
              onError={() => {
                setMediaLoading(false);
                setMediaError(true);
              }}
            />
          )}
        </View>
      );
    }

    return null;
  };

  useEffect(() => {
    if (currentQuestion?.mediaType) {
      setMediaLoading(false);
      setMediaError(false);
    }
  }, [currentQuestion?.mediaUrl]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.papaContainer}>
        <BackButton style={styles.backButton} />
        <CricketStadiumBackground />
        <ScrollView
          ref={scrollViewRef}
          style={styles.container}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={false}>
          <LiveScoreboard />
          <View style={styles.scoreContainer}>
            {/* <Text allowFontScaling={false}  style={styles.scoreText}>
              Score: {sessionTotalScore + score}
            </Text> */}
          </View>

          <View style={styles.questionCard}>
            {/* Background Image */}
            {/* <Image
              source={require('../../../assets/newbgimg.jpg')}
              style={styles.questionBgImage}
              resizeMode="cover"
            /> */}

            {/* Question Content */}
            <View style={styles.questionContent}>
              <View style={styles.questionContainerText}>
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.questionLabel,
                    {fontSize: isSmallScreen ? 12 : 14},
                  ]}>
                  DELIVERY: {randomSpeed} KM/H
                </Text>

                <TouchableOpacity
                  style={styles.smallDeclareButton}
                  onPress={handleDeclare}
                  disabled={gameOver || showResult}>
                  <Text
                    allowFontScaling={false}
                    style={styles.smallDeclareButtonText}>
                    Declare
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Add this line to render media */}
              {renderQuestionMedia()}

              <Text
                allowFontScaling={false}
                style={[
                  styles.questionText,
                  {fontSize: isSmallScreen ? 14 : 16},
                ]}>
                {currentQuestion?.question}
              </Text>
            </View>
          </View>
          <CricketCommentary />
          <TouchableOpacity
            style={styles.reportContainer}
            onPress={() => {
              setReportModal(true);
            }}>
            <Text allowFontScaling={false} style={styles.reportText}>
              Report
            </Text>
            <Icon name="error-outline" size={24} color="red" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.timerContainer}
            // onPress={handleTimerPress}
            activeOpacity={0.7}>
            <Text
              allowFontScaling={false}
              style={[styles.timerText, {fontSize: isSmallScreen ? 16 : 18}]}>
              {timeLeft} SEC
            </Text>
          </TouchableOpacity>

          <Text
            allowFontScaling={false}
            style={[styles.optionsLabel, {fontSize: isSmallScreen ? 12 : 14}]}>
            OPTIONS
          </Text>

          <View style={styles.optionsContainer}>
            {currentQuestion?.answerOptions.map((option, index) => {
              const isSelected = selectedOptionIndex === index;
              const isCorrect = option.isCorrect;
              const showCorrect = showResult && isCorrect;
              const showWrong = showResult && isSelected && !isCorrect;

              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.optionButton,
                    {minHeight: isSmallScreen ? 45 : 50},
                    isSelected && !showResult && styles.selectedOption,
                    showCorrect && styles.correctOption,
                    showWrong && styles.wrongOption,
                  ]}
                  onPress={() => handleOptionSelect(option, index)}
                  disabled={showResult}>
                  <View style={styles.optionBallContainer}>
                    <Image
                      source={require('../../../assets/redBall.png')}
                      style={[
                        styles.optionBallBackground,
                        {
                          width: isSmallScreen ? 25 : 30,
                          height: isSmallScreen ? 25 : 28,
                          marginLeft: 5,
                        },
                      ]}
                      resizeMode="contain"
                    />
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.optionLabel,
                        {
                          width: isSmallScreen ? 25 : 30,
                          height: isSmallScreen ? 25 : 30,
                          fontSize: isSmallScreen ? 14 : 16,
                          lineHeight: isSmallScreen ? 25 : 30,
                          borderRadius: isSmallScreen ? 12.5 : 15,
                          position: 'absolute', // Position text over the ball
                          color: 'white',
                          marginLeft: 5,
                        },
                        isSelected && !showResult && styles.selectedOptionText,
                        showCorrect && styles.correctOptionText,
                        showWrong && styles.wrongOptionText,
                      ]}>
                      {String.fromCharCode(65 + index)}
                    </Text>
                  </View>
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.optionText,
                      {fontSize: isSmallScreen ? 14 : 16},
                      isSelected && !showResult && styles.selectedOptionText,
                      showCorrect && styles.correctOptionText,
                      showWrong && styles.wrongOptionText,
                      {marginLeft: 6},
                    ]}>
                    {option.answer}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {/* <CricketPitch /> */}
          <View style={styles.actionContainer}>
            <TouchableOpacity
              style={[
                styles.circleButton,
                styles.hitButton,
                !selectedOption && styles.disabledButton,
              ]}
              onPress={handleHit}
              disabled={!selectedOption || showResult}>
              <Image
                source={require('../../../assets/hit.png')}
                style={[
                  styles.circleButtonIcon,
                  {
                    width: isSmallScreen ? 24 : 58,
                    height: isSmallScreen ? 24 : 38,
                    tintColor: 'green', // Red color for hit
                  },
                ]}
                resizeMode="contain"
              />
              <Text allowFontScaling={false}>HIT</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.circleButton, styles.passButton]}
              onPress={handlePass}
              disabled={showResult}>
              <Image
                source={require('../../../assets/pass.png')}
                style={[
                  styles.circleButtonIcon,
                  {
                    width: isSmallScreen ? 24 : 28,
                    height: isSmallScreen ? 24 : 38,
                    tintColor: '#FFB000', // Yellow color for pass
                  },
                ]}
                resizeMode="contain"
              />
              <Text allowFontScaling={false}>PASS</Text>
            </TouchableOpacity>
          </View>

          {/* <View style={styles.progressMainContainer}>
            {cricketBallRows.map((row, rowIndex) => (
              <View key={rowIndex} style={styles.progressRowContainer}>
                {row.map((question, questionIndexInRow) => {
                  const questionIndex =
                    rowIndex * ballsPerRow + questionIndexInRow;
                  const points = question.Points || 10;
                  const isSpecialPoints = points === '4' || points === '6';

                  let backgroundColor;
                  if (
                    answeredQuestions.includes(questionIndex) ||
                    passedQuestions.includes(questionIndex)
                  ) {
                    backgroundColor = isSpecialPoints ? '#FF0000' : '#0067AB';
                  } else {
                    backgroundColor = '#0067AB';
                  }

                  return (
                    <View
                      key={questionIndex}
                      style={[
                        styles.cricketBall,
                        {
                          width: ballSize,
                          height: ballSize,
                          borderRadius: ballSize / 2,
                          backgroundColor: backgroundColor,
                          borderWidth:
                            questionIndex <= currentQuestionIndex ? 2 : 1,
                          borderColor:
                            questionIndex === currentQuestionIndex
                              ? '#FFD700'
                              : questionIndex < currentQuestionIndex
                              ? '#2E8B57'
                              : '#333',
                        },
                      ]}>
                      <View style={styles.ballStitching} />
                      <View
                        style={[
                          styles.ballStitching,
                          styles.ballStitchingVertical,
                        ]}
                      />

                      {answeredQuestions.includes(questionIndex) && (
                        <Text
                          allowFontScaling={false}
                          style={[
                            styles.ballText,
                            {fontSize: isSmallScreen ? 8 : 14},
                          ]}>
                          {points}
                        </Text>
                      )}

                      {passedQuestions.includes(questionIndex) && (
                        <Image
                          source={require('../../../assets/whiteBall.png')} // Replace with your PNG path
                          style={[
                            styles.ballImage,
                            {
                              width: ballSize * 0.6,
                              height: ballSize * 0.6,
                            },
                          ]}
                          resizeMode="contain"
                        />
                      )}
                    </View>
                  );
                })}
              </View>
            ))}
          </View> */}
          <View style={{height: 20}} />

          {showHitAnimation && (
            <Animated.View
              style={[
                styles.hitAnimationContainer,
                {
                  opacity: animationValue,
                  transform: [
                    {
                      scale: animationValue.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.5, 1.5],
                      }),
                    },
                  ],
                },
              ]}>
              <Text
                allowFontScaling={false}
                style={[
                  styles.hitAnimationText,
                  hitType === 'out'
                    ? styles.outAnimation
                    : hitType === '4'
                    ? styles.fourAnimation
                    : hitType === '6'
                    ? styles.sixAnimation
                    : styles.runAnimation, // Default style for other runs
                ]}>
                {hitType}
              </Text>
            </Animated.View>
          )}
        </ScrollView>
        {/* <BoundaryRope />  */}
      </View>

      {/* Continue Playing Modal */}
      <Modal
        visible={showContinueModal}
        transparent={true}
        animationType="fade">
        <View style={continueModalStyles.overlay}>
          <View style={continueModalStyles.container}>
            <View style={continueModalStyles.header}>
              <Text style={continueModalStyles.title}>Over Complete!</Text>
            </View>

            <View style={continueModalStyles.body}>
              <Text style={continueModalStyles.message}>
                Great innings this over! What would you like to do now?
              </Text>
            </View>

            <View style={continueModalStyles.footer}>
              <TouchableOpacity
                style={continueModalStyles.primaryButton}
                onPress={() => handleContinue(true)}>
                <Text style={continueModalStyles.primaryButtonText}>
                  Bat Another Over
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={continueModalStyles.secondaryButton}
                onPress={() => handleContinue(false)}>
                <Text style={continueModalStyles.secondaryButtonText}>
                  End Innings
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Users Selection Modal */}
      <Modal visible={showUsersModal} transparent={true} animationType="slide">
        <View style={opponentModalStyles.overlay}>
          <View style={opponentModalStyles.container}>
            {/* Header */}
            <View style={opponentModalStyles.header}>
              <Text style={opponentModalStyles.title}>
                Select Your Opponent
              </Text>
              <TouchableOpacity
                style={opponentModalStyles.closeButton}
                onPress={() => setShowUsersModal(false)}>
                <Icon name="close" size={24} color="#F26F21" />
              </TouchableOpacity>
            </View>

            <View style={opponentModalStyles.searchContainer}>
              <Icon
                name="search"
                size={20}
                color="#888"
                style={opponentModalStyles.searchIcon}
              />
              <TextInput
                style={opponentModalStyles.searchInput}
                placeholder="Search opponents..."
                placeholderTextColor="#888"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            {/* Opponent List */}
            <FlatList
              data={usersList.filter(
                item =>
                  item.Name !== opponentName &&
                  item.Name !== currentOpponent.Name,
              )}
              keyExtractor={item => item._id}
              contentContainerStyle={opponentModalStyles.listContent}
              renderItem={({item}) => (
                <TouchableOpacity
                  style={opponentModalStyles.opponentItem}
                  onPress={() => handleUserSelect(item)}>
                  <Image
                    source={{
                      uri:
                        profileUrls[item._id] ||
                        'https://via.placeholder.com/40',
                    }}
                    style={opponentModalStyles.opponentAvatar}
                  />
                  <View style={opponentModalStyles.opponentInfo}>
                    <Text style={opponentModalStyles.opponentName}>
                      {item.Name}
                    </Text>
                    <Text style={opponentModalStyles.opponentDetails}>
                      Econ{' '}
                      {(item.totalRunGiven / item.totalOverBowled).toFixed(2) ||
                        '-'}{' '}
                      • Avg{' '}
                      {item?.totalRunGiven != null && item?.WicketCount
                        ? (item.totalRunGiven / item.WicketCount).toFixed(2)
                        : '-'}
                    </Text>
                  </View>
                  <Icon name="chevron-right" size={20} color="#888" />
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={() => (
                <View style={opponentModalStyles.separator} />
              )}
              ListEmptyComponent={
                <Text style={opponentModalStyles.emptyText}>
                  No opponents available
                </Text>
              }
            />
          </View>
        </View>
      </Modal>

      <Modal
        visible={showGameOverModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => {
          setShowGameOverModal(false);
          navigation.goBack();
        }}>
        <View style={styles.gameOverModalContainer}>
          <View style={styles.gameOverModalContent}>
            <Text allowFontScaling={false} style={styles.gameOverModalTitle}>
              Innings Over
            </Text>

            <Text allowFontScaling={false} style={styles.gameOverModalMessage}>
              {gameOverMessage}
            </Text>

            {sessionSummary.totalGames > 0 && (
              <View style={styles.summaryContainer}>
                <Text allowFontScaling={false} style={styles.summaryTitle}>
                  Match Summary
                </Text>
                <View style={styles.summaryRow}>
                  <Text allowFontScaling={false} style={styles.summaryLabel}>
                    Total Over:
                  </Text>
                  <Text allowFontScaling={false} style={styles.summaryValue}>
                    {sessionSummary.totalGames}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text allowFontScaling={false} style={styles.summaryLabel}>
                    Total Score:
                  </Text>
                  <Text allowFontScaling={false} style={styles.summaryValue}>
                    {sessionSummary.totalScore}
                  </Text>
                </View>
              </View>
            )}

            <TouchableOpacity
              style={styles.gameOverModalButton}
              onPress={() => {
                setShowGameOverModal(false);
                navigation.goBack();
              }}>
              <Text
                allowFontScaling={false}
                style={styles.gameOverModalButtonText}>
                OK
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={reportModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setReportModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.reportModalContent}>
            <Text allowFontScaling={false} style={styles.reportModalTitle}>
              Report Question
            </Text>

            <TextInput
              allowFontScaling={false}
              Input
              style={styles.reportInput}
              multiline
              numberOfLines={4}
              placeholder="What's wrong with this question?"
              value={reportText}
              onChangeText={setReportText}
            />

            <View style={styles.reportModalButtonContainer}>
              <TouchableOpacity
                style={[styles.reportModalButton, styles.cancelButton]}
                onPress={() => {
                  setReportModal(false);
                  setReportText('');
                }}>
                <Text allowFontScaling={false} style={styles.buttonText}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.submitButton]}
                onPress={handleReportSubmit}>
                <Text allowFontScaling={false} style={styles.reportButtonText}>
                  Submit Report
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={reportSubmittedModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setReportSubmittedModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text allowFontScaling={false} style={styles.modalTitle}>
              Report Submitted
            </Text>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setReportSubmittedModal(false)}>
              <Text allowFontScaling={false} style={styles.modalButtonText}>
                OK
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={isPaused} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Match Paused</Text>
            <Text style={styles.modalText}>
              Time remaining: {timeLeft} seconds
            </Text>

            <TouchableOpacity
              style={styles.continueButton}
              onPress={handlePause}>
              <Text style={styles.continueButtonText}>Continue</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const questionField = {
  questionCard: {
    borderRadius: 15,
    overflow: 'hidden', // Important for rounded corners with image
    minHeight: 200,
    marginBottom: 20,
    position: 'relative', // Needed for absolute positioning of children
    backgroundColor: '#FFFFFF',
  },
  questionBgImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  questionContent: {
    position: 'relative', // Brings text to front
    padding: 20,
    // backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  questionContainerText: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -10,
  },
  questionLabel: {
    color: '#6C63FF',
    fontWeight: 'bold',
    marginBottom: 10,
  },
  questionText: {
    color: '#333333',
    lineHeight: 24,
    textAlign: 'left',
    fontWeight: 'bold',
    marginTop: 10,
  },
};

const animationStyle = {
  hitAnimationContainer: {
    position: 'absolute',
    top: '27%',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  hitAnimationText: {
    fontSize: 120,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: {width: 2, height: 2},
    textShadowRadius: 10,
  },
  fourAnimation: {
    color: '#FF9800', // Orange for 4
  },
  sixAnimation: {
    color: '#FF5722', // Darker orange for 6
  },
  runAnimation: {
    color: '#4CAF50', // Green for regular runs
  },
  outAnimation: {
    color: '#F44336', // Red for out
  },
};


const mediaStyles = {
  mediaContainer: {
    marginVertical: 15,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    padding: 10,
    minHeight: 100,
  },
  questionImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
  },
  questionVideo: {
    width: '100%',
    height: 200,
    borderRadius: 8,
  },
  mediaLoader: {
    position: 'absolute',
    zIndex: 1,
  },
  mediaError: {
    color: '#FF6B6B',
    fontSize: 14,
    textAlign: 'center',
    padding: 20,
  },
};


const optionsStyle = {
  optionBallContainer: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  optionBallBackground: {
    position: 'absolute',
    zIndex: 1,
  },
  optionLabel: {
    zIndex: 2, // Make sure text appears above the ball
    textAlign: 'center',
    fontWeight: 'bold',
    color: '#333333',
    backgroundColor: 'transparent', // Remove the previous background
  },

  optionButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    overflow: 'hidden', // Ensure the ball doesn't overflow
  },
};

const commentary = {
  muteButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    padding: 10,
    zIndex: 100,
  },
  commentaryBox: {
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 8,
    padding: 10,
    marginBottom: 15,
  },
  commentaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  commentaryLabel: {
    color: '#FF6B35',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  commentaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontStyle: 'italic',
  },
};

const newBg = {
  stadiumContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 150,
    zIndex: -1,
  },
  skyGradient: {
    flex: 1,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  stadiumStands: {
    position: 'absolute',
    top: 20,
    left: 0,
    right: 0,
    height: 40,
  },
  crowdSection: {
    backgroundColor: 'rgba(0,0,0,0.1)',
    height: 40,
    borderRadius: 5,
    margin: 5,
  },
  crowdDots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 5,
  },
  crowdDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    margin: 1,
  },
  floodlights: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
  },
  floodlight: {
    width: 4,
    height: 20,
    backgroundColor: '#FFD700',
    marginHorizontal: 2,
    borderRadius: 2,
  },
  liveScoreboard: {
    backgroundColor: '#0A1B3D',
    borderRadius: 10,
    padding: 10,
    marginBottom: 6,
    marginTop: 25,
  },
  scoreboardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  scoreboardTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF0000',
    marginRight: 5,
  },
  liveText: {
    color: '#FF0000',
    fontSize: 12,
    fontWeight: 'bold',
  },
  scoreboardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  teamScore: {
    alignItems: 'center',
  },
  teamName: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  score: {
    color: '#FFD700',
    fontSize: 24,
    fontWeight: 'bold',
  },
  matchInfo: {
    alignItems: 'center',
  },
  oversInfo: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  ballInfo: {
    color: '#BBBBBB',
    fontSize: 10,
  },
  statsContainer: {
    flexDirection: 'row',
  },
  statItem: {
    alignItems: 'center',
    marginHorizontal: 5,
  },
  statLabel: {
    color: '#BBBBBB',
    fontSize: 10,
  },
  statValue: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  commentaryBox: {
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 8,
    padding: 10,
    marginBottom: 15,
  },
  commentaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  commentaryLabel: {
    color: '#FF6B35',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  commentaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontStyle: 'italic',
  },
  pitchContainer: {
    alignItems: 'center',
    marginBottom: 15,
  },
  pitch: {
    width: '90%',
    height: 40,
    backgroundColor: 'rgba(34, 139, 34, 0.3)',
    borderRadius: 20,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  wickets: {
    flexDirection: 'row',
    position: 'absolute',
    right: 20,
  },
  stump: {
    width: 2,
    height: 15,
    backgroundColor: '#8B4513',
    marginHorizontal: 1,
  },
  bails: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#8B4513',
  },
  bowlingCrease: {
    position: 'absolute',
    bottom: 5,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#FFFFFF',
  },
  ballTrajectory: {
    position: 'absolute',
    left: 20,
    top: 15,
  },
  animatedBall: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF0000',
  },
  boundaryContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 20,
  },
  boundaryRope: {
    flexDirection: 'row',
    height: 20,
  },
  boundaryFlag: {
    flex: 1,
    height: 20,
    marginHorizontal: 1,
  },
};

const modalStyle = {
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContainer: {
    width: '80%',
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  modalText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    color: '#555',
  },
  modalButton: {
    backgroundColor: '#6C63FF',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignSelf: 'center',
    marginLeft: 10,
  },
  modalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
};

const continueModalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  container: {
    width: '100%',
    backgroundColor: '#1E2B5E',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#2D3A6E',
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#2D3A6E',
    backgroundColor: '#252F4D',
  },
  title: {
    color: '#F26F21',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  body: {
    padding: 25,
  },
  message: {
    color: '#E0E0E0',
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
  footer: {
    padding: 15,
    paddingTop: 0,
    flexDirection: 'column',
  },
  primaryButton: {
    backgroundColor: '#F26F21',
    padding: 15,
    borderRadius: 8,
    marginBottom: 12,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F26F21',
  },
  secondaryButtonText: {
    color: '#F26F21',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});

const opponentModalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  container: {
    height: '85%',
    backgroundColor: '#1E2B5E',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#2D3A6E',
  },
  title: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 5,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2D3A6E',
    borderRadius: 10,
    marginHorizontal: 20,
    marginVertical: 15,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: 'white',
    fontSize: 16,
  },
  listContent: {
    paddingBottom: 30,
  },
  opponentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  opponentAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 15,
  },
  opponentInfo: {
    flex: 1,
  },
  opponentName: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 3,
  },
  opponentDetails: {
    color: '#A0A8C0',
    fontSize: 14,
  },
  separator: {
    height: 1,
    backgroundColor: '#2D3A6E',
    marginHorizontal: 20,
  },
  emptyText: {
    color: '#888',
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
  },
});

const timerPauseModal = {
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 10,
    width: '80%',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  modalText: {
    fontSize: 16,
    marginBottom: 20,
    textAlign: 'center',
  },
  continueButton: {
    backgroundColor: '#007ACC',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 5,
  },
  continueButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#1C2E6E',
  },
  papaContainer: {
    flex: 1,
    padding: 16,
    backgroundColor: '#1C2E6E',
  },
  container: {
    flex: 1,
    backgroundColor: '#4A399F',
    borderRadius: 10,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  headerContainer: {
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.2)',
    marginBottom: 8,
  },
  opponentContainer: {
    width: '100%',
  },
  playerVsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  playerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  playerDetails: {
    marginLeft: 8,
  },
  nameText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  opponentText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
    marginRight: 10,
  },
  vsIcon: {
    width: 50,
    height: 40,
    marginHorizontal: 8,
  },

  scoreContainer: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: 20,
    paddingVertical: 5,
    justifyContent: 'space-between',
  },
  scoreText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  questionCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
    borderBottomLeftRadius: 15,
    padding: 20,
    marginBottom: 20,
    minHeight: 240,
  },
  questionLabel: {
    color: '#6C63FF',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  questionText: {
    color: '#333333',
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'left',
  },
  timerContainer: {
    flex: 1,
    backgroundColor: '#007ACC',
    borderBottomEndRadius: 10,
    borderBottomLeftRadius: 10,
    paddingVertical: 5,
    paddingHorizontal: 10,
    alignSelf: 'center',
    marginTop: -35,
    marginLeft: 198,
    justifyContent: 'flex-end',
  },
  reportContainer: {
    flex: 1,
    flexDirection: 'row',
    marginTop: -15,
    gap: 4,
    marginLeft: 6,
    marginBottom: 5,
    alignItems: 'center',
  },
  reportText: {
    color: 'white',
  },
  timerText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'timer.ttf',
  },

  optionsLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  optionsContainer: {
    marginBottom: 10,
  },
  optionButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 40,
  },
  selectedOption: {
    backgroundColor: '#007ACC',
  },
  correctOption: {
    backgroundColor: '#4CAF50',
  },
  wrongOption: {
    backgroundColor: '#F44336',
  },
  optionLabel: {
    backgroundColor: '#E0E0E0',
    color: '#333333',
    fontSize: 16,
    fontWeight: 'bold',
    width: 30,
    height: 30,
    textAlign: 'center',
    lineHeight: 30,
    borderRadius: 15,
    marginRight: 15,
  },
  optionText: {
    color: '#333333',
    fontSize: 16,
    flex: 1,
    flexWrap: 'wrap',
  },
  selectedOptionText: {
    color: '#FFFFFF',
  },
  correctOptionText: {
    color: '#FFFFFF',
  },
  wrongOptionText: {
    color: '#FFFFFF',
  },
  actionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 40,
    marginBottom: 20,
  },
  circleButton: {
    width: 70,
    height: 70,
    borderRadius: 35, // Half of width/height to make perfect circle
    backgroundColor: 'rgba(255,255,255,0.2)', // Semi-transparent white
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  hitButton: {
    borderColor: 'green', // Red border for hit
    backgroundColor: '#98FF98',
  },
  disabledButton: {
    opacity: 0.5,
    borderColor: '#AAAAAA',
  },
  hitButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  passButton: {
    borderColor: '#FFB000',
    backgroundColor: '	#FFF0CC',
  },
  buttonContent: {
    paddingVertical: 3,
    paddingHorizontal: 4,
  },
  passButtonText: {
    color: 'black',
    fontSize: 18,
    fontWeight: 'bold',
  },
  declareButton: {
    backgroundColor: '#6C63FF',
    borderRadius: 10,
    paddingVertical: 15,
    marginBottom: 10,
    alignItems: 'center',
  },
  declareButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  progressMainContainer: {
    marginBottom: -10,
    alignItems: 'center',
  },
  progressRowContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  cricketBall: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
    marginHorizontal: 2,
    // marginVertical: 2,
  },
  ballText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
    zIndex: 2,
  },
  passedDot: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#000',
    zIndex: 2,
  },
  // ballStitching: {
  //   position: 'absolute',
  //   width: '60%',
  //   height: 1,
  //   backgroundColor: '#333',
  //   opacity: 0.3,
  // },
  ballStitchingVertical: {
    transform: [{rotate: '90deg'}],
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#4A399F',
    padding: 20,
    borderRadius: 15,
    width: '80%',
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  modalText: {
    color: '#FFFFFF',
    fontSize: 16,
    marginBottom: 20,
    textAlign: 'center',
  },
  modalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    padding: 10,
    borderRadius: 8,
    width: '48%',
    alignItems: 'center',
  },
  continueButton: {
    backgroundColor: '#4CAF50',
  },
  endButton: {
    backgroundColor: '#F44336',
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  userItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#6C63FF',
  },
  userName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  userSpecialty: {
    color: '#D3D3D3',
    fontSize: 14,
  },
  smallDeclareButton: {
    backgroundColor: '#6C63FF',
    borderRadius: 15,
    paddingHorizontal: 10,
    paddingVertical: 5,
    // marginLeft: 20,
    alignSelf: 'center',
    marginRight: -10,
    marginTop: -10,
  },
  smallDeclareButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  gameOverModalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 20,
  },
  gameOverModalContent: {
    backgroundColor: '#4A399F',
    borderRadius: 15,
    padding: 20,
    width: '90%',
    maxWidth: 400,
  },
  gameOverModalTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 15,
  },
  gameOverModalMessage: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  summaryContainer: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
  },
  summaryTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  summaryValue: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold',
  },
  gameOverModalButton: {
    backgroundColor: '#6C63FF',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
  },
  gameOverModalButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  reportModalContent: {
    width: '80%',
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
  },
  reportModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  reportInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 5,
    padding: 10,
    marginBottom: 15,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  reportModalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  reportModalButton: {
    padding: 10,
    borderRadius: 5,
    width: '48%',
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#ccc',
  },
  submitButton: {
    backgroundColor: 'red',
  },
  reportButtonText: {
    color: 'white',
    fontWeight: 'bold',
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
  // nameText: {
  //   color: '#FFFFFF',
  //   fontSize: 18,
  //   fontWeight: 'bold',
  // },

  roleText: {
    color: '#BBBBBB',
    fontSize: 12,
    fontWeight: '500',
  },

  ...animationStyle,
  ...optionsStyle,
  ...questionField,
  ...newBg,
  ...commentary,
  ...modalStyle,
  ...timerPauseModal,
  ...mediaStyles,
});

export default QuizGame;
