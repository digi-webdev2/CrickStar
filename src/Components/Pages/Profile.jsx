import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  Dimensions,
  ImageBackground,
  TouchableOpacity,
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/MaterialIcons';
import axios from 'axios';
import BackButton from './BackButton';
import RNFS from 'react-native-fs';
import { useNavigation } from '@react-navigation/native';

const {width, height} = Dimensions.get('window');

const Profile = () => {
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userObjId, setUserObjId] = useState(null);
  const [docName, setDocName] = useState('');
  const [hq, setHq] = useState('');
  const [zone, setZone] = useState('');
  const [profileImage, setProfileImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [teamLogo, setTeamLogo] = useState();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const navigation = useNavigation();
  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const userData = await AsyncStorage.getItem('userData');
        if (!userData) {
          Alert.alert('Error', 'No user data found in storage');
          setLoading(false);
          return;
        }

        const parsedData = JSON.parse(userData);
        setDocName(parsedData.Name);
        setHq(parsedData.HQ);
        setZone(parsedData.Zone);
        setTeamLogo(parsedData.TeamName);

        const response = await fetch(
          `http://192.168.1.7:7700/api/getProfileUser/${parsedData.ObjuserId}`,
        );
        const result = await response.json();

        if (response.ok) {
          console.log('Profile data', result);
          setProfileData(result);
        } else {
          Alert.alert('Error', 'Failed to fetch profile data');
        }
      } catch (error) {
        console.error('Error fetching profile:', error);
        Alert.alert('Error', 'Network error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchProfileData();
  }, []);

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
            console.log('profile image', signedUrl);
          }
        }
      } catch (error) {
        console.log('Error getting image', error);
      } finally {
        setUploading(false);
      }
    };

    getKeyAndImage();
  }, []);

  const formatTime = seconds => {
    if (!seconds) return '0s';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FFFFFF" />
      </View>
    );
  }

  if (!profileData) {
    return (
      <View style={styles.errorContainer}>
        <Text allowFontScaling={false} style={styles.errorText}>
          Failed to load profile data
        </Text>
      </View>
    );
  }

  const primaryStats = [
    {
      label: 'MATCHES',
      value: profileData[0]?.TotalMatches || '0',
      color: '#FFD700',
    },
    {
      label: 'RUNS',
      value: profileData[0]?.TotalScore || '0',
      color: '#FFD700',
    },
    {
      label: 'STRIKE RATE',
      value:
        profileData[0]?.TotalBallFaced > 0
          ? (
              (profileData[0]?.TotalScore / profileData[0]?.TotalBallFaced) *
              100
            ).toFixed(2)
          : '0.00',
      color: '#FFD700',
    },
    {
      label: 'HIGHEST RUN',
      value: profileData[0]?.BestScore || '0',
      color: '#FFD700',
    },
  ];

  const secondaryStats = [
    {label: 'Total Balls Faced', value: profileData[0]?.TotalBallFaced || '0'},
    {label: 'Correct Answers', value: profileData[0]?.TotalCorrectCount || '0'},
    {label: 'Dot Balls', value: profileData[0]?.TotalDotCount || '0'},
    {label: 'Fours', value: profileData[0]?.TotalFours || '0'},
    {label: 'Sixes', value: profileData[0]?.TotalSixes || '0'},
    {
      label: 'Average',
      value:
        profileData[0]?.TotalOutCount > 0
          ? (
              profileData[0]?.TotalScore / profileData[0]?.TotalOutCount
            ).toFixed(2)
          : profileData[0]?.TotalScore || '0',
    },
  ];

  
  const handleLogout = async () => {
    try {
      await AsyncStorage.clear();
      navigation.navigate('LandingPage');
    } catch (error) {
      console.error('Failed to clear AsyncStorage:', error);
    } finally {
      setShowLogoutModal(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <BackButton style={styles.backButton} />
      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Main Profile Card */}
        <View style={styles.mainProfileCard}>
          {/* Gradient Overlay */}
          <View style={styles.gradientOverlay} />

          {/* Header Text */}
          <View style={styles.headerTextContainer}>
            <Text allowFontScaling={false} style={styles.playerName}>
              {docName?.toUpperCase() || 'PLAYER NAME'}
            </Text>
          </View>

          {/* Player Info */}
          <View style={styles.playerInfoContainer}>
            <View style={styles.playerDetails}>
              <Text allowFontScaling={false} style={styles.playerTeam}>
                HQ: {hq}
              </Text>
              <Text allowFontScaling={false} style={styles.playerZone}>
                ZONE: {zone}
              </Text>
              {teamLogo && (
                <Image
                  source={{
                    uri: `file://${
                      RNFS.DocumentDirectoryPath
                    }/undefined/200x200/${teamLogo.replace(/\s+/g, '')}.png`,
                  }}
                  style={styles.teamLogoSmall}
                  onError={() => console.log('Failed to load team logo')}
                />
              )}

              <Image
                source={{uri: profileImage}}
                style={styles.logo}
                resizeMode="cover"
              />
            </View>
          </View>

          {/* Primary Stats */}
          <View style={styles.primaryStatsContainer}>
            {primaryStats.map((stat, index) => (
              <View key={index} style={styles.primaryStatItem}>
                <Text
                  allowFontScaling={false}
                  style={styles.primaryStatLabel}
                  numberOfLines={1}>
                  {stat.label}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={[styles.primaryStatValue, {color: stat.color}]}>
                  {stat.value}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Detailed Stats Section */}
        <View style={styles.detailedStatsContainer}>
          <Text allowFontScaling={false} style={styles.detailedStatsTitle}>
            DETAILED STATISTICS
          </Text>
          <View style={styles.statsGrid}>
            {secondaryStats.map((stat, index) => (
              <View key={index} style={styles.detailedStatItem}>
                <Text allowFontScaling={false} style={styles.detailedStatLabel}>
                  {stat.label}
                </Text>
                <Text allowFontScaling={false} style={styles.detailedStatValue}>
                  {stat.value}
                </Text>
              </View>
            ))}
          </View>
         
           <Modal
                 visible={showLogoutModal}
                 transparent={true}
                 animationType="fade"
                 onRequestClose={() => setShowLogoutModal(false)}>
                 <View style={styles.modalOverlay}>
                   <View style={styles.modalContainer}>
                     <Text allowFontScaling={false}  style={styles.modalTitle}>Logout Confirmation</Text>
                     <Text allowFontScaling={false}  style={styles.modalText}>Are you sure you want to logout?</Text>
                     
                     <View style={styles.modalButtonContainer}>
                       <TouchableOpacity
                         style={[styles.modalButton, styles.cancelButton]}
                         onPress={() => setShowLogoutModal(false)}>
                         <Text allowFontScaling={false}  style={styles.modalButtonText}>Cancel</Text>
                       </TouchableOpacity>
                       
                       <TouchableOpacity
                         style={[styles.modalButton, styles.logoutButton]}
                         onPress={handleLogout}>
                         <Text allowFontScaling={false}  style={styles.modalButtonText}>Logout</Text>
                       </TouchableOpacity>
                     </View>
                   </View>
                 </View>
               </Modal>

        </View>
        <TouchableOpacity
          style={styles.logoutTab}
          onPress={() => setShowLogoutModal(true)}
          activeOpacity={0.7} // Adds nice press effect
        >
          <Icon name="logout" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={{height: 30}} />
      </ScrollView>
    </SafeAreaView>
  );
};

const logout = {
  logoutTab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8B0000', // Dark red color
    width: 50, // Fixed width for perfect circle
    height: 50, // Same as width for perfect circle
    borderRadius: 25, // Half of width/height to make perfect circle
    position: 'absolute', // Or adjust as needed for your layout
    left: 160, // Position from right
    bottom: 5, // Position from bottom
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },

   modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContainer: {
    width: '80%',
    backgroundColor: '#4A399F',
    borderRadius: 15,
    padding: 20,
    borderWidth: 1,
    borderColor: '#FFFFFF30',
  },
  modalTitle: {
    color: '#FFD700',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  modalText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  modalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: '#6C63FF',
  },
  logoutButton: {
    backgroundColor: '#FF3B30',
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A1B3D',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0A1B3D',
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    backgroundColor: '#0A1B3D',
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  mainProfileCard: {
    height: height * 0.65,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 20,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
  },
  backgroundImage: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backgroundImageStyle: {
    borderRadius: 20,
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(26, 46, 110, 0.85)',
    borderRadius: 20,
  },
  headerTextContainer: {
    position: 'absolute',
    top: 30,
    left: 20,
    right: 20,
    marginTop: 10,
  },
  headerTitle: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 5,
  },
  playerName: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  playerInfoContainer: {
    position: 'absolute',
    top: 120,
    left: 20,
    right: 20,
  },
  playerDetails: {
    marginBottom: 20,
    position: 'relative',
  },
  playerRole: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  playerTeam: {
    color: '#E0E0E0',
    fontSize: 16,
    marginBottom: 3,
  },
  playerZone: {
    color: '#B0B0B0',
    fontSize: 14,
  },
  primaryStatsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 30,
    marginTop: 240,
  },
  primaryStatItem: {
    width: '48%',
    marginBottom: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#FFD700',
  },
  primaryStatLabel: {
    color: '#E0E0E0',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 8,
    letterSpacing: 1,
  },
  primaryStatValue: {
    fontSize: 32,
    fontWeight: 'bold',
    letterSpacing: -1,
  },
  detailedStatsContainer: {
    backgroundColor: '#1A2E6E',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
  },
  detailedStatsTitle: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    letterSpacing: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  detailedStatItem: {
    width: '48%',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 10,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  detailedStatLabel: {
    color: '#B0B0B0',
    fontSize: 12,
    marginBottom: 5,
  },
  detailedStatValue: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  badgesContainer: {
    backgroundColor: '#1A2E6E',
    borderRadius: 15,
    padding: 20,
  },
  badgesTitle: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
    letterSpacing: 1,
  },
  badgesGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  badge: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 15,
    minWidth: 80,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
    fontWeight: '500',
  },
  logo: {
    width: 120,
    height: 120,
    position: 'absolute',
    top: -30,
    right: 15,
    borderRadius: 60,
    overflow: 'hidden',
    backgroundColor: '#ccc',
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
  teamLogoSmall: {
    width: 60,
    height: 70,
    borderRadius: 15,
    // borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  ...logout,
});

export default Profile;
