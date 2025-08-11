import React, {useState, useEffect} from 'react';
import {downloadAssets} from '../../Utility/assetDownloader';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  ImageBackground,
  Image,
} from 'react-native';

const {width, height} = Dimensions.get('window');

const responsiveSize = (size, factor = 0.5) => {
  const scaleFactor =
    Math.min(width, height) / (Platform.OS === 'ios' ? 375 : 360);
  return size + (scaleFactor * size - size) * factor;
};

const DownloadAssetsScreen = ({navigation, route}) => {
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('Preparing download...');
  const {folderName} = route.params;

  useEffect(() => {
    const initDownload = async () => {
      try {
        await downloadAssets(
          folderName,
          p => setProgress(p),
          s => setStatus(s),
        );
        navigation.replace('QuizCategory');
      } catch (error) {
        setStatus(`Download failed: ${error.message}`);
      }
    };

    initDownload();
  }, []);

  return (
    <ImageBackground
      source={require('../../../assets/finalBg.jpg')}
      style={styles.backgroundImage}
      resizeMode="cover">
      <View style={styles.mainContainer}>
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

        <View style={styles.downloadContainer}>
          <Text allowFontScaling={false}  style={styles.title}>Downloading Resources</Text>
          <View style={styles.progressOuter}>
            <View 
              style={[
                styles.progressInner, 
                {width: `${progress}%`}
              ]} 
            />
          </View>
          <Text allowFontScaling={false}  style={styles.progressText}>{Math.round(progress)}%</Text>
        </View>
      </View>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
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
    gap: 20,
    paddingBottom: responsiveSize(205),
    marginBottom:218,
  },
  downloadContainer: {
    position: 'absolute',
    bottom: responsiveSize(100),
    left: 0,
    right: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    padding: 20,
    marginHorizontal: 20,
    borderRadius: 15,
    alignItems: 'center',
  },
  title: {
    fontSize: responsiveSize(18),
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  status: {
    fontSize: responsiveSize(14),
    color: '#555',
    marginBottom: 20,
    textAlign: 'center',
  },
  progressOuter: {
    height: responsiveSize(15),
    width: '80%',
    backgroundColor: '#e0e0e0',
    borderRadius: responsiveSize(10),
    overflow: 'hidden',
    marginBottom: responsiveSize(10),
  },
  progressInner: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: responsiveSize(10),
  },
  progressText: {
    fontSize: responsiveSize(16),
    fontWeight: 'bold',
    color: '#333',
  },
  logo: {
    width: 265,
    height: 115,
  },
  welcomeImage: {
    width: responsiveSize(204, 0.7),
    height: responsiveSize(400, 0.7),
    maxWidth: '90%',
    marginBottom: responsiveSize(-210, 0.7),
    marginLeft: responsiveSize(30),
  },
});

export default DownloadAssetsScreen;