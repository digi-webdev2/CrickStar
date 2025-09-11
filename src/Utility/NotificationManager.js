import notifee, { AndroidImportance, AndroidVisibility, EventType } from '@notifee/react-native';
import {
  getMessaging,
  requestPermission,
  registerDeviceForRemoteMessages,
  getToken,
  onTokenRefresh,
  onMessage,
  onNotificationOpenedApp,
  getInitialNotification
} from '@react-native-firebase/messaging';
import { Platform, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const messaging = getMessaging();

class NotificationManager {
  async initialize() {
    await this.createNotificationChannels();
    await this.setupNotifeeEventHandlers();
    console.log('Notifee Notification Manager initialized');
  }

  async createNotificationChannels() {
    if (Platform.OS === 'android') {
      await notifee.createChannel({
        id: 'challenges',
        name: 'Game Challenges',
        description: 'Notifications for game challenges and responses',
        importance: AndroidImportance.HIGH,
        sound: 'default',
        vibration: true,
        visibility: AndroidVisibility.PUBLIC,
      });
      await notifee.createChannel({
        id: 'general',
        name: 'General Notifications',
        description: 'General app notifications',
        importance: AndroidImportance.DEFAULT,
        sound: 'default',
        vibration: true,
      });
      await notifee.createChannel({
        id: 'match_updates',
        name: 'Match Updates',
        description: 'Live match score updates',
        importance: AndroidImportance.LOW,
        sound: 'default',
      });
    }
  }

  async setupNotifeeEventHandlers() {
    notifee.onBackgroundEvent(async ({ type, detail }) => {
      if (type === EventType.ACTION_PRESS) {
        const { pressAction, notification } = detail;
        await this.handleActionPress(pressAction.id, notification);
      } else if (type === EventType.PRESS) {
        await this.handleNotificationPress(detail.notification);
      }
    });
    notifee.onForegroundEvent(async ({ type, detail }) => {
      if (type === EventType.ACTION_PRESS) {
        const { pressAction, notification } = detail;
        await this.handleActionPress(pressAction.id, notification);
      } else if (type === EventType.PRESS) {
        await this.handleNotificationPress(detail.notification);
      }
    });
  }

  async handleActionPress(actionId, notification) {
    const challengeData = notification.data;
    if (actionId === 'accept_challenge') {
      Alert.alert(
        'Challenge Accepted',
        'You accepted the challenge! Redirecting to game...',
        [{ text: 'OK', onPress: () => this.navigateToGame(challengeData) }]
      );
    } else if (actionId === 'decline_challenge') {
      Alert.alert('Challenge Declined', 'You declined the challenge.');
    }
    await notifee.cancelNotification(notification.id);
  }

  async handleNotificationPress(notification) {
    const data = notification.data;
    if (data?.type === 'challenge') {
      Alert.alert(
        'Challenge Received',
        `Challenge from ${data.challengerName || 'someone'} for ${data.gameType?.toUpperCase()}`,
        [
          { text: 'Ignore', style: 'cancel' },
          { text: 'View Challenge', onPress: () => this.navigateToChallenge(data) }
        ]
      );
    }
  }

  navigateToChallenge(challengeData) {
    // Implement navigation
    console.log('Navigate to challenge:', challengeData);
  }
  navigateToGame(challengeData) {
    console.log('Navigate to game:', challengeData);
  }

  async displayChallengeNotification(title, body, challengeData) {
    await notifee.displayNotification({
      id: `challenge_${challengeData.challengeId}`,
      title, body,
      data: challengeData,
      android: {
        channelId: 'challenges',
        importance: AndroidImportance.HIGH,
        pressAction: { id: 'default' },
        actions: [
          {
            title: 'Accept',
            pressAction: { id: 'accept_challenge' },
            icon: 'https://via.placeholder.com/24/4CAF50/FFFFFF?text=✓',
          },
          {
            title: 'Decline',
            pressAction: { id: 'decline_challenge' },
            icon: 'https://via.placeholder.com/24/F44336/FFFFFF?text=✗',
          },
        ],
        largeIcon: challengeData.challengerAvatar || 'https://via.placeholder.com/64',
        style: {
          type: 0,
          text: `${challengeData.challengerName} wants to play ${challengeData.gameType?.toUpperCase()}.\n\n"${challengeData.message}"`,
        },
        visibility: AndroidVisibility.PUBLIC,
        autoCancel: true,
        ongoing: false,
        timestamp: Date.now(),
      },
      ios: {
        sound: 'default',
        badge: 1,
        categoryId: 'challenge',
      },
    });
  }

  async displayNotification(title, body, data = {}, channelId = 'general') {
    await notifee.displayNotification({
      title, body, data,
      android: { channelId, importance: AndroidImportance.DEFAULT, pressAction: { id: 'default' }, autoCancel: true },
      ios: { sound: 'default' },
    });
  }

  async requestPermissions() {
    try {
      if (Platform.OS === 'android') {
        const settings = await notifee.requestPermission();
        return settings.authorizationStatus >= 1;
      } else {
        const authStatus = await requestPermission(messaging);
        return authStatus >= 1;
      }
    } catch (error) {
      console.error('Error requesting permissions:', error);
      return false;
    }
  }

  async getFCMToken() {
    try {
      const token = await getToken(messaging);
      await AsyncStorage.setItem('fcmToken', token);
      return token;
    } catch (error) {
      console.error('Error getting FCM token:', error);
      return null;
    }
  }

  subscribeToTokenRefresh(callback) {
    return onTokenRefresh(messaging, async (token) => {
      await AsyncStorage.setItem('fcmToken', token);
      if (callback) callback(token);
    });
  }

  subscribeToForegroundMessages(callback) {
    return onMessage(messaging, async (remoteMessage) => {
      if (remoteMessage.notification && remoteMessage.data) {
        if (remoteMessage.data.type === 'challenge') {
          await this.displayChallengeNotification(
            remoteMessage.notification.title,
            remoteMessage.notification.body,
            { ...remoteMessage.data }
          );
        } else {
          await this.displayNotification(
            remoteMessage.notification.title,
            remoteMessage.notification.body,
            remoteMessage.data
          );
        }
      }
      if (callback) callback(remoteMessage);
    });
  }

  subscribeToBackgroundMessages() {
    onNotificationOpenedApp(messaging, remoteMessage => {
      this.handleNotificationPress({ data: remoteMessage.data });
    });
    getInitialNotification(messaging).then(remoteMessage => {
      if (remoteMessage) {
        setTimeout(() => {
          this.handleNotificationPress({ data: remoteMessage.data });
        }, 2000);
      }
    });
  }

  async cancelAllNotifications() {
    await notifee.cancelAllNotifications();
  }

  async cancelNotification(notificationId) {
    await notifee.cancelNotification(notificationId);
  }

  async cancelNotificationsByTag(tag) {
    await notifee.cancelNotifications({ tag });
  }

  async getDisplayedNotifications() {
    return await notifee.getDisplayedNotifications();
  }

  async setupiOSCategories() {
    if (Platform.OS === 'ios') {
      await notifee.setNotificationCategories([
        {
          id: 'challenge',
          actions: [
            { id: 'accept_challenge', title: 'Accept', foreground: true },
            { id: 'decline_challenge', title: 'Decline', foreground: false },
          ]
        }
      ]);
    }
  }
}

export default new NotificationManager();
