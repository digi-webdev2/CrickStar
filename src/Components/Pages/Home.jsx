import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Keyboard,
  Platform, 
  TouchableWithoutFeedback,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import React, {useEffect, useState} from 'react';
import Icon from 'react-native-vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const {width, height} = Dimensions.get('window');
const responsiveSize = (size, factor = 0.5) => {
  const scaleFactor =
    Math.min(width, height) / (Platform.OS === 'ios' ? 375 : 360);
  return size + (scaleFactor * size - size) * factor;
};

const Home = () => {
  const [mrName, setMrName] = useState('');
  const [activeTab, setActiveTab] = useState('All');
  const [mrObj, setMrObj] = useState();
  const [allDoc, setAllDoc] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredDoctors, setFilteredDoctors] = useState([]);

  useEffect(() => {
    const getDoctors = async () => {
      const userData = await AsyncStorage.getItem('userData');
      const data = JSON.parse(userData);
      console.log('name', data.mrName);
      setMrName(data.mrName);
      setMrObj(data.ObjmrId);

      try {
        const response = await axios.get(
          `http://192.168.1.15:7700/api/getAllDoctors/${data.ObjmrId}`,
        );

        if (response) {
          console.log('got doctors', response.data);
          const doctors = response.data.Doctors.flat();
          setAllDoc(doctors);
          setFilteredDoctors(doctors); 
        }
      } catch (error) {
        console.log('error getting doc', error);
      }
    };
    getDoctors();
  }, []);

  // Filter doctors based on search query
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredDoctors(allDoc);
    } else {
      const filtered = allDoc.filter(doctor =>
        doctor.DoctorName.toLowerCase().includes(searchQuery.toLowerCase()),
      );
      setFilteredDoctors(filtered);
    }
  }, [searchQuery, allDoc]);

  const renderDoctorCard = doctor => (
    <TouchableOpacity
      key={doctor._id}
      style={styles.doctorCard}
      onPress={() =>
        navigation.navigate('DoctorDetails', {doctorId: doctor._id})
      }>
      <View style={styles.doctorInfo}>
        <Text allowFontScaling={false}  style={styles.doctorName}>{doctor.DoctorName}</Text>
        <Text allowFontScaling={false}  style={styles.doctorSpecialty}>{doctor.State}</Text>
      </View>
      <Icon name="chevron-right" size={24} color="white" />
    </TouchableOpacity>
  );

  const renderTabContent = () => {
    let doctorsToRender = [];
    
    switch (activeTab) {
      case 'All':
        doctorsToRender = filteredDoctors;
        break;
      case 'Favorite':
        doctorsToRender = favoriteDoc; 
        break;
      case 'Recent':
        doctorsToRender = recentDoc; 
        break;
      default:
        doctorsToRender = [];
    }

    return (
      <View style={styles.tabContent}>
        {doctorsToRender.length > 0 ? (
          doctorsToRender.map(doctor => renderDoctorCard(doctor))
        ) : (
          <Text allowFontScaling={false}  style={styles.noDoctorsText}>
            {searchQuery.trim() !== '' && filteredDoctors.length === 0
              ? 'No doctors match your search'
              : activeTab === 'All'
              ? 'No doctors found'
              : activeTab === 'Favorite'
              ? 'No favorite doctors'
              : 'No recent doctors'}
          </Text>
        )}
      </View>
    );
  };

  return (
    <View style={styles.Container}>
      <View style={styles.subContainer}>
        <View style={{alignItems: 'flex-start'}}>
          <Text allowFontScaling={false}  style={styles.name}>{mrName}</Text>
        </View>
        <View
          style={{alignItems: 'flex-end', marginTop: -30, marginBottom: 20}}>
          <Image
            source={require('../../../assets/cricklogo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <View style={styles.inputWrapper}>
          <Icon
            name="search"
            size={20}
            color="white"
            style={styles.searchIcon}
          />
          <Text allowFontScaling={false} Input
            style={styles.searchSpace}
            placeholder="Search doctors..."
            placeholderTextColor="rgba(255,255,255,0.5)"
            keyboardType="default"
            autoCapitalize="words"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'All' && styles.activeTab]}
            onPress={() => setActiveTab('All')}>
            <Text allowFontScaling={false} 
              style={[
                styles.tabText,
                activeTab === 'All' && styles.activeTabText,
              ]}>
              All
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === 'Favorite' && styles.activeTab,
            ]}
            onPress={() => setActiveTab('Favorite')}>
            <Text allowFontScaling={false} 
              style={[
                styles.tabText,
                activeTab === 'Favorite' && styles.activeTabText,
              ]}>
              Favorite
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === 'Recent' && styles.activeTab,
            ]}
            onPress={() => setActiveTab('Recent')}>
            <Text allowFontScaling={false} 
              style={[
                styles.tabText,
                activeTab === 'Recent' && styles.activeTabText,
              ]}>
              Recent
            </Text>
          </TouchableOpacity>
        </View>

        {renderTabContent()}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  Container: {
    flex: 1,
    backgroundColor: '#1C2E6E',
    padding: 16,
  },
  subContainer: {
    backgroundColor: '#4A399F',
    padding: 10,
    borderRadius: 4,
  },
  searchSpace: {
    backgroundColor: '#FFFFFF30',
    color: 'white',
    borderRadius: responsiveSize(8),
    paddingVertical: Platform.select({
      ios: responsiveSize(15),
      android: responsiveSize(12),
    }),
    paddingLeft: 45,
    marginBottom: responsiveSize(18),
    fontSize: responsiveSize(16),
    borderWidth: Platform.select({android: 0.5, ios: 0}),
    borderColor: 'rgba(255,255,255,0.1)',
    includeFontPadding: false,
  },
  inputWrapper: {
    position: 'relative',
    justifyContent: 'center',
  },
  searchIcon: {
    position: 'absolute',
    top: 15,
    left: 10,
    zIndex: 1,
  },
  name: {
    fontSize: 18,
    color: 'white',
    textAlign: 'center',
    marginTop: 10,
  },
  logo: {
    width: 101,
    height: 36,
  },
  headerContainer: {
    flex: 1,
    marginBottom: 45,
  },
  tabsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#FFFFFF30',
    paddingBottom: 10,
  },
  tabButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  activeTab: {
    backgroundColor: '#FFFFFF30',
  },
  tabText: {
    color: 'white',
    fontSize: responsiveSize(14),
  },
  activeTabText: {
    fontWeight: 'bold',
    color: '#FFF',
  },
  tabContent: {
    padding: 10,
    alignItems: 'center',
  },
  doctorCard: {
    backgroundColor: '#8C1FE9',
    borderRadius: 10,
    padding: 15,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  doctorInfo: {
    flex: 1,
  },
  doctorName: {
    color: 'white',
    fontSize: responsiveSize(16),
    fontWeight: 'bold',
    marginBottom: 4,
  },
  doctorSpecialty: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: responsiveSize(14),
  },
  noDoctorsText: {
    color: 'white',
    textAlign: 'center',
    marginTop: 20,
    fontSize: responsiveSize(16),
  },
  tabContent: {
    width: '100%',
    marginTop: 10,
  },
});

export default Home;
