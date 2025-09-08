import React, {useEffect, useState} from 'react';
import {View, TouchableOpacity, Text, StyleSheet} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useNavigation, useRoute} from '@react-navigation/native';
import { useLiveMatches } from '../../Utility/LiveMatchContext';

const BottomNavigator = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const [activeTab, setActiveTab] = useState('home');
  const { liveMatchList } = useLiveMatches(); // Use the context

  const matchCount = liveMatchList?.length || 0;

  // Update active tab based on current route
  useEffect(() => {
    const routeName = route.name;
    switch (routeName) {
      case 'QuizCategory':
        setActiveTab('home');
        break;
      case 'CreateQuestion':
        setActiveTab('create');
        break;
      case 'LeaderBoard':
        setActiveTab('ranking');
        break;
      case 'LiveMatch':
        setActiveTab('liveMatch');
        break;
      default:
        setActiveTab('home');
    }
  }, [route]);

  const navigateToTabAlternative = (screenName) => {
    // This replaces the current screen instead of pushing a new one
    navigation.replace(screenName);
  };

  return (
    <View style={styles.container}>
      {/* Home Tab */}
      <TouchableOpacity
        style={[styles.tab]}
        onPress={() => {
          // navigation.navigate('QuizCategory');
          navigateToTabAlternative('QuizCategory');
        }}>
        <Icon
          name="home"
          size={24}
          color={activeTab === 'home' ? '#FFD700' : '#FFFFFF'}
          style={[
            activeTab === 'home' && { backgroundColor: 'rgba(255, 215, 0, 0.2)' },
            { borderRadius: 50, paddingHorizontal: 18, paddingVertical: 4 }
          ]}
        />
        <Text
          allowFontScaling={false}
          style={[
            styles.tabText,
            activeTab === 'home' && styles.activeTabText,
          ]}>
          Home
        </Text>
      </TouchableOpacity>

      {/* Create Tab */}
      <TouchableOpacity
        style={[styles.tab]}
        onPress={() => {
          // navigation.navigate('CreateQuestion');
          navigateToTabAlternative('CreateQuestion');
        }}>
        <Icon
          name="add-circle"
          size={24}
          color={activeTab === 'create' ? '#FFD700' : '#FFFFFF'}
          style={[
            activeTab === 'create' && { backgroundColor: 'rgba(255, 215, 0, 0.2)' },
            { borderRadius: 50, paddingHorizontal: 18, paddingVertical: 4 }
          ]}
        />
        <Text
          allowFontScaling={false}
          style={[
            styles.tabText,
            activeTab === 'create' && styles.activeTabText,
          ]}>
          Bowl
        </Text>
      </TouchableOpacity>

      {/* Ranking Tab */}
      <TouchableOpacity
        style={[styles.tab]}
        onPress={() => {
          // navigation.navigate('LeaderBoard');
          navigateToTabAlternative('LeaderBoard');
        }}>
        <Icon
          name="leaderboard"
          size={24}
          color={activeTab === 'ranking' ? '#FFD700' : '#FFFFFF'}
          style={[
            activeTab === 'ranking' && { backgroundColor: 'rgba(255, 215, 0, 0.2)' },
            { borderRadius: 50, paddingHorizontal: 18, paddingVertical: 4 }
          ]}
        />
        <Text
          allowFontScaling={false}
          style={[
            styles.tabText,
            activeTab === 'ranking' && styles.activeTabText,
          ]}>
          Ranking
        </Text>
      </TouchableOpacity>

      {/* Live Match Tab */}
      <TouchableOpacity
        style={[styles.tab]}
        onPress={() => {
          // navigation.navigate('LiveMatch');
          navigateToTabAlternative('LiveMatch');
        }}>
        <View style={styles.iconContainer}>
          <Icon
            name="live-tv"
            size={24}
            color={activeTab === 'liveMatch' ? '#FFD700' : '#FFFFFF'}
            style={[
              activeTab === 'liveMatch' && { backgroundColor: 'rgba(255, 215, 0, 0.2)' },
              { borderRadius: 50, paddingHorizontal: 18, paddingVertical: 4 }
            ]}
          />
          {matchCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {matchCount > 9 ? '9+' : matchCount}
              </Text>
            </View>
          )}
        </View>
        <Text
          allowFontScaling={false}
          style={[
            styles.tabText,
            activeTab === 'liveMatch' && styles.activeTabText,
          ]}>
          Live Match
        </Text>
      </TouchableOpacity>
    </View>
  );
};

// Same styles as before
const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#4A399F',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderTopWidth: 1,
    borderTopColor: '#FFFFFF30',
  },
  tab: {
    flex:1,
    alignItems: 'center',
    padding: 4,
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
  },
  tabText: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  activeTabText: {
    color: '#FFD700',
    fontWeight: 'bold',
  },
  iconContainer: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    right: -8,
    top: -5,
    backgroundColor: 'red',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#4A399F',
  },
  badgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
});

export default BottomNavigator;