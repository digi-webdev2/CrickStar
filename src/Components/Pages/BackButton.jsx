import React, { useState, useEffect } from 'react';
import { 
  TouchableOpacity, 
  StyleSheet, 
  Modal, 
  View, 
  Text, 
  TouchableHighlight,
  BackHandler 
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useNavigation, useRoute } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const BackButton = ({ style, iconColor = '#FFFFFF', iconSize = 24 }) => {
  const navigation = useNavigation();
  const route = useRoute();
  const [showModal, setShowModal] = useState(false);
    const [matchId, setMatchId] = useState(null);

  const handleBackPress = () => {
    if (route.name === 'GamePage') {
      setShowModal(true);
      return true; 
    }else if(route.name === 'Profile'){
      navigation.goBack();
      return true;
    }
    navigation.goBack();
    return false; 
  };

  const handleQuit = () => {
    setShowModal(false);
    handleEndLiveMatch();
    navigation.goBack();
  };

  const handleCancel = () => {
    setShowModal(false);
  };

useEffect(() => {
  const backHandler = BackHandler.addEventListener(
    'hardwareBackPress',
    handleBackPress,
  );

  return () => backHandler.remove(); 
}, [route.name]);

  const handleEndLiveMatch = async() =>{
       
    try {
      const response = await axios.patch(`http://192.168.1.10:7700/api/endLiveMatch`,{
        matchId: matchId,
      });

      if(response){
        console.log("Match ended successfully", response.data);
      }
    } catch (error) {
      console.log("Error ending live match:", error);
    }
  }
   
  useEffect(() => { 
    const getMatchId = async () => {
      const matchData = await AsyncStorage.getItem('MatchId');
        setMatchId(JSON.parse(matchData));
       console.log("Match ID:", JSON.parse(matchData));
    }
    getMatchId();
  },[]);


  

  return (
    <>
      <TouchableOpacity 
        style={[styles.button, style]}
        onPress={handleBackPress}
      >
        <Icon name="arrow-back" size={iconSize} color={iconColor} />
      </TouchableOpacity>

      <Modal
        animationType="slide"
        transparent={true}
        visible={showModal}
        onRequestClose={handleCancel}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalText}>Are you sure you want to quit?</Text>
            <Text style={styles.modalSubText}>Your progress may be lost.</Text>
            
            <View style={styles.buttonContainer}>
              <TouchableHighlight
                style={[styles.modalButton, styles.cancelButton]}
                onPress={handleCancel}
                underlayColor="#DDDDDD"
              >
                <Text style={styles.buttonText}>Cancel</Text>
              </TouchableHighlight>
              
              <TouchableHighlight
                style={[styles.modalButton, styles.quitButton]}
                onPress={handleQuit}
                underlayColor="#C62828"
              >
                <Text style={[styles.buttonText, styles.quitButtonText]}>Quit</Text>
              </TouchableHighlight>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  button: {
    padding: 10,
    position: 'absolute',
    top: 10,
    left: 10,
    zIndex: 10,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 10,
    width: '80%',
    alignItems: 'center',
  },
  modalText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
    textAlign: 'center',
  },
  modalSubText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  modalButton: {
    padding: 12,
    borderRadius: 5,
    width: '45%',
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#E0E0E0',
  },
  quitButton: {
    backgroundColor: '#F44336',
  },
  buttonText: {
    fontWeight: 'bold',
  },
  quitButtonText: {
    color: 'white',
  },
});

export default BackButton; 