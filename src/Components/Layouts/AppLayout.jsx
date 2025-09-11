import React from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Platform,
} from 'react-native';
import BottomNavigator from '../Navigator/BottomNavigator';

const AppLayout = ({ 
  children, 
  showBottomNavigator = true,
}) => {
  return (
    <View style={styles.fullContainer}>
      <SafeAreaView style={[styles.container]}>
        {/* Main content area */}
        <View style={[styles.content]}>
          {children}
        </View>
      </SafeAreaView>
      
      {/* Your custom bottom navigator - outside the SafeAreaView */}
      {showBottomNavigator && <BottomNavigator />}
    </View>
  );
};

const styles = StyleSheet.create({
  fullContainer: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});

export default AppLayout;