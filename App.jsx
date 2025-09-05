import { TouchableOpacity, Text, Alert, Platform, Linking } from 'react-native';
import React, { useEffect, useState } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer } from '@react-navigation/native';
import LandingPage from './src/Components/Pages/LandingPage';
import Login from './src/Components/Login/Login';
import Home from './src/Components/Pages/Home';
import QuizCategory from './src/Components/Pages/QuizCategory';
import CreateQuestion from './src/Components/Pages/CreateQuestion';
import GamePage from './src/Components/Pages/GamePage';
import Profile from './src/Components/Pages/Profile';
import LeaderBoard from './src/Components/Pages/LeaderBoard';
import DownloadAssetsScreen from './src/Components/Pages/DownloadAssetsScreen';
import LiveMatches from './src/Components/Pages/LiveMatches';
import { LiveMatchProvider } from './src/Utility/LiveMatchContext';
import { OnlineStatusProvider } from './src/Utility/OnlineStatusContext';
// import Test from './src/Components/Pages/Test';
import OnlinePanel from './src/Components/OnlinePanel/OnlinePanel';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import NotificationManager from './src/Utility/NotificationManager';
import Icon from 'react-native-vector-icons/MaterialIcons';

// Modular Firebase imports
import {
  getMessaging,
  requestPermission,
  registerDeviceForRemoteMessages,
  getToken,
  onTokenRefresh,
} from '@react-native-firebase/messaging';

const messaging = getMessaging();
const Stack = createNativeStackNavigator();

const App = () => {
  const [firebaseInitialized, setFirebaseInitialized] = useState(false);

  useEffect(() => {
    const initializeFirebase = async () => {
      try {
        await requestPermission(messaging);
        await registerDeviceForRemoteMessages(messaging);
        setFirebaseInitialized(true);
      } catch (error) {
        console.error('Error initializing Firebase:', error);
      }
    };
    initializeFirebase();
  }, []);

  useEffect(() => {
    if (!firebaseInitialized) return;

    const setupNotifications = async () => {
      await NotificationManager.initialize();
      const hasPermission = await NotificationManager.requestPermissions();
      if (hasPermission) {
        await getTokenFromFirebase();
      } else {
        showPermissionAlert();
      }
      await NotificationManager.setupiOSCategories();
      NotificationManager.subscribeToForegroundMessages((remoteMessage) => {
        console.log('Foreground message received in App:', remoteMessage);
      });
      NotificationManager.subscribeToBackgroundMessages();
    };
    setupNotifications();
  }, [firebaseInitialized]);

  async function getTokenFromFirebase() {
    try {
      const token = await getToken(messaging);
      console.log('FCM Token:', token);
      await AsyncStorage.setItem('fcmToken', token);
      await sendTokenToServer(token);
      return token;
    } catch (error) {
      console.error('Error fetching FCM token:', error);
    }
  }

  const showPermissionAlert = () => {
    Alert.alert(
      'Permission Required',
      'Please enable notifications from settings to receive challenge alerts and updates.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Settings', onPress: () => Linking.openSettings() },
      ]
    );
  };

  const sendTokenToServer = async (token) => {
    try {
      const userData = await AsyncStorage.getItem('userData');
      if (!userData) return;
      const user = JSON.parse(userData);
      const userId = user.ObjuserId || user._id;
      if (userId) {
        await axios.post('http://192.168.1.5:7700/api/updateFCMToken', {
          userId,
          fcmToken: token,
          deviceInfo: { platform: Platform.OS, version: Platform.Version },
        });
      }
    } catch (error) {
      console.error('Error sending FCM token to server:', error);
    }
  };

  useEffect(() => {
    if (!firebaseInitialized) return;
    const unsubscribe = onTokenRefresh(messaging, async (token) => {
      await AsyncStorage.setItem('fcmToken', token);
      await sendTokenToServer(token);
    });
    return unsubscribe;
  }, [firebaseInitialized]);

  return (
    <OnlineStatusProvider>
      <LiveMatchProvider>
        <NavigationContainer>
          <Stack.Navigator initialRouteName='LandingPage' screenOptions={{ headerShown: false, animation: 'none' }}>
            <Stack.Screen name='LandingPage' component={LandingPage}/>
            <Stack.Screen name='Login' component={Login}/>
            <Stack.Screen name='Home' component={Home}/>
            <Stack.Screen name='QuizCategory' component={QuizCategory}/>
            <Stack.Screen 
              name='CreateQuestion' 
              component={CreateQuestion}
              options={({ navigation }) => ({
                headerShown: true,
                headerTitle: () => (
                  <Text style={{
                    color: '#ff7f1dff',
                    fontWeight: 'bold',
                    fontSize: 18,
                    letterSpacing: 2, // This will work in a custom component
                  }}>
                    CREATE QUESTIONS
                  </Text>
                ),
                headerStyle: {
                  backgroundColor: '#00346fff',
                },
                headerTintColor: '#fff',
                headerTitleAlign: 'center',
                headerLeft: () => (
                  <TouchableOpacity 
                    onPress={() => navigation.navigate('QuizCategory')}
                    style={{
                      backgroundColor: '#1A2E6E', // Background color for icon
                      width: 35,
                      height: 35,
                      borderRadius: 20,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <Icon name="arrow-back" size={24} color="#fff" />
                  </TouchableOpacity>
                ),
              })}
            />
            <Stack.Screen 
              name='LeaderBoard' 
              component={LeaderBoard}
              options={({ navigation }) => ({
                headerShown: true,
                headerTitle: () => (
                  <Text style={{
                    color: '#eaff05ff',
                    fontWeight: 'bold',
                    fontSize: 18,
                    letterSpacing: 2, // This will work in a custom component
                  }}>
                    LEADERBOARD
                  </Text>
                ),
                headerStyle: {
                  backgroundColor: '#1A2E6E',
                },
                headerTintColor: '#fff',
                headerTitleAlign: 'center',
                headerLeft: () => (
                  <TouchableOpacity 
                    onPress={() => navigation.navigate('QuizCategory')}
                    style={{
                      backgroundColor: '#1A2E6E', // Background color for icon
                      width: 35,
                      height: 35,
                      borderRadius: 20,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <Icon name="arrow-back" size={24} color="#fff" />
                  </TouchableOpacity>
                ),
              })}
            />
            <Stack.Screen name='GamePage' component={GamePage}/>
            <Stack.Screen name='Profile' component={Profile}/>
            <Stack.Screen name='DownloadAssets' component={DownloadAssetsScreen}/>
            <Stack.Screen name='LiveMatch' component={LiveMatches}/>
            <Stack.Screen name='OnlinePanel' component={OnlinePanel}/>
          </Stack.Navigator>
        </NavigationContainer>
      </LiveMatchProvider>
    </OnlineStatusProvider>
  );
};

export default App;
