import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  Image,
  ActivityIndicator,
  TouchableOpacity,
  SafeAreaView,
  Modal,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import BottomNavigator from '../Navigator/BottomNavigator';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import RNFS from 'react-native-fs';

const LeaderBoard = () => {
  const [loading, setLoading] = useState(true);
  const [loadingTabs, setLoadingTabs] = useState(true);
  const [tabData, setTabData] = useState([]);
  const [activeTopTab, setActiveTopTab] = useState("");
  const [activeMiddleTab, setActiveMiddleTab] = useState("");
  const [activeBottomTab, setActiveBottomTab] = useState('All');

  const [worldRankData, setWorldRankData] = useState([]);
  const [mostFoursData, setMostFoursData] = useState([]);
  const [mostSixesData, setMostSixesData] = useState([]);
  const [profileUrls, setProfileUrls] = useState({});
  const [userName, setUserName] = useState();
  const [selectedUser, setSelectedUser] = useState(null);
  const [userDetails, setUserDetails] = useState('');
  const [loadingUserDetails, setLoadingUserDetails] = useState(false);
  const [mostWicketsData, setMostWicketsData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [sixesByCategoryData, setSixesByCategoryData] = useState([]);
  const [foursByCategoryData, setFoursByCategoryData] = useState([]);
  const [bowlersWicketByCategoryData, setBowlersWicketByCategoryData] = useState([]);
  const [bowlersAverage, setBowlersAverage] = useState([]);
  const [bowlersEconomy, setBowlersEconomy] = useState([]);
  const [bowlersAverageByCategory, setBowlersAverageByCategory] = useState([]);
  const [bowlersEconomyByCategory, setBowlersEconomyByCategory] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    const loadInitial = async () => {
      await fetchTabData();
      await getUserData();
      setInitialLoading(false);
    };
    loadInitial();
  }, []);

  useEffect(() => {
    if (activeTopTab) {
      fetchAllLeaderboardData();
    }
  }, [activeTopTab, activeMiddleTab, activeBottomTab]);

  const fetchTabData = async () => {
    try {
      setLoadingTabs(true);
      const response = await axios.get('http://192.168.1.15:7700/api/getTabs');
      const visibleTabs = response.data.data.filter(tab => tab.isVisible);
      setTabData(visibleTabs);

      if (visibleTabs.length > 0) {
        setActiveTopTab(visibleTabs[0].topTab);
        setActiveMiddleTab(visibleTabs[0].middleTabs[0]);
      }
    } catch (error) {
      console.error('Error fetching tab data:', error);
    } finally {
      setLoadingTabs(false);
    }
  };

  const getUserData = async () => {
    const user = await AsyncStorage.getItem('userData');
    const data = JSON.parse(user);
    setUserName(data.Name);
  };

  const fetchAllLeaderboardData = async () => {
    try {
      // Remove this line so spinner doesn't show on every tab change
      // setLoading(true);

      if (!activeTopTab || !activeMiddleTab) return;

      if (activeBottomTab !== 'All') {
        // Handle category-specific data
        if (activeTopTab === 'Batsman') {
          if (activeMiddleTab === 'Sixes') {
            const res = await axios.get(
              `http://192.168.1.15:7700/api/sixesByCategory/${activeBottomTab}`,
            );
            setSixesByCategoryData(res.data.data);
            // setTeamLogo()
            console.log('sixesByCategoryData', res.data.data);
          } else if (activeMiddleTab === 'Fours') {
            const res = await axios.get(
              `http://192.168.1.15:7700/api/foursByCategory/${activeBottomTab}`,
            );
            setFoursByCategoryData(res.data.data);
          } else if (activeMiddleTab === 'Rank') {
            const res = await axios.get(
              `http://192.168.1.15:7700/api/getPlayerRankingByCategory/${activeBottomTab}`,
            );
            setCategoryData(res.data.data);
          }
        } else if (activeTopTab === 'Bowler') {
          if (activeMiddleTab === 'Wickets') {
            const res = await axios.get(
              `http://192.168.1.15:7700/api/bowlersWicketByCategory/${activeBottomTab}`,
            );
            setBowlersWicketByCategoryData(res.data.data);
          } else if (activeMiddleTab === 'Average') {
            const res = await axios.get(
              `http://192.168.1.15:7700/api/bowlerAvgByCategory/${activeBottomTab}`,
            );
            setBowlersAverageByCategory(res.data.data);
          } else if (activeMiddleTab === 'Economy') {
            const res = await axios.get(
              `http://192.168.1.15:7700/api/bowlerEconomyByCategory/${activeBottomTab}`,
            );

            setBowlersEconomyByCategory(res.data.data);
          }
        }
      } else {
        // Handle "All" category data
        if (activeTopTab === 'Batsman') {
          if (activeMiddleTab === 'Rank') {
            const res = await axios.get(
              'http://192.168.1.15:7700/api/playerRankingByScore',
            );
            setWorldRankData(res.data.data);
          } else if (activeMiddleTab === 'Sixes') {
            const res = await axios.get(
              'http://192.168.1.15:7700/api/mostSixHitByPlayer',
            );
            setMostSixesData(res.data.data);
          } else if (activeMiddleTab === 'Fours') {
            const res = await axios.get(
              'http://192.168.1.15:7700/api/mostFoursByPlayer',
            );
            setMostFoursData(res.data.data);
          }
        } else if (activeTopTab === 'Bowler') {
          if (activeMiddleTab === 'Wickets') {
            const res = await axios.get(
              'http://192.168.1.15:7700/api/mostWicketByUser',
            );
            setMostWicketsData(res.data.data);
          } else if (activeMiddleTab === 'Average') {
            const res = await axios.get(
              `http://192.168.1.15:7700/api/bowlersAvg`,
            );
            setBowlersAverage(res.data.data);
          } else if (activeMiddleTab === 'Economy') {
            const res = await axios.get(
              'http://192.168.1.15:7700/api/bowlerEconomy',
            );
            setBowlersEconomy(res.data.data);
          }
        }
      }

      // Load profile images for all players
      const allPlayers = [
        ...worldRankData,
        ...mostFoursData,
        ...mostSixesData,
        ...mostWicketsData,
        ...categoryData,
        ...sixesByCategoryData,
        ...foursByCategoryData,
        ...bowlersWicketByCategoryData,
        ...bowlersAverage,
        ...bowlersEconomy,
        ...bowlersAverageByCategory,
        ...bowlersEconomyByCategory,
      ];
      loadProfileImages(allPlayers);
    } catch (error) {
      console.error('Error fetching leaderboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadProfileImages = async players => {
    const newUrls = {};
    for (const player of players) {
      if (player.profileImgKey && !profileUrls[player._id]) {
        try {
          // const imageAPI = `https://somprazquiz.digilateral.com/downloadObjectcric/${player.profileImgKey}`;
          const imageAPI =  "";
          const imageRes = await axios.get(imageAPI);
          const signedUrl = imageRes?.data?.downloadUrl?.url;
          if (signedUrl) {
            newUrls[player._id] = signedUrl;
          }
        } catch (error) {
          console.log('Error getting image for player', player._id, error);
        }
      }
    }
    setProfileUrls(prev => ({...prev, ...newUrls}));
  };

  const fetchUserDetails = async userId => {
    try {
      setLoadingUserDetails(true);
      const response = await axios.get(
        `http://192.168.1.15:7700/api/getProfileUser/${userId}`,
      );
      setUserDetails(response.data);
    } catch (error) {
      console.error('Error fetching user details:', error);
    } finally {
      setLoadingUserDetails(false);
    }
  };

  const renderTableHeader = () => {
    if (!activeTopTab || !activeMiddleTab) return null;

    let headers = [];
    let flexValues = [0.8, 2.5, 1];

    if (activeTopTab === 'Batsman') {
      if (activeMiddleTab === 'Rank') {
        headers = ['Rank', 'Player', 'Runs'];
      } else if (activeMiddleTab === 'Sixes') {
        headers = ['Rank', 'Player', 'Sixes'];
      } else if (activeMiddleTab === 'Fours') {
        headers = ['Rank', 'Player', 'Fours'];
      }
    } else if (activeTopTab === 'Bowler') {
      if (activeMiddleTab === 'Wickets') {
        headers = ['Rank', 'Player', 'Wickets'];
      } else if (activeMiddleTab === 'Average') {
        headers = ['Rank', 'Player', 'Avg'];
      } else if (activeMiddleTab === 'Economy') {
        headers = ['Rank', 'Player', 'Econ'];
      }
    } else if (activeTopTab === 'Teams') {
      headers = ['Rank', 'Team', 'Points'];
      flexValues = [0.8, 3, 1];
    }

    return (
      <View style={styles.tableHeader}>
        {headers.map((header, index) => (
          <View
            key={index}
            style={[styles.headerCell, {flex: flexValues[index]}]}>
            <Text allowFontScaling={false} style={styles.headerText}>
              {header}
            </Text>
          </View>
        ))}
      </View>
    );
  };

  const renderPlayerRow = ({item, index, originalData}) => {
    let statValue = '';
    let actualRank = originalData.findIndex(p => p._id === item._id) + 1;

    if (activeTopTab === 'Batsman') {
      if (activeMiddleTab === 'Rank') {
        if (activeBottomTab !== 'All') {
          statValue = item.Score === 'NaN' ? 0 : item.Score;
        } else {
          statValue = item.TotalScore === 'NaN' ? 0 : item.TotalScore;
        }
      } else if (activeMiddleTab === 'Sixes') {
        if (activeBottomTab !== 'All') {
          statValue = item.Sixes || 0;
        } else {
          statValue = item.TotalSixes === 'NaN' ? 0 : item.TotalSixes;
        }
      } else if (activeMiddleTab === 'Fours') {
        if (activeBottomTab !== 'All') {
          statValue = item.Fours || 0;
        } else {
          statValue = item.TotalFours === 'NaN' ? 0 : item.TotalFours;
        }
      }
    } else if (activeTopTab === 'Bowler') {
      if (activeMiddleTab === 'Wickets') {
        if (activeBottomTab !== 'All') {
          statValue = item.Wickets || 0;
        } else {
          statValue = item.WicketCount || 0;
        }
      } else if (activeMiddleTab === 'Average') {
        if (activeBottomTab !== 'All') {
          statValue = item.Avg || 0;
        } else {
          statValue = item.Avg || 0;
        }
      } else if (activeMiddleTab === 'Economy') {
        if (activeBottomTab !== 'All') {
          statValue = item.Economy || 0;
        } else {
          statValue = item.Economy || 0;
        }
      }
    }

    return (
      <View style={[styles.playerRow, index % 2 === 0 && styles.evenRow]}>
        <View style={[styles.cell, styles.rankCell]}>
          <View
            style={[styles.rankBadge, actualRank <= 3 && styles.topRankBadge]}>
            <Text
              allowFontScaling={false}
              style={[styles.rankText, actualRank <= 3 && styles.topRankText]}>
              {actualRank}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.cell,
            styles.playerCell,
            item.Name === userName && styles.highlightCell,
          ]}
          onPress={() => {
            setSelectedUser(item);
            fetchUserDetails(item._id);
          }}>
          <Image
            source={{
              uri: `file://${
                RNFS.DocumentDirectoryPath
              }/undefined/200x200/${item.TeamName.replace(/\s+/g, '')}.png`,
            }}
            style={styles.playerAvatar}
          />
          <View style={styles.playerInfo}>
            <Text
              allowFontScaling={false}
              style={styles.playerName}
              numberOfLines={1}>
              {item.Name}
            </Text>
            <Text
              allowFontScaling={false}
              style={styles.playerTeam}
              numberOfLines={1}>
              {item.HQ || item.Region || '-'}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={[styles.cell, styles.statCell]}>
          <Text
            allowFontScaling={false}
            style={[
              styles.statText,
              (activeMiddleTab === 'Sixes' || activeMiddleTab === 'Fours') &&
                styles.highlightedStat,
            ]}>
            {statValue || 0}
          </Text>
        </View>
      </View>
    );
  };

  const getCurrentData = () => {
    if (activeBottomTab !== 'All') {
      if (activeTopTab === 'Batsman') {
        if (activeMiddleTab === 'Rank') return categoryData;
        if (activeMiddleTab === 'Sixes') return sixesByCategoryData;
        if (activeMiddleTab === 'Fours') return foursByCategoryData;
      } else if (activeTopTab === 'Bowler') {
        if (activeMiddleTab === 'Wickets') return bowlersWicketByCategoryData;
        if (activeMiddleTab === 'Average') return bowlersAverageByCategory;
        if (activeMiddleTab === 'Economy') return bowlersEconomyByCategory;
      }
    }

    if (activeTopTab === 'Batsman') {
      if (activeMiddleTab === 'Rank') return worldRankData;
      if (activeMiddleTab === 'Sixes') return mostSixesData;
      if (activeMiddleTab === 'Fours') return mostFoursData;
    } else if (activeTopTab === 'Bowler') {
      if (activeMiddleTab === 'Wickets') return mostWicketsData;
      if (activeMiddleTab === 'Average') return bowlersAverage;
      if (activeMiddleTab === 'Economy') return bowlersEconomy;
    }

    return [];
  };

  const reorderDataWithUserFirst = data => {
    if (!userName) return data;

    const userIndex = data.findIndex(item => item.Name === userName);
    if (userIndex === -1) return data;

    const userItem = data[userIndex];
    const restData = data.filter((_, i) => i !== userIndex);

    return [userItem, ...restData];
  };

  const renderContent = () => {
    // Only show spinner on initial load or when tabs are loading
    if (initialLoading || loadingTabs || !activeTopTab || !activeMiddleTab) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FFD700" />
        </View>
      );
    }

    // Remove this block so spinner doesn't show on every tab change
    // if (loading) {
    //   return (
    //     <View style={styles.loadingContainer}>
    //       <ActivityIndicator size="large" color="#FFD700" />
    //     </View>
    //   );
    // }

    const data = getCurrentData();
    const reorderedData = reorderDataWithUserFirst(data);

    return (
      <View style={styles.tableContainer}>
        {renderTableHeader()}
        <FlatList
          data={reorderedData}
          renderItem={({item, index}) =>
            renderPlayerRow({item, index, originalData: data})
          }
          keyExtractor={(item, index) => item._id || index.toString()}
        />
      </View>
    );
  };

  const getCurrentTabConfig = () => {
    return tabData.find(tab => tab.topTab === activeTopTab);
  };

  return (
    <SafeAreaView style={styles.container}>

      {/* Compact Tab Section */}
      <View style={styles.tabSection}>
        {/* Top Tabs */}
        {!loadingTabs && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.topTabContainer}>
            {tabData.map(tab => (
              <TouchableOpacity
                key={tab.topTab}
                style={[
                  styles.topTabButton,
                  activeTopTab === tab.topTab && styles.activeTopTab,
                ]}
                onPress={() => {
                  setActiveTopTab(tab.topTab);
                  setActiveMiddleTab(tab.middleTabs[0]);
                  setActiveBottomTab('All');
                }}>
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.topTabText,
                    activeTopTab === tab.topTab && styles.activeTopTabText,
                  ]}>
                  {tab.topTab}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Middle Tabs */}
        {activeTopTab && !loadingTabs && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.middleTabContainer}>
            {getCurrentTabConfig()?.middleTabs.map(tab => (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.middleTabButton,
                  activeMiddleTab === tab && styles.activeMiddleTab,
                ]}
                onPress={() => setActiveMiddleTab(tab)}>
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.middleTabText,
                    activeMiddleTab === tab && styles.activeMiddleTabText,
                  ]}>
                  {tab}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Bottom Tabs */}
        {activeTopTab && !loadingTabs && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.bottomTabContainer}>
            <TouchableOpacity
              style={[
                styles.bottomTabButton,
                activeBottomTab === 'All' && styles.activeBottomTab,
              ]}
              onPress={() => setActiveBottomTab('All')}>
              <Text
                allowFontScaling={false}
                style={[
                  styles.bottomTabText,
                  activeBottomTab === 'All' && styles.activeBottomTabText,
                ]}>
                All
              </Text>
            </TouchableOpacity>

            {getCurrentTabConfig()?.bottomTabs.map(tab => (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.bottomTabButton,
                  activeBottomTab === tab && styles.activeBottomTab,
                ]}
                onPress={() => setActiveBottomTab(tab)}>
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.bottomTabText,
                    activeBottomTab === tab && styles.activeBottomTabText,
                  ]}>
                  {tab}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Content Container */}
      <View style={styles.contentContainer}>{renderContent()}</View>

      <BottomNavigator />

      {/* User Details Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={!!selectedUser}
        onRequestClose={() => setSelectedUser(null)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            {loadingUserDetails ? (
              <ActivityIndicator size="large" color="#FFD700" />
            ) : (
              <>
                <View style={styles.modalHeader}>
                  <Text allowFontScaling={false} style={styles.modalTitle}>
                    Player Profile
                  </Text>
                  <TouchableOpacity onPress={() => setSelectedUser(null)}>
                    <Icon name="close" size={24} color="#FFD700" />
                  </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.modalScrollContent}>
                  <View style={styles.profileHeader}>
                    <Image
                      source={{
                        uri:
                          profileUrls[selectedUser?._id] ||
                          'https://via.placeholder.com/120',
                      }}
                      style={styles.modalProfileImage}
                    />
                    <Text
                      allowFontScaling={false}
                      style={styles.modalPlayerName}>
                      {selectedUser?.Name}
                    </Text>
                    <Text
                      allowFontScaling={false}
                      style={styles.modalPlayerTeam}>
                      {selectedUser?.HQ || selectedUser?.Region || '-'}
                    </Text>
                  </View>

                  <View style={styles.sectionHeader}>
                    <Text allowFontScaling={false} style={styles.sectionTitle}>
                      Career Statistics
                    </Text>
                    <View style={styles.divider} />
                  </View>

                  <View style={styles.statsGrid}>
                    <View style={styles.statCard}>
                      <Text allowFontScaling={false} style={styles.statNumber}>
                        {userDetails[0]?.TotalScore || 0}
                      </Text>
                      <Text allowFontScaling={false} style={styles.statLabel}>
                        Total Runs
                      </Text>
                    </View>

                    <View style={styles.statCard}>
                      <Text allowFontScaling={false} style={styles.statNumber}>
                        {userDetails[0]?.TotalMatches || 0}
                      </Text>
                      <Text allowFontScaling={false} style={styles.statLabel}>
                        Matches
                      </Text>
                    </View>

                    <View style={styles.statCard}>
                      <Text allowFontScaling={false} style={styles.statNumber}>
                        {userDetails[0]?.TotalScore &&
                        userDetails[0]?.TotalBallFaced
                          ? (
                              (userDetails[0]?.TotalScore /
                                userDetails[0]?.TotalBallFaced) *
                              100
                            ).toFixed(1)
                          : '0.0'}
                      </Text>
                      <Text allowFontScaling={false} style={styles.statLabel}>
                        Strike Rate
                      </Text>
                    </View>

                    <View style={styles.statCard}>
                      <Text allowFontScaling={false} style={styles.statNumber}>
                        {userDetails[0]?.TotalScore &&
                        userDetails[0]?.TotalMatches
                          ? (
                              userDetails[0]?.TotalScore /
                              userDetails[0]?.TotalMatches
                            ).toFixed(1)
                          : '0.0'}
                      </Text>
                      <Text allowFontScaling={false} style={styles.statLabel}>
                        Average
                      </Text>
                    </View>
                  </View>

                  <View style={styles.sectionHeader}>
                    <Text allowFontScaling={false} style={styles.sectionTitle}>
                      Boundary Statistics
                    </Text>
                    <View style={styles.divider} />
                  </View>

                  <View style={styles.boundaryStats}>
                    <View style={styles.boundaryCard}>
                      <View style={styles.boundaryIconContainer}>
                        <Text
                          allowFontScaling={false}
                          style={styles.boundaryIcon}>
                          4
                        </Text>
                      </View>
                      <View style={styles.boundaryInfo}>
                        <Text
                          allowFontScaling={false}
                          style={styles.boundaryNumber}>
                          {userDetails[0]?.TotalFours || 0}
                        </Text>
                        <Text
                          allowFontScaling={false}
                          style={styles.boundaryLabel}>
                          Fours
                        </Text>
                      </View>
                    </View>

                    <View style={styles.boundaryCard}>
                      <View style={styles.boundaryIconContainer}>
                        <Text
                          allowFontScaling={false}
                          style={styles.boundaryIcon}>
                          6
                        </Text>
                      </View>
                      <View style={styles.boundaryInfo}>
                        <Text
                          allowFontScaling={false}
                          style={styles.boundaryNumber}>
                          {userDetails[0]?.TotalSixes || 0}
                        </Text>
                        <Text
                          allowFontScaling={false}
                          style={styles.boundaryLabel}>
                          Sixes
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.additionalStats}>
                    <View style={styles.additionalStatItem}>
                      <Text
                        allowFontScaling={false}
                        style={styles.additionalStatLabel}>
                        Balls Faced
                      </Text>
                      <Text
                        allowFontScaling={false}
                        style={styles.additionalStatValue}>
                        {userDetails[0]?.TotalBallFaced || 0}
                      </Text>
                    </View>
                  </View>
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A1B3D',
    paddingTop: Platform.OS === 'android' ? 0 : 0,
  },
  header: {
    paddingVertical: 15,
    alignItems: 'center',
    backgroundColor: '#1A2E6E',
  },
  headerTitle: {
    color: '#FFD700',
    fontSize: 20,
    fontWeight: 'bold',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  tabSection: {
    backgroundColor: '#0F1B3A',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  topTabContainer: {
    paddingVertical: 6,
    minHeight: 36,
  },
  topTabButton: {
    paddingHorizontal: 36,
    paddingVertical: 8,
    borderRadius: 0, // Changed to rectangular
    marginHorizontal: 2,
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  activeTopTab: {
    backgroundColor: '#22325C',
    borderBottomColor: '#FFD700',
  },
  topTabText: {
    color: '#B0B0B0',
    fontSize: 14,
    fontWeight: '600',
  },
  activeTopTabText: {
    color: '#FFD700',
    fontWeight: 'bold',
  },
  middleTabContainer: {
    paddingVertical: 4,
    minHeight: 32,
    marginLeft: 2,
  },
  middleTabButton: {
    paddingHorizontal: 43,
    paddingVertical: 6,
    // marginLeft:10,
    borderRadius: 0, // Changed to rectangular
    marginHorizontal: 2,
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  activeMiddleTab: {
    backgroundColor: '#22325C',
    borderBottomColor: '#FFD700',
  },
  middleTabText: {
    color: '#B0B0B0',
    fontSize: 12,
    fontWeight: '500',
  },
  activeMiddleTabText: {
    color: '#FFD700',
    fontWeight: '600',
  },
  bottomTabContainer: {
    paddingVertical: 4,
    minHeight: 28,
    marginBottom: 4,
  },
  bottomTabButton: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 0, // Changed to rectangular
    marginHorizontal: 2,
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeBottomTab: {
    backgroundColor: '#22325C',
    borderBottomColor: '#FFD700',
  },
  bottomTabText: {
    color: '#B0B0B0',
    fontSize: 11,
    fontWeight: '500',
  },
  activeBottomTabText: {
    color: '#FFD700',
    fontWeight: '600',
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 15,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tableContainer: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 12,
    overflow: 'hidden',
  },
  listContent: {
    paddingBottom: 20,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#1A2E6E',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerCell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  playerRow: {
    flexDirection: 'row',
    paddingHorizontal: 10,
    paddingVertical: 1,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    minHeight: 13,
  },
  evenRow: {
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
  },
  cell: {
    justifyContent: 'center',
  },
  rankCell: {
    flex: 0.8,
    alignItems: 'center',
  },
  playerCell: {
    flex: 2.5,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 5,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
  },
  rankBadge: {
    width: 22,
    height: 22,
    borderRadius: 13,
    // backgroundColor: '#2D4379',
    justifyContent: 'center',
    alignItems: 'center',
  },
  topRankBadge: {
    // backgroundColor: '#FFD700',
  },
  rankText: {
    color: '#FFD700',
    fontWeight: 'bold',
    fontSize: 13,
  },
  topRankText: {
    color: '#FFD700',
  },
  playerAvatar: {
    width: 24,
    height: 24,
    borderRadius: 15,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#2D4379',
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 1,
  },
  playerTeam: {
    color: '#B0B0B0',
    fontSize: 11,
  },
  statText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  highlightedStat: {
    color: '#FFD700',
    fontWeight: 'bold',
  },
  backButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 40 : 13,
    left: 15,
    zIndex: 100,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 20,
    padding: 8,
  },
  highlightCell: {
    backgroundColor: '#FFD70033',
    borderRadius: 8,
    paddingHorizontal: 4,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  modalContent: {
    width: '95%',
    maxHeight: '90%',
    backgroundColor: '#0F1419',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,215,0,0.2)',
    backgroundColor: '#1A2332',
  },
  modalTitle: {
    color: '#FFD700',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  modalScrollContent: {
    padding: 20,
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: 30,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  modalProfileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderColor: '#FFD700',
    marginBottom: 15,
    shadowColor: '#FFD700',
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  modalPlayerName: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 5,
    textAlign: 'center',
  },
  modalPlayerTeam: {
    color: '#B0B0B0',
    fontSize: 16,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  sectionHeader: {
    marginBottom: 20,
    marginTop: 10,
  },
  sectionTitle: {
    color: '#FFD700',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 10,
  },
  divider: {
    height: 2,
    backgroundColor: '#FFD700',
    width: 50,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 25,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#1A2332',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.2)',
  },
  statNumber: {
    color: '#FFD700',
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  statLabel: {
    color: '#B0B0B0',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  boundaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 25,
  },
  boundaryCard: {
    width: '48%',
    backgroundColor: '#1A2332',
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.2)',
  },
  boundaryIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFD700',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  boundaryIcon: {
    color: '#0F1419',
    fontSize: 18,
    fontWeight: '700',
  },
  boundaryInfo: {
    flex: 1,
  },
  boundaryNumber: {
    color: '#FFD700',
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 2,
  },
  boundaryLabel: {
    color: '#B0B0B0',
    fontSize: 14,
    fontWeight: '500',
    textTransform: 'uppercase',
  },
  additionalStats: {
    backgroundColor: '#1A2332',
    borderRadius: 12,
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.2)',
  },
  additionalStatItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  additionalStatLabel: {
    color: '#B0B0B0',
    fontSize: 16,
    fontWeight: '500',
  },
  additionalStatValue: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default LeaderBoard;
