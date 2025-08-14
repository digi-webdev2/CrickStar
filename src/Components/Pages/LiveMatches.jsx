import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Image,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import React, {useEffect, useState, useCallback} from 'react';
import axios from 'axios';
import {io} from 'socket.io-client';
import RNFS from 'react-native-fs';
import BottomNavigator from '../Navigator/BottomNavigator';
import { useLiveMatches } from '../../Utility/LiveMatchContext';
import BackButton from './BackButton';

const {width} = Dimensions.get('window');
const socket = io('http://192.168.1.12:7700', {
  transports: ['websocket'],
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
});

const LiveMatches = () => {
  const { liveMatchList } = useLiveMatches();

  const calculateRunRate = (runs, balls) => {
    if (balls === 0) return 0.0;
    return ((runs / balls) * 6).toFixed(2);
  };

  const formatOvers = (balls) => {
    const overs = Math.floor(balls / 6);
    const remainingBalls = balls % 6;
    return `${overs}.${remainingBalls}`;
  };
 
  return (
    <View style={styles.container}>
      {/* Enhanced Header */}
      <BackButton style={styles.backButton} />
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.title}>Live Matches</Text>
          <View style={styles.liveBadgeSmall}>
            <View style={styles.liveIndicatorSmall} />
            <Text style={styles.liveTextSmall}>LIVE</Text>
          </View>
        </View>
        <Text style={styles.subtitle}>
          {liveMatchList.length} match{liveMatchList.length !== 1 ? 'es' : ''} in progress
        </Text>
      </View>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {liveMatchList.length > 0 ? (
          liveMatchList.map((match, index) => {
            const runRate = calculateRunRate(
              match.batsman.runs || 0,
              match.bowler.balls || 1,
            );

            return (
              <TouchableOpacity key={index} style={styles.matchCard} activeOpacity={0.8}>
                {/* Live Indicator */}
                {/* <View style={styles.liveIndicatorBar}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveLabel}>LIVE</Text>
                </View> */}

                {/* Match Content */}
                <View style={styles.matchContent}>
                  {/* Batsman Section */}
                  <View style={styles.playerSection}>
                    <View style={styles.playerLeft}>
                      <View style={styles.teamLogoContainer}>
                        {match.batsman.teamName ? (
                          <Image
                            source={{
                              uri: `file://${
                                RNFS.DocumentDirectoryPath
                              }/undefined/200x200/${match.batsman.teamName.replace(
                                /\s+/g,
                                '',
                              )}.png`,
                            }}
                            style={styles.teamLogo}
                            onError={() => console.log('Failed to load team logo')}
                          />
                        ) : (
                          <View style={[styles.teamLogo, styles.placeholderLogo]}>
                            <Text style={styles.placeholderText}>T</Text>
                          </View>
                        )}
                      </View>
                      <View style={styles.playerInfo}>
                        <Text style={styles.playerLabel}>BATTING</Text>
                        <Text style={styles.playerName}>
                          {match.batsman.name || 'Unknown Player'}
                        </Text>
                        <Text style={styles.teamName}>
                          {match.batsman.teamName || 'Team A'}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.playerRight}>
                      <Text style={styles.mainStat}>
                        {match.batsman.runs || 0}
                      </Text>
                      <Text style={styles.statLabel}>runs</Text>
                    </View>
                  </View>

                  {/* VS Divider */}
                  <View style={styles.vsContainer}>
                    <View style={styles.vsLine} />
                    <Text style={styles.vsText}>VS</Text>
                    <View style={styles.vsLine} />
                  </View>

                  {/* Bowler Section */}
                  <View style={styles.playerSection}>
                    <View style={styles.playerLeft}>
                      <View style={styles.teamLogoContainer}>
                        {match.bowler.teamName ? (
                          <Image
                            source={{
                              uri: `file://${
                                RNFS.DocumentDirectoryPath
                              }/undefined/200x200/${match.bowler.teamName.replace(
                                /\s+/g,
                                '',
                              )}.png`,
                            }}
                            style={styles.teamLogo}
                            onError={() => console.log('Failed to load team logo')}
                          />
                        ) : (
                          <View style={[styles.teamLogo, styles.placeholderLogo]}>
                            <Text style={styles.placeholderText}>T</Text>
                          </View>
                        )}
                      </View>
                      <View style={styles.playerInfo}>
                        <Text style={styles.playerLabel}>BOWLING</Text>
                        <Text style={styles.playerName}>
                          {match.bowler.name || 'Unknown Player'}
                        </Text>
                        <Text style={styles.teamName}>
                          {match.bowler.teamName || 'Team B'}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.playerRight}>
                      <Text style={styles.mainStat}>
                        {match.bowler.balls || 0}
                      </Text>
                      <Text style={styles.statLabel}>balls</Text>
                    </View>
                  </View>
                </View>

                {/* Enhanced Bottom Stats */}
                <View style={styles.bottomStats}>
                  <View style={styles.statsRow}>
                    <View style={styles.stat}>
                      <Text style={styles.statNumber}>
                        {match.batsman.fours || 0}
                      </Text>
                      <Text style={styles.statText}>Fours</Text>
                    </View>
                    <View style={styles.stat}>
                      <Text style={styles.statNumber}>
                        {match.batsman.sixes || 0}
                      </Text>
                      <Text style={styles.statText}>Sixes</Text>
                    </View>
                    <View style={styles.stat}>
                      <Text style={styles.statNumber}>{runRate}</Text>
                      <Text style={styles.statText}>Run Rate</Text>
                    </View>
                    <View style={styles.stat}>
                      <Text style={styles.statNumber}>
                        {formatOvers(match.bowler.balls || 0)}
                      </Text>
                      <Text style={styles.statText}>Overs</Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No Live Matches</Text>
            <Text style={styles.emptyText}>
              Check back later for live cricket action
            </Text>
          </View>
        )}
      </ScrollView>

      {liveMatchList && (
        <>
          {console.log("Live Match List:", liveMatchList)}
          <BottomNavigator allMatches={liveMatchList}/>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E2B5E',
  },
  header: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#1E2B5E',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  liveBadgeSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF0000',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  liveIndicatorSmall: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
    marginRight: 6,
  },
  liveTextSmall: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 16,
    color: '#BBBBBB',
    fontWeight: '500',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  matchCard: {
    backgroundColor: '#0A1B3D',
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  liveIndicatorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF0000',
    paddingHorizontal: 16,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
    marginRight: 8,
  },
  liveLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  matchContent: {
    padding: 24,
  },
  playerSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  playerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  teamLogoContainer: {
    marginRight: 16,
  },
  teamLogo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  placeholderLogo: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  placeholderText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  playerInfo: {
    flex: 1,
  },
  playerLabel: {
    fontSize: 11,
    color: '#BBBBBB',
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 4,
  },
  playerName: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '700',
    marginBottom: 2,
  },
  teamName: {
    fontSize: 14,
    color: '#BBBBBB',
    fontWeight: '500',
  },
  playerRight: {
    alignItems: 'flex-end',
  },
  mainStat: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    color: '#BBBBBB',
    fontWeight: '600',
  },
  vsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
  },
  vsLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  vsText: {
    color: '#BBBBBB',
    fontSize: 14,
    fontWeight: '700',
    paddingHorizontal: 20,
    letterSpacing: 2,
  },
  bottomStats: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  stat: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  statText: {
    fontSize: 12,
    color: '#BBBBBB',
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyIconText: {
    fontSize: 32,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#BBBBBB',
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 24,
  },
    backButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 40 : 10,
    left: 15,
    zIndex: 100,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 20,
    padding: 8,
  },
});

export default LiveMatches;