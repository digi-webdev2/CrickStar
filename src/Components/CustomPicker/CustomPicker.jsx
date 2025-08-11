import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';


const CustomPicker = ({ 
  selectedValue, 
  onValueChange, 
  items, 
  placeholder = "Select an option",
  enabled = true,
  style,
  containerStyle 
}) => {
  const [isVisible, setIsVisible] = useState(false);
  
  const selectedItem = items.find(item => item.value === selectedValue);
  
  const handleSelect = (value) => {
    onValueChange(value);
    setIsVisible(false);
  };
  
  return (
    <View style={[styles.customPickerContainer, containerStyle]}>
      <TouchableOpacity
        style={[
          styles.pickerButton,
          !enabled && styles.disabledPicker,
          style
        ]}
        onPress={() => enabled && setIsVisible(true)}
        disabled={!enabled}
      >
        <Text allowFontScaling={false}  style={[
          styles.pickerButtonText,
          !selectedValue && styles.placeholderText,
          !enabled && styles.disabledText
        ]}>
          {selectedItem?.label || placeholder}
        </Text>
        <Icon 
          name={isVisible ? "keyboard-arrow-up" : "keyboard-arrow-down"} 
          size={24} 
          color={enabled ? "#FFD700" : "#666"} 
        />
      </TouchableOpacity>
      
      <Modal
        visible={isVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsVisible(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text allowFontScaling={false}  style={styles.modalTitle}>Select Option</Text>
              <TouchableOpacity onPress={() => setIsVisible(false)}>
                <Icon name="close" size={24} color="#FFD700" />
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={items}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.optionItem,
                    selectedValue === item.value && styles.selectedOption
                  ]}
                  onPress={() => handleSelect(item.value)}
                >
                  <Text allowFontScaling={false}  style={[
                    styles.optionText,
                    selectedValue === item.value && styles.selectedOptionText
                  ]}>
                    {item.label}
                  </Text>
                  {selectedValue === item.value && (
                    <Icon name="check" size={20} color="#FFD700" />
                  )}
                </TouchableOpacity>
              )}
              showsVerticalScrollIndicator={false}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};


const styles = StyleSheet.create({
  customPickerContainer: {
    position: 'relative',
  },
  pickerButton: {
    backgroundColor: '#1C2E6E',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(255, 215, 0, 0.3)',
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 50,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  pickerButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
    flex: 1,
  },
  placeholderText: {
    color: '#B0B0B0',
    fontStyle: 'italic',
  },
  disabledPicker: {
    backgroundColor: '#2C2C2C',
    borderColor: 'rgba(255, 215, 0, 0.1)',
  },
  disabledText: {
    color: '#666',
  },
  
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#1C2E6E',
    borderRadius: 16,
    width: '85%',
    maxHeight: '60%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 215, 0, 0.2)',
  },
  modalTitle: {
    color: '#FFD700',
    fontSize: 18,
    fontWeight: '600',
  },
  optionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  selectedOption: {
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
  },
  optionText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
    flex: 1,
  },
  selectedOptionText: {
    color: '#FFD700',
    fontWeight: '600',
  },
});

export default CustomPicker;