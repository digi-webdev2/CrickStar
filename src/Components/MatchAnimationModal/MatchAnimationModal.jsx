import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  Text,
  Modal,
  Image,
  StyleSheet,
  Animated,
  Easing,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const {width, height} = Dimensions.get('window');

const MatchAnimationModal = ({visible, onClose, opponent}) => {
  const [userProfile, setUserProfile] = useState(null);
  const [opponentProfile, setOpponentProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [myName, setMyName] = useState('');

  // Animation values
  const scaleValue = useRef(new Animated.Value(0)).current;
  const opacityValue = useRef(new Animated.Value(0)).current;
  const slideUpValue = useRef(new Animated.Value(100)).current;
  const glowValue = useRef(new Animated.Value(0)).current;
  const sparkleValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      fetchImages();
      startAnimation();
    } else {
      resetAnimations();
    }
  }, [visible]);

  const fetchImages = async () => {
    try {
      const userData = await AsyncStorage.getItem('userData');
      const data = JSON.parse(userData);
      // console.log('modallllll', data);

      // Get user profile image
      const userKeyRes = await axios.get(
        `http://192.168.1.15:7700/api/getProfileImageKey/${data.ObjuserId}`,
      );
      if (userKeyRes?.data?.ProfileKey) {
        const userImageRes = await axios.get(
           // `https://somprazquiz.digilateral.com/downloadObjectcric/${userKeyRes.data.ProfileKey}`,
        );
        setUserProfile(userImageRes?.data?.downloadUrl?.url);
        setMyName(data.Name);
      }

      // Get opponent profile image
      if (opponent?.profileImgKey) {
        const oppImageRes = await axios.get(
           // `https://somprazquiz.digilateral.com/downloadObjectcric/${opponent.profileImgKey}`,
        );
        setOpponentProfile(oppImageRes?.data?.downloadUrl?.url);
      }
    } catch (error) {
      console.log('Error loading images:', error);
    } finally {
      setLoading(false);
    }
  };

  const startAnimation = () => {
    // Reset animation values
    scaleValue.setValue(0);
    opacityValue.setValue(0);
    slideUpValue.setValue(100);
    glowValue.setValue(0);
    sparkleValue.setValue(0);

    // Sequential animations
    Animated.sequence([
      // Initial entrance
      Animated.parallel([
        Animated.timing(scaleValue, {
          toValue: 1,
          duration: 800,
          easing: Easing.elastic(1.2),
          useNativeDriver: true,
        }),
        Animated.timing(opacityValue, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(slideUpValue, {
          toValue: 0,
          duration: 700,
          easing: Easing.out(Easing.back(1.5)),
          useNativeDriver: true,
        }),
      ]),
      // Glow effect
      Animated.timing(glowValue, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
    ]).start();

    // Continuous sparkle animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(sparkleValue, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(sparkleValue, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  };

  const resetAnimations = () => {
    scaleValue.setValue(0);
    opacityValue.setValue(0);
    slideUpValue.setValue(100);
    glowValue.setValue(0);
    sparkleValue.setValue(0);
  };

  const scaleInterpolation = scaleValue.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.3, 1.1, 1],
  });

  const glowInterpolation = glowValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const sparkleRotation = sparkleValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const animatedStyle = {
    transform: [{scale: scaleInterpolation}, {translateY: slideUpValue}],
    opacity: opacityValue,
  };

  const glowStyle = {
    opacity: glowInterpolation,
  };

  const sparkleStyle = {
    transform: [{rotate: sparkleRotation}],
    opacity: sparkleValue,
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="none"
      onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        {/* Animated background particles */}
        <Animated.View style={[styles.backgroundParticles, glowStyle]}>
          <View style={styles.particle1} />
          <View style={styles.particle2} />
          <View style={styles.particle3} />
          <View style={styles.particle4} />
        </Animated.View>

        <Animated.View style={[styles.modalContainer, animatedStyle]}>
          {/* Header with sparkle effect */}
          <View style={styles.headerContainer}>
            <Animated.View style={[styles.sparkleContainer, sparkleStyle]}>
              <Icon name="stars" size={30} color="#FFD700" />
            </Animated.View>
            <Text allowFontScaling={false}  style={styles.gameTitle}>MATCH STARTING</Text>
            <View style={styles.titleUnderline} />
          </View>

          {/* VS Badge */}
          {/* <View style={styles.vsBadge}>
            <Text allowFontScaling={false}  style={styles.vsText}>VS</Text>
            <View style={styles.vsBadgeGlow} />
          </View> */}

          {/* Players Arena */}
          <View style={styles.playersArena}>
            {/* Left Player */}
            <View style={styles.playerSection}>
              <View style={styles.playerCardLeft}>
                <View style={styles.playerImageContainer}>
                  {loading ? (
                    <View style={styles.profilePlaceholder}>
                      <Icon name="person" size={35} color="#fff" />
                    </View>
                  ) : userProfile ? (
                    <Image
                      source={{uri: userProfile}}
                      style={styles.playerImage}
                    />
                  ) : (
                    <View style={styles.profilePlaceholder}>
                      <Icon name="person" size={35} color="#fff" />
                    </View>
                  )}
                  <View style={styles.playerImageGlow} />
                </View>
                <View style={styles.playerInfo}>
                  <Text allowFontScaling={false}  style={styles.playerLabel}>YOU</Text>
                  <Text allowFontScaling={false}  style={styles.playerName}>{myName}</Text>
                </View>
              </View>
              <View style={styles.playerStats}>
                <View style={styles.statItem}>
                  <Icon name="star" size={16} color="#FFD700" />
                  <Text allowFontScaling={false}  style={styles.statText}>Ready</Text>
                </View>
              </View>
            </View>

            {/* Center Lightning */}
            <View style={styles.centerLightning}>
              <Icon name="flash-on" size={40} color="#00D4FF" />
              <View style={styles.lightningGlow} />
            </View>

            {/* Right Player */}
            <View style={styles.playerSection}>
              <View style={styles.playerCardRight}>
                <View style={styles.playerImageContainer}>
                  {loading ? (
                    <View style={styles.profilePlaceholder}>
                      <Icon name="person" size={35} color="#fff" />
                    </View>
                  ) : opponentProfile ? (
                    <Image
                      source={{uri: opponentProfile}}
                      style={styles.playerImage}
                    />
                  ) : (
                    <View style={styles.profilePlaceholder}>
                      <Icon name="person" size={35} color="#fff" />
                    </View>
                  )}
                  <View style={styles.playerImageGlow} />
                </View>
                <View style={styles.playerInfo}>
                  <Text allowFontScaling={false}  style={styles.playerLabel}>OPPONENT</Text>
                  <Text allowFontScaling={false}  style={styles.playerName}>
                    {opponent?.Name || 'Player 2'}
                  </Text>
                </View>
              </View>
              <View style={styles.playerStats}>
                <View style={styles.statItem}>
                  <Icon name="star" size={16} color="#FFD700" />
                  <Text allowFontScaling={false}  style={styles.statText}>Ready</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Status Bar */}
          <View style={styles.statusBar}>
            <View style={styles.statusIndicator}>
              <View style={styles.loadingDot} />
              <View style={styles.loadingDot} />
              <View style={styles.loadingDot} />
            </View>
            <Animated.Text style={[styles.statusText, {opacity: opacityValue}]}>
              Gear up! The game’s about to begin!
            </Animated.Text>
          </View>

          {/* Bottom decoration */}
          <View style={styles.bottomDecoration}>
            <View style={styles.decorationLine} />
            <Icon name="sports-esports" size={24} color="#00D4FF" />
            <View style={styles.decorationLine} />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backgroundParticles: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  particle1: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFD700',
    top: '20%',
    left: '15%',
  },
  particle2: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00D4FF',
    top: '70%',
    right: '20%',
  },
  particle3: {
    position: 'absolute',
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#FF6B6B',
    top: '40%',
    left: '80%',
  },
  particle4: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#4ECDC4',
    top: '60%',
    left: '10%',
  },
  modalContainer: {
    width: width * 0.92,
    maxWidth: 420,
    backgroundColor: '#1a1a2e',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#16213e',
    shadowColor: '#00D4FF',
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 20,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  sparkleContainer: {
    position: 'absolute',
    top: -10,
    right: -10,
  },
  gameTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 2,
    textShadowColor: '#00D4FF',
    textShadowOffset: {width: 0, height: 0},
    textShadowRadius: 8,
  },
  titleUnderline: {
    width: 100,
    height: 3,
    backgroundColor: '#00D4FF',
    borderRadius: 2,
    marginTop: 8,
  },
  vsBadge: {
    position: 'absolute',
    top: -15,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FF6B6B',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    shadowColor: '#FF6B6B',
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 15,
  },
  vsBadgeGlow: {
    position: 'absolute',
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#FF6B6B',
    opacity: 0.3,
    zIndex: -1,
  },
  vsText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 1,
  },
  playersArena: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginVertical: 30,
    paddingHorizontal: 10,
  },
  playerSection: {
    flex: 1,
    alignItems: 'center',
  },
  playerCardLeft: {
    alignItems: 'center',
    transform: [{rotateY: '15deg'}],
  },
  playerCardRight: {
    alignItems: 'center',
    transform: [{rotateY: '-15deg'}],
  },
  playerImageContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  playerImage: {
    width: 85,
    height: 85,
    borderRadius: 42.5,
    borderWidth: 4,
    borderColor: '#00D4FF',
    backgroundColor: '#16213e',
  },
  profilePlaceholder: {
    width: 85,
    height: 85,
    borderRadius: 42.5,
    borderWidth: 4,
    borderColor: '#00D4FF',
    backgroundColor: '#16213e',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playerImageGlow: {
    position: 'absolute',
    width: 95,
    height: 95,
    borderRadius: 47.5,
    backgroundColor: '#00D4FF',
    opacity: 0.2,
    top: -5,
    left: -5,
    zIndex: -1,
  },
  playerInfo: {
    alignItems: 'center',
  },
  playerLabel: {
    color: '#FFD700',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 4,
  },
  playerName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    maxWidth: 100,
  },
  playerStats: {
    marginTop: 8,
    alignItems: 'center',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16213e',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  statText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  centerLightning: {
    position: 'relative',
    marginHorizontal: 20,
  },
  lightningGlow: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#00D4FF',
    opacity: 0.3,
    top: -10,
    left: -10,
    zIndex: -1,
  },
  statusBar: {
    alignItems: 'center',
    marginTop: 20,
  },
  statusIndicator: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  loadingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#00D4FF',
    marginHorizontal: 3,
    opacity: 0.6,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 1,
    textAlign: 'center',
  },
  bottomDecoration: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    opacity: 0.7,
  },
  decorationLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#16213e',
    marginHorizontal: 15,
  },
});

export default MatchAnimationModal;
