import { View, Text } from 'react-native'
import React from 'react'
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
import Test from './src/Components/Pages/Test';
import OnlinePanel from './src/Components/OnlinePanel/OnlinePanel';


const Stack = createNativeStackNavigator(); 

const App = () => { 
  return (
    <OnlineStatusProvider>
      <LiveMatchProvider>
        <NavigationContainer>
          <Stack.Navigator initialRouteName='LandingPage' screenOptions={{headerShown:false}}>
          <Stack.Screen name='LandingPage' component={LandingPage}/>
          <Stack.Screen name='Login' component={Login}/>
          <Stack.Screen name='Home' component={Home}/>
          <Stack.Screen name='QuizCategory' component={QuizCategory}/>
          <Stack.Screen name='CreateQuestion' component={CreateQuestion}/>
          <Stack.Screen name='GamePage' component={GamePage}/>
          <Stack.Screen name='Profile' component={Profile}/>
          <Stack.Screen name='LeaderBoard' component={LeaderBoard}/>
          <Stack.Screen name='DownloadAssets' component={DownloadAssetsScreen}/>
          <Stack.Screen name='LiveMatch' component={LiveMatches}/>
          <Stack.Screen name='OnlinePanel' component={OnlinePanel}/>
          </Stack.Navigator> 
        </NavigationContainer>
      </LiveMatchProvider>
    </OnlineStatusProvider>
  )
}

export default App