import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ImageBackground,
  Image,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

const {width, height} = Dimensions.get('window');

// Enhanced responsive sizing function
const responsiveSize = (size, factor = 0.5) => {
  const scaleFactor =
    Math.min(width, height) / (Platform.OS === 'ios' ? 375 : 360);
  return size + (scaleFactor * size - size) * factor;
};

const LandingPage = ({navigation}) => {

  const Status = async () => {
    const userData = await AsyncStorage.getItem('userData');
     
    if (userData) {
      navigation.navigate('QuizCategory');
    } else {
      navigation.navigate('Login');
    }
  };

  return (
    <ImageBackground
      source={require('../../../assets/finalBg.jpg')}
      style={styles.backgroundImage}
      resizeMode="cover"
      onError={error => console.log('Background image error:', error)}>
      <View style={styles.container}>
        <View style={styles.topSection}>
          <Image
            source={require('../../../assets/cricklogo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Image
            source={require('../../../assets/Grip.png')}
            style={styles.welcomeImage}
            resizeMode="contain"
          />
        </View>

        <View style={styles.bottomSection}>
          <View style={styles.shinyButtonWrapper}>
            <LinearGradient
              colors={['#8C1FE9', '#CC42FE']}
              style={styles.buttonContainer}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}>
              <TouchableOpacity
                style={styles.buttonTouchable}
                onPress={Status}
                activeOpacity={0.8}>
                <Text allowFontScaling={false}  style={styles.buttonText}>Let's Play</Text>
              </TouchableOpacity>
            </LinearGradient>
          </View>

          <Text style={styles.footerText1}
          allowFontScaling={false} 
          >
            Where cricket rules test your brain, 
          </Text>
          <Text style={styles.footerText2}>not your batting.</Text>
        </View>
      </View>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  topSection: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    flexDirection: 'column',
    gap: 60,
    paddingBottom: responsiveSize(205),
    
  },
  bottomSection: {
    paddingBottom: responsiveSize(40),
    alignItems: 'center',
  },
  welcomeImage: {
    width: responsiveSize(204, 0.7),
    height: responsiveSize(400, 0.7),
    maxWidth: '90%',
    marginBottom: responsiveSize(-210, 0.7),
    marginLeft: responsiveSize(30),
  },
  shinyButtonWrapper: {
    borderRadius: responsiveSize(30),
    padding: responsiveSize(2),
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    shadowColor: '#fff',
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.8,
    shadowRadius: responsiveSize(10),
  },
  buttonContainer: {
    borderRadius: responsiveSize(30),
    paddingVertical: responsiveSize(12),
    paddingHorizontal: responsiveSize(50),
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: responsiveSize(2)},
    shadowOpacity: 0.3,
    shadowRadius: responsiveSize(4),
    elevation: 5,
  },
  buttonTouchable: {
    width: '100%',
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: responsiveSize(20),
    includeFontPadding: false, // For better Android text rendering
  },
  footerText1: {
    color: 'gray',
    width: responsiveSize(240),
    textAlign: 'center',
    lineHeight: responsiveSize(20),
    marginTop: responsiveSize(30),
    marginBottom: responsiveSize(10),
    fontSize: responsiveSize(14),
  },
  footerText2: {
    color: 'gray',
    width: responsiveSize(240),
    textAlign: 'center',
    marginTop: responsiveSize(-15),
    lineHeight: responsiveSize(20),
    marginBottom: responsiveSize(10),
    fontSize: responsiveSize(14),
  },
  logo: {
    width: 265,
    height: 115,
  },
});

export default LandingPage;
