import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  TouchableWithoutFeedback,
  ScrollView,
  ImageBackground,
  Modal,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {checkAssetsExist} from '../../Utility/assetUtils';

const {width, height} = Dimensions.get('window');

const responsiveSize = (size, factor = 0.7) => {
  const scaleFactor =
    Math.min(width, height) / (Platform.OS === 'ios' ? 375 : 360);
  return size + (scaleFactor * size - size) * factor;
};

const Login = ({navigation}) => {
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);
  const [userId, setUserId] = useState('');
  const [Password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  React.useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setKeyboardVisible(true),
    );
    const keyboardDidHideListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboardVisible(false),
    );

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  const handleLogin = async () => {
    // Validate empty fields first
    if (!userId.trim() || !Password.trim()) {
      setErrorMessage('Please enter both User ID and Password');
      setShowErrorModal(true);
      return;
    }

    try {
      setLoading(true);
      console.log('Login attempt for user:', userId);

      const response = await axios.post(
        `http://192.168.1.10:7700/api/loginUser`,
        {
          UName: userId,
          PASSWORD: Password,
        },
        {
          timeout: 10000,
        },
      );
     
      if (!response.data) {
        throw new Error('Empty response from server');
      }

      console.log('Login successful', response.data);
      await AsyncStorage.setItem('userData', JSON.stringify(response.data));

      const assetsExist = await checkAssetsExist('DIGI');

      if (!assetsExist) {
        // Navigate to download screen with callback
        navigation.navigate('DownloadAssets', {
          onSuccess: () => {
            navigation.reset({
              index: 0,
              routes: [{name: 'LandingPage'}, {name: 'QuizCategory'}],
            });
          },
          onError: () => {
            Alert.alert(
              'Download Error',
              'Assets failed to download, but you can continue with limited functionality',
              [
                {
                  text: 'Continue Anyway',
                  onPress: () => {
                    navigation.reset({
                      index: 0,
                      routes: [{name: 'LandingPage'}, {name: 'QuizCategory'}],
                    });
                  },
                },
              ],
            );
          },
        });
      } else {
        navigation.reset({
          index: 0,
          routes: [{name: 'LandingPage'}, {name: 'QuizCategory'}],
        });
      }
    } catch (error) {
      console.error('Login error:', error);

      let errorMessage = 'Login failed. Please try again.';
      if (error.response) {
        if (error.response.status === 401) {
          errorMessage = 'Invalid username or password';
        } else if (error.response.status >= 500) {
          errorMessage = 'Server error. Please try again later.';
        }
      } else if (error.request) {
        errorMessage = 'Network error. Please check your connection.';
      } else if (error.message.includes('timeout')) {
        errorMessage = 'Request timeout. Please try again.';
      }

      setErrorMessage(errorMessage);
      setShowErrorModal(true);
    } finally {
      setLoading(false);
    }
  };

  const ErrorModal = () => (
    <Modal
      visible={showErrorModal}
      transparent={true}
      animationType="fade"
      onRequestClose={() => setShowErrorModal(false)}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <Text allowFontScaling={false} style={styles.modalTitle}>
            Error
          </Text>
          <Text allowFontScaling={false} style={styles.modalText}>
            {errorMessage}
          </Text>
          <TouchableOpacity
            style={styles.modalButton}
            onPress={() => setShowErrorModal(false)}>
            <Text allowFontScaling={false} style={styles.modalButtonText}>
              OK
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <ImageBackground
        source={require('../../../assets/finalBg.jpg')}
        style={styles.backgroundImage}
        resizeMode="cover">
        <View style={styles.container}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.keyboardAvoidingView}
            keyboardVerticalOffset={Platform.select({
              ios: responsiveSize(40),
              android: responsiveSize(20),
            })}>
            <ScrollView
              contentContainerStyle={styles.scrollContainer}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {!isKeyboardVisible && (
                <View style={styles.logoContainer}>
                  <Image
                    source={require('../../../assets/cricklogo.png')}
                    style={styles.logo}
                    resizeMode="contain"
                  />
                </View>
              )}

              {!isKeyboardVisible && (
                <View style={styles.gripContainer}>
                  <Image
                    source={require('../../../assets/Grip.png')}
                    style={styles.gripImage}
                    resizeMode="contain"
                  />
                </View>
              )}

              <View style={styles.gradientBorder}>
                <LinearGradient
                  colors={['rgba(255,255,255,1)', 'rgba(255,255,255,0)']}
                  style={styles.gradientTopLeft}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 1}}
                />
                <LinearGradient
                  colors={['rgba(255,255,255,0)', 'rgba(255,255,255,1)']}
                  style={styles.gradientBottomRight}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 1}}
                />
                <LinearGradient
                  colors={['rgba(255,255,255,1)', 'rgba(255,255,255,0)']}
                  style={styles.gradientBottomLeft}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 1}}
                />
                <LinearGradient
                  colors={['rgba(255,255,255,0)', 'rgba(255,255,255,1)']}
                  style={styles.gradientTopRight}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 1}}
                />

                <View style={styles.loginContainer}>
                  {/* <Text allowFontScaling={false} style={styles.loginTitle}>
                    Login
                  </Text> */}

                  <TextInput
                    allowFontScaling={false}
                    style={styles.input}
                    placeholder="User ID"
                    placeholderTextColor="#AAA"
                    autoCapitalize="none"
                    value={userId}
                    onChangeText={setUserId}
                    onFocus={() => setKeyboardVisible(true)}
                  />

                  <TextInput
                    allowFontScaling={false}
                    style={styles.input}
                    placeholder="Password"
                    placeholderTextColor="#AAA"
                    secureTextEntry
                    value={Password}
                    onChangeText={setPassword}
                    onFocus={() => setKeyboardVisible(true)}
                  />

                  <TouchableOpacity
                    style={styles.loginButton}
                    activeOpacity={0.8}
                    onPress={handleLogin}>
                    <Text
                      allowFontScaling={false}
                      style={styles.loginButtonText}>
                      Login
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
          <ErrorModal />
        </View>
      </ImageBackground>
    </TouchableWithoutFeedback>
  );
};

const modalStyle = {
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContainer: {
    width: '80%',
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  modalText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    color: '#555',
  },
  modalButton: {
    backgroundColor: '#6C63FF',
    borderRadius: 25,
    paddingVertical: 12,
    paddingHorizontal: 30,
    alignSelf: 'center',
  },
  modalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  keyboardAvoidingView: {
    flex: 1,
    width: '100%',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: responsiveSize(20),
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: responsiveSize(10),
  },
  logo: {
    width: width * 0.7,
    height: height * 0.15,
    maxWidth: 350,
    maxHeight: 150,
  },
  gripContainer: {
    alignItems: 'center',
    // marginBottom: responsiveSize(8),
  },
  gripImage: {
    width: responsiveSize(135),
    height: responsiveSize(250),
    marginTop: responsiveSize(-10),
  },
  gradientBorder: {
    width: responsiveSize(320),
    maxWidth: '90%',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderRadius: responsiveSize(15),
    padding: responsiveSize(20),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
    position: 'relative',
    marginBottom: responsiveSize(20),
  },
  gradientTopLeft: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '50%',
    height: responsiveSize(2),
    borderTopLeftRadius: responsiveSize(15),
  },
  gradientBottomRight: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: '50%',
    height: responsiveSize(2),
    borderBottomRightRadius: responsiveSize(15),
  },
  gradientBottomLeft: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: '50%',
    height: responsiveSize(2),
    borderBottomRightRadius: responsiveSize(15),
  },
  gradientTopRight: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '50%',
    height: responsiveSize(2),
    borderBottomRightRadius: responsiveSize(15),
  },
  loginContainer: {
    marginTop: responsiveSize(10),
    padding: responsiveSize(10),
  },
  loginTitle: {
    color: 'white',
    fontSize: responsiveSize(24),
    fontWeight: 'bold',
    marginBottom: responsiveSize(25),
    textAlign: 'center',
    includeFontPadding: false,
  },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    color: 'white',
    borderRadius: responsiveSize(25),
    padding: responsiveSize(15),
    marginBottom: responsiveSize(18),
    fontSize: responsiveSize(16),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    includeFontPadding: false,
  },
  loginButton: {
    borderRadius: responsiveSize(25),
    padding: responsiveSize(14),
    alignItems: 'center',
    marginTop: responsiveSize(15),
    backgroundColor: '#C0C0C0',
    borderWidth: 4,
    borderColor: '#aaa',
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 3,
    elevation: 4,
  },
  loginButtonText: {
    color: 'purple',
    fontWeight: 'bold',
    fontSize: responsiveSize(16),
    includeFontPadding: false,
  },
  ...modalStyle,
});

export default Login;
