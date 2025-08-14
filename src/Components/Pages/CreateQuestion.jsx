import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  ScrollView,
  Dimensions,
  Alert,
  FlatList,
  // CheckBox,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {Picker} from '@react-native-picker/picker';
import BottomNavigator from '../Navigator/BottomNavigator';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CheckBox from '@react-native-community/checkbox';
import BackButton from './BackButton';
import CustomPicker from '../CustomPicker/CustomPicker';

const {width, height} = Dimensions.get('window');

const CreateQuestionScreen = () => {
  const [modalVisible, setModalVisible] = useState(false);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState({
    a: '',
    b: '',
    c: '',
    d: '',
  });
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [difficulty, setDifficulty] = useState('easy');
  const [category, setCategory] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFormValid, setIsFormValid] = useState(false);
  const [excelModalVisible, setExcelModalVisible] = useState(false);

  const [allQuestions, setAllQuestions] = useState([]);
  const [selectedQuestions, setSelectedQuestions] = useState([]);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [expandedQuestion, setExpandedQuestion] = useState(null);
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [visibleOptions, setVisibleOptions] = useState(1); // Start with 1 option visible

  const [aiModalVisible, setAiModalVisible] = useState(false);
  const [aiCategory, setAiCategory] = useState('Science');
  const [aiDifficulty, setAiDifficulty] = useState('Easy');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedQuestion, setGeneratedQuestion] = useState(null);
  const [currentFilter, setCurrentFilter] = useState({
    level: '',
    category: '',
  });
  const [selectionCounts, setSelectionCounts] = useState({
    Easy: 0,
    Medium: 0,
    Hard: 0,
  });

  const [modalAlertVisible, setModalAlertVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalMessage, setModalMessage] = useState('');
  const [modalType, setModalType] = useState('success'); // 'success' or 'error'

  useEffect(() => {
    const fetchAllQuestions = async () => {
      if (excelModalVisible) {
        setIsLoadingQuestions(true);
        try {
          const response = await axios.get(
            'http://192.168.1.12:7700/api/fetchAllQuestions',
          );
          console.log('fetched questions', response.data);
          setAllQuestions(response.data);
        } catch (error) {
          console.error('Error fetching questions:', error);
          showErrorModal(
            'Error',
            'An unexpected error occurred while fetching quetions',
          );
        } finally {
          setIsLoadingQuestions(false);
        }
      }
    };

    fetchAllQuestions();
  }, [excelModalVisible]);

  const toggleQuestionSelection = (questionId, questionLevel) => {
    setSelectedQuestions(prev => {
      // Check if already selected
      if (prev.includes(questionId)) {
        setSelectionCounts(prevCounts => ({
          ...prevCounts,
          [questionLevel]: prevCounts[questionLevel] - 1,
        }));
        return prev.filter(id => id !== questionId);
      }

      // Check if we can select more of this level
      if (selectionCounts[questionLevel] >= 2) {
        Alert.alert(
          'Maximum Reached',
          `You can only select 2 ${questionLevel} questions`,
        );
        return prev;
      }

      // If we can select, update counts and selection
      setSelectionCounts(prevCounts => ({
        ...prevCounts,
        [questionLevel]: prevCounts[questionLevel] + 1,
      }));

      // Automatically move to next level if completed
      if (selectionCounts[questionLevel] + 1 === 2) {
        if (questionLevel === 'Easy' && selectionCounts.Medium < 2) {
          setCurrentFilter(prev => ({...prev, level: 'Medium'}));
        } else if (questionLevel === 'Medium' && selectionCounts.Hard < 2) {
          setCurrentFilter(prev => ({...prev, level: 'Hard'}));
        }
      }

      return [...prev, questionId];
    });
  };

  const toggleExpandQuestion = questionId => {
    setExpandedQuestion(prev => (prev === questionId ? null : questionId));
  };

  const handleSubmitSelectedQuestions = async () => {
    if (
      selectionCounts.Easy < 2 ||
      selectionCounts.Medium < 2 ||
      selectionCounts.Hard < 2
    ) {
      showErrorModal(
        'Incomplete Selection',
        `Please select 2 Easy, 2 Medium, and 2 Hard questions.\n\nCurrent selection:\nEasy: ${selectionCounts.Easy}/2\nMedium: ${selectionCounts.Medium}/2\nHard: ${selectionCounts.Hard}/2`,
      );
      return;
    }

    try {
      const userData = await AsyncStorage.getItem('userData');
      const data = JSON.parse(userData);
      const selectedQuestionsData = allQuestions.filter(q =>
        selectedQuestions.includes(q._id),
      );

      const response = await axios.post(
        `http://192.168.1.12:7700/api/addSixQuestionsByUser/${data.ObjuserId}`,
        {
          questions: selectedQuestionsData,
        },
      );

      if (response) {
        setExcelModalVisible(false);
        setSelectedQuestions([]);
        setSelectionCounts({Easy: 0, Medium: 0, Hard: 0});
        setCurrentFilter({level: 'Easy', category: 'Science'});
        showSuccessModal(
          'Success',
          'Questions Added successfully',
        );
      } else {
        showErrorModal('Error', 'Failed to save questions');
      }
    } catch (error) {
      showErrorModal('Error', 'An unexpected error occurred');
    }
  };

  // Check form validity whenever any field changes
  useEffect(() => {
    const checkFormValidity = () => {
      const isQuestionValid = question.trim().length > 0;
      const areOptionsValid = Object.values(options).every(
        opt => opt.trim().length > 0,
      );
      setIsFormValid(isQuestionValid && areOptionsValid);
    };

    checkFormValidity();
  }, [question, options]);

  const handleOptionChange = (key, value) => {
    setOptions(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSubmit = async () => {
    if (!isFormValid) return;

    setIsSubmitting(true);

    try {
      const userData = await AsyncStorage.getItem('userData');
      const data = JSON.parse(userData);

      const questionData = {
        question: question.trim(),
        category: category,
        level: difficulty,
        answerOptions: [
          {
            answer: options.a.trim(),
            isCorrect: correctAnswer === 'a',
          },
          {
            answer: options.b.trim(),
            isCorrect: correctAnswer === 'b',
          },
          {
            answer: options.c.trim(),
            isCorrect: correctAnswer === 'c',
          },
          {
            answer: options.d.trim(),
            isCorrect: correctAnswer === 'd',
          },
        ],
      };

      const response = await axios.post(
        `http://192.168.1.12:7700/api/addQuestionByUser/${data.ObjuserId}`,
        questionData,
      );

      if (response.data.success) {
        showSuccessModal('Success', 'Question created successfully!');
        resetForm();
      } else {
        throw new Error(response.data.message || 'Failed to create question');
      }
    } catch (error) {
      console.error('Error creating question:', error);
      showErrorModal('Error', error.message || 'Failed to create question');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setModalVisible(false);
    setQuestion('');
    setOptions({a: '', b: '', c: '', d: ''});
    setCorrectAnswer('a');
    setDifficulty('Easy');
    setCategory('Science');
    setIsFormValid(false);
  };

  const shuffleArray = (array) => {
  const shuffled = [...array]; // avoid mutating the original
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};


const getFilteredQuestions = () => {
  const filtered = allQuestions.filter(question => {
    return (
      question.level === currentFilter.level &&
      question.category === currentFilter.category
    );
  });

  return shuffleArray(filtered); 
};


  const generateQuestionWithAI = async () => {
    try {
    } catch (error) {}
  };

  const categoryOptions = [
    {label: 'Science', value: 'Science'},
    {label: 'History', value: 'History'},
    {label: 'Sports', value: 'Sports'},
    {label: 'Mathematics', value: 'Mathematics'},
    {label: 'Politics', value: 'Politics'},
    {label: 'Astronomy', value: 'Astronomy'},
  ];

  const answerOptions = [
    {label: 'Option A', value: 'a'},
    {label: 'Option B', value: 'b'},
    {label: 'Option C', value: 'c'},
    {label: 'Option D', value: 'd'},
  ];

  const handleAddOption = () => {
    if (visibleOptions < 4) {
      setVisibleOptions(prev => prev + 1);
    }
  };

  const showSuccessModal = (title, message) => {
    setModalTitle(title);
    setModalMessage(message);
    setModalType('success');
    setModalAlertVisible(true);
  };

  const showErrorModal = (title, message) => {
    setModalTitle(title);
    setModalMessage(message);
    setModalType('error');
    setModalAlertVisible(true);
  };

  return (
    <View style={{flex: 1}}>
      <BackButton style={styles.backButton} />
      <View style={styles.container}>
        <Text allowFontScaling={false}  style={styles.header}>Create New Question</Text>

        <View style={styles.optionsContainer}>
          {/* Create Option */}
          <TouchableOpacity
            style={styles.optionCard}
            onPress={() => setModalVisible(true)}>
            <Icon name="create" size={40} color="#F26F21" />
            <Text allowFontScaling={false}  style={styles.optionText}>CREATE</Text>
          </TouchableOpacity>

          {/* AI Generate Option */}
          <TouchableOpacity
            style={styles.optionCard}
            onPress={() => {
              setAiModalVisible(true);
              setGeneratedQuestion(null);
            }}>
            <Icon name="auto-awesome" size={40} color="#F26F21" />
            <Text allowFontScaling={false}  style={styles.optionText}>AI GENERATE</Text>
          </TouchableOpacity>

          {/* Choose From Option */}
          <TouchableOpacity
            style={styles.optionCard}
            onPress={() => setExcelModalVisible(true)}>
            <Icon name="collections" size={40} color="#F26F21" />
            <Text allowFontScaling={false}  style={styles.optionText}>CHOOSE FROM</Text>
          </TouchableOpacity>
        </View>

        {/* Create Question Modal */}
        <Modal
          animationType="slide"
          transparent={false}
          visible={modalVisible}
          onRequestClose={() => !isSubmitting && setModalVisible(false)}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text allowFontScaling={false}  style={styles.modalTitle}>Create Question</Text>
              <TouchableOpacity
                onPress={() => !isSubmitting && setModalVisible(false)}
                disabled={isSubmitting}>
                <Icon name="close" size={24} color="#F26F21" />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.modalContent}
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}>
              {/* Category Picker */}
              <View style={styles.inputContainer}>
                <Text allowFontScaling={false}  style={styles.label}>Category</Text>
                <CustomPicker
                  selectedValue={category}
                  onValueChange={setCategory}
                  items={categoryOptions}
                  placeholder="Select a category"
                />
              </View>

              {/* Question Input */}
              <View style={styles.inputContainer}>
                <Text allowFontScaling={false}  style={styles.label}>Question (max 200 characters)</Text>
                <TextInput allowFontScaling={false} Input
                  style={styles.questionInput}
                  multiline
                  maxLength={200}
                  value={question}
                  onChangeText={setQuestion}
                  placeholder="Enter your question here..."
                  editable={!isSubmitting}
                />
                <Text allowFontScaling={false}  style={styles.charCount}>{question.length}/200</Text>
              </View>

              <View>
                {/* Render only the visible options */}
                {['a', 'b', 'c', 'd'].slice(0, visibleOptions).map(option => (
                  <View key={option} style={styles.inputContainer}>
                    <Text allowFontScaling={false}  style={styles.label}>
                      Option {option.toUpperCase()}
                    </Text>
                    <Text allowFontScaling={false} Input
                      style={styles.optionInput}
                      value={options[option]}
                      onChangeText={text => handleOptionChange(option, text)}
                      placeholder={`Enter option ${option.toUpperCase()}`}
                      editable={!isSubmitting}
                    />
                  </View>
                ))}

                {/* Add Option button (only show if less than 4 options visible) */}
                {visibleOptions < 4 && (
                  <TouchableOpacity
                    style={styles.addOptionButton}
                    onPress={handleAddOption}
                    disabled={isSubmitting}>
                    <Text allowFontScaling={false}  style={styles.addOptionButtonText}>+ Add Option</Text>
                  </TouchableOpacity>
                )}

                {/* Validation message (show if not all options filled when submitting) */}
                {!isSubmitting &&
                  Object.values(options).filter(Boolean).length < 4}
              </View>

              <View style={styles.inputContainer}>
                <Text allowFontScaling={false}  style={styles.label}>Correct Answer</Text>
                <CustomPicker
                  selectedValue={correctAnswer}
                  onValueChange={setCorrectAnswer}
                  items={answerOptions}
                  placeholder="Select correct answer"
                  enabled={!isSubmitting}
                />
              </View>

              {/* Difficulty Picker */}
              <View style={styles.inputContainer}>
                <Text allowFontScaling={false}  style={styles.label}>Difficulty Level</Text>
                <View style={styles.radioContainer}>
                  <TouchableOpacity
                    style={[
                      styles.radioButton,
                      difficulty === 'Easy' && styles.radioButtonSelected,
                      isSubmitting && styles.radioButtonDisabled,
                    ]}
                    onPress={() => !isSubmitting && setDifficulty('Easy')}
                    disabled={isSubmitting}>
                    <View style={styles.radioCircle}>
                      {difficulty === 'Easy' && (
                        <View style={styles.radioInner} />
                      )}
                    </View>
                    <Text allowFontScaling={false} 
                      style={[
                        styles.radioText,
                        difficulty === 'Easy' && styles.radioTextSelected,
                        isSubmitting && styles.radioTextDisabled,
                      ]}>
                      Easy
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.radioButton,
                      difficulty === 'Medium' && styles.radioButtonSelected,
                      isSubmitting && styles.radioButtonDisabled,
                    ]}
                    onPress={() => !isSubmitting && setDifficulty('Medium')}
                    disabled={isSubmitting}>
                    <View style={styles.radioCircle}>
                      {difficulty === 'Medium' && (
                        <View style={styles.radioInner} />
                      )}
                    </View>
                    <Text allowFontScaling={false} 
                      style={[
                        styles.radioText,
                        difficulty === 'Medium' && styles.radioTextSelected,
                        isSubmitting && styles.radioTextDisabled,
                      ]}>
                      Medium
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.radioButton,
                      difficulty === 'Hard' && styles.radioButtonSelected,
                      isSubmitting && styles.radioButtonDisabled,
                    ]}
                    onPress={() => !isSubmitting && setDifficulty('Hard')}
                    disabled={isSubmitting}>
                    <View style={styles.radioCircle}>
                      {difficulty === 'Hard' && (
                        <View style={styles.radioInner} />
                      )}
                    </View>
                    <Text allowFontScaling={false} 
                      style={[
                        styles.radioText,
                        difficulty === 'Hard' && styles.radioTextSelected,
                        isSubmitting && styles.radioTextDisabled,
                      ]}>
                      Hard
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.submitButton,
                  (!isFormValid || isSubmitting) && styles.disabledButton,
                ]}
                onPress={handleSubmit}
                disabled={!isFormValid || isSubmitting}>
                <Text allowFontScaling={false}  style={styles.submitButtonText}>
                  {isSubmitting ? 'Creating...' : 'Create Question'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </Modal>

        <Modal
          animationType="slide"
          transparent={false}
          visible={excelModalVisible}
          onRequestClose={() => setExcelModalVisible(false)}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text allowFontScaling={false}  style={styles.modalTitle}>Choose Questions</Text>
              <TouchableOpacity
                onPress={() => {
                  setExcelModalVisible(false);
                  setSelectedQuestions([]);
                  setSelectionCounts({Easy: 0, Medium: 0, Hard: 0});
                  setCurrentFilter({level: 'Easy', category: 'Science'});
                }}>
                <Icon name="close" size={24} color="#F26F21" />
              </TouchableOpacity>
            </View>

            <View style={styles.selectionInfoContainer}>
              <View style={styles.badgeContainer}>
                <View style={[styles.selectionBadge, styles.easyBadge]}>
                  <Text allowFontScaling={false}  style={styles.badgeLabel}>Easy</Text>
                  <View style={styles.badgeProgress}>
                    <View
                      style={[
                        styles.checkmark,
                        selectionCounts.Easy >= 1 && styles.checkmarkActive,
                      ]}>
                      <Icon name="check" size={12} color="white" />
                    </View>
                    <View
                      style={[
                        styles.checkmark,
                        selectionCounts.Easy >= 2 && styles.checkmarkActive,
                      ]}>
                      <Icon name="check" size={12} color="white" />
                    </View>
                  </View>
                </View>

                <View style={[styles.selectionBadge, styles.mediumBadge]}>
                  <Text allowFontScaling={false}  style={styles.badgeLabel}>Medium</Text>
                  <View style={styles.badgeProgress}>
                    <View
                      style={[
                        styles.checkmark,
                        selectionCounts.Medium >= 1 && styles.checkmarkActive,
                      ]}>
                      <Icon name="check" size={12} color="white" />
                    </View>
                    <View
                      style={[
                        styles.checkmark,
                        selectionCounts.Medium >= 2 && styles.checkmarkActive,
                      ]}>
                      <Icon name="check" size={12} color="white" />
                    </View>
                  </View>
                </View>

                <View style={[styles.selectionBadge, styles.hardBadge]}>
                  <Text allowFontScaling={false}  style={styles.badgeLabel}>Hard</Text>
                  <View style={styles.badgeProgress}>
                    <View
                      style={[
                        styles.checkmark,
                        selectionCounts.Hard >= 1 && styles.checkmarkActive,
                      ]}>
                      <Icon name="check" size={12} color="white" />
                    </View>
                    <View
                      style={[
                        styles.checkmark,
                        selectionCounts.Hard >= 2 && styles.checkmarkActive,
                      ]}>
                      <Icon name="check" size={12} color="white" />
                    </View>
                  </View>
                </View>
              </View>

              <View style={styles.filterContainer}>
                <Text allowFontScaling={false}  style={styles.filterLabel}>Category:</Text>
                <View
                  style={[
                    styles.filterPickerContainer,
                    !currentFilter.category && styles.pickerContainerEmpty,
                  ]}>
                  <Picker
                    selectedValue={currentFilter.category}
                    onValueChange={value =>
                      setCurrentFilter(prev => ({...prev, category: value}))
                    }
                    style={styles.filterPicker}
                    dropdownIconColor="white"
                    mode="dropdown">
                    <Picker.Item
                      label="Select Category"
                      value=""
                      style={styles.placeholderItem}
                    />
                    <Picker.Item
                      label="Science"
                      value="Science"
                      style={styles.pickerItem}
                    />
                    <Picker.Item
                      label="History"
                      value="History"
                      style={styles.pickerItem}
                    />
                    <Picker.Item
                      label="Sports"
                      value="Sports"
                      style={styles.pickerItem}
                    />
                    <Picker.Item
                      label="Mathematics"
                      value="Mathematics"
                      style={styles.pickerItem}
                    />
                    <Picker.Item
                      label="Politics"
                      value="Politics"
                      style={styles.pickerItem}
                    />
                    <Picker.Item
                      label="Astronomy"
                      value="Astronomy"
                      style={styles.pickerItem}
                    />
                  </Picker>
                  {!currentFilter.category && (
                    <Icon
                      name="arrow-drop-down"
                      size={24}
                      color="white"
                      style={styles.dropdownIcon}
                    />
                  )}
                </View>
              </View>

              <View style={styles.filterContainer}>
                <Text allowFontScaling={false}  style={styles.filterLabel}>Level:</Text>
                <View style={styles.filterPickerContainer}>
                  <Picker
                    selectedValue={currentFilter.level}
                    onValueChange={value =>
                      setCurrentFilter(prev => ({...prev, level: value}))
                    }
                    style={styles.filterPicker}
                    dropdownIconColor="white"
                    mode="dropdown">
                    <Picker.Item label="Select level" value="" />
                    <Picker.Item
                      label="Easy"
                      value="Easy"
                      enabled={selectionCounts.Easy < 2}
                      style={styles.pickerItem}
                    />
                    <Picker.Item
                      label="Medium"
                      value="Medium"
                      enabled={selectionCounts.Medium < 2}
                      style={styles.pickerItem}
                    />
                    <Picker.Item
                      label="Hard"
                      value="Hard"
                      enabled={selectionCounts.Hard < 2}
                      style={styles.pickerItem}
                    />
                  </Picker>
                </View>
              </View>
            </View>

            {isLoadingQuestions ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#F26F21" />
                <Text allowFontScaling={false}  style={styles.loadingText}>Loading questions...</Text>
              </View>
            ) : (
              <FlatList
                data={getFilteredQuestions()}
                keyExtractor={item => item._id}
                renderItem={({item}) => (
                  <View style={styles.questionItem}>
                    <View style={styles.questionHeader}>
                      <CheckBox
                        value={selectedQuestions.includes(item._id)}
                        onValueChange={() =>
                          toggleQuestionSelection(item._id, item.level)
                        }
                        disabled={
                          (selectionCounts[item.level] >= 2 &&
                            !selectedQuestions.includes(item._id)) ||
                          currentFilter.level !== item.level
                        }
                      />
                      <TouchableOpacity
                        style={styles.questionTextContainer}
                        onPress={() => toggleExpandQuestion(item._id)}>
                        <Text allowFontScaling={false}  style={styles.questionText} numberOfLines={2}>
                          {item.question}
                        </Text>
                        <View style={styles.difficultyBadge}>
                          <Text allowFontScaling={false} 
                            style={[
                              styles.difficultyText,
                              item.level === 'Easy' && styles.easy,
                              item.level === 'Medium' && styles.medium,
                              item.level === 'Hard' && styles.hard,
                            ]}>
                            {item.level.toUpperCase()}
                          </Text>
                          <Text allowFontScaling={false}  style={styles.pts}>{item.Points} Runs</Text>
                        </View>
                      </TouchableOpacity>
                    </View>

                    {expandedQuestion === item._id && (
                      <View style={styles.questionDetails}>
                        <Text allowFontScaling={false}  style={styles.detailTitle}>Options:</Text>
                        {item.answerOptions.map((option, index) => (
                          <View
                            key={index}
                            style={[
                              styles.optionDetail,
                              option.isCorrect && styles.correctOption,
                            ]}>
                            <Text allowFontScaling={false}  style={styles.optionText}>
                              {String.fromCharCode(65 + index)}. {option.answer}
                            </Text>
                            {option.isCorrect && (
                              <Icon
                                name="check-circle"
                                size={16}
                                color="#4CAF50"
                              />
                            )}
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                )}
                contentContainerStyle={styles.listContent}
              />
            )}

            <TouchableOpacity
              style={[
                styles.submitButton,
                selectedQuestions.length === 0 && styles.disabledButton,
              ]}
              onPress={handleSubmitSelectedQuestions}
              disabled={selectedQuestions.length === 0}>
              <Text allowFontScaling={false}  style={styles.submitButtonText}>
                Add Selected Questions
              </Text>
            </TouchableOpacity>
          </View>
        </Modal>

        {/* Ai modal */}

        {/* AI Generate Modal */}
        <Modal
          animationType="slide"
          transparent={false}
          visible={aiModalVisible}
          onRequestClose={() => !isGenerating && setAiModalVisible(false)}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text allowFontScaling={false}  style={styles.modalTitle}>AI Question Generator</Text>
              <TouchableOpacity
                onPress={() => !isGenerating && setAiModalVisible(false)}
                disabled={isGenerating}>
                <Icon name="close" size={24} color="#F26F21" />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalContent}>
              {/* Category Picker */}
              <View style={styles.inputContainer}>
                <Text allowFontScaling={false}  style={styles.label}>Category</Text>
                <CustomPicker
                  selectedValue={category}
                  onValueChange={setCategory}
                  items={categoryOptions}
                  placeholder="Select a category"
                />
              </View>

              {/* Difficulty Picker */}
              <View style={styles.inputContainer}>
                <Text allowFontScaling={false}  style={styles.label}>Difficulty Level</Text>
                <View style={styles.radioContainer}>
                  <TouchableOpacity
                    style={[
                      styles.radioButton,
                      difficulty === 'Easy' && styles.radioButtonSelected,
                      isSubmitting && styles.radioButtonDisabled,
                    ]}
                    onPress={() => !isSubmitting && setDifficulty('Easy')}
                    disabled={isSubmitting}>
                    <View style={styles.radioCircle}>
                      {difficulty === 'Easy' && (
                        <View style={styles.radioInner} />
                      )}
                    </View>
                    <Text allowFontScaling={false} 
                      style={[
                        styles.radioText,
                        difficulty === 'Easy' && styles.radioTextSelected,
                        isSubmitting && styles.radioTextDisabled,
                      ]}>
                      Easy
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.radioButton,
                      difficulty === 'Medium' && styles.radioButtonSelected,
                      isSubmitting && styles.radioButtonDisabled,
                    ]}
                    onPress={() => !isSubmitting && setDifficulty('Medium')}
                    disabled={isSubmitting}>
                    <View style={styles.radioCircle}>
                      {difficulty === 'Medium' && (
                        <View style={styles.radioInner} />
                      )}
                    </View>
                    <Text allowFontScaling={false} 
                      style={[
                        styles.radioText,
                        difficulty === 'Medium' && styles.radioTextSelected,
                        isSubmitting && styles.radioTextDisabled,
                      ]}>
                      Medium
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.radioButton,
                      difficulty === 'Hard' && styles.radioButtonSelected,
                      isSubmitting && styles.radioButtonDisabled,
                    ]}
                    onPress={() => !isSubmitting && setDifficulty('Hard')}
                    disabled={isSubmitting}>
                    <View style={styles.radioCircle}>
                      {difficulty === 'Hard' && (
                        <View style={styles.radioInner} />
                      )}
                    </View>
                    <Text allowFontScaling={false} 
                      style={[
                        styles.radioText,
                        difficulty === 'Hard' && styles.radioTextSelected,
                        isSubmitting && styles.radioTextDisabled,
                      ]}>
                      Hard
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.submitButton,
                  isGenerating && styles.disabledButton,
                ]}
                onPress={generateQuestionWithAI}
                disabled={isGenerating}>
                <Text allowFontScaling={false}  style={styles.submitButtonText}>
                  {isGenerating ? 'Generating...' : 'Generate Question'}
                </Text>
              </TouchableOpacity>

              {generatedQuestion && (
                <View style={styles.generatedQuestionContainer}>
                  <Text allowFontScaling={false}  style={styles.generatedTitle}>Generated Question:</Text>
                  <Text allowFontScaling={false}  style={styles.generatedQuestionText}>
                    {generatedQuestion.question}
                  </Text>

                  <Text allowFontScaling={false}  style={styles.generatedOptionsTitle}>Options:</Text>
                  {generatedQuestion.answerOptions.map((option, index) => (
                    <View
                      key={index}
                      style={[
                        styles.generatedOption,
                        option.isCorrect && styles.correctGeneratedOption,
                      ]}>
                      <Text allowFontScaling={false}  style={styles.generatedOptionText}>
                        {String.fromCharCode(65 + index)}. {option.answer}
                        {option.isCorrect && ' (Correct)'}
                      </Text>
                    </View>
                  ))}

                  <TouchableOpacity
                    style={styles.useQuestionButton}
                    onPress={useGeneratedQuestion}>
                    <Text allowFontScaling={false}  style={styles.useQuestionButtonText}>
                      Use This Question
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>
        </Modal>

        {/* Custom Alert Modal */}
        <Modal
          animationType="fade"
          transparent={true}
          visible={modalAlertVisible}
          onRequestClose={() => setModalAlertVisible(false)}>
          <View style={styles.modalOverlay}>
            <View
              style={[
                styles.customAlertModal,
                modalType === 'success'
                  ? styles.successModal
                  : styles.errorModal,
              ]}>
              <Text allowFontScaling={false}  style={styles.customAlertTitle}>{modalTitle}</Text>
              <Text allowFontScaling={false}  style={styles.customAlertMessage}>{modalMessage}</Text>
              <TouchableOpacity
                style={styles.customAlertButton}
                onPress={() => setModalAlertVisible(false)}>
                <Text allowFontScaling={false}  style={styles.customAlertButtonText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
      <BottomNavigator />
    </View>
  );
};

const progress = {
  badgeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  selectionBadge: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#4A399F',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  easyBadge: {
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  mediumBadge: {
    borderLeftWidth: 4,
    borderLeftColor: '#FF9800',
  },
  hardBadge: {
    borderLeftWidth: 4,
    borderLeftColor: '#F44336',
  },
  badgeLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
  },
  badgeProgress: {
    flexDirection: 'row',
    gap: 4,
  },
  checkmark: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkActive: {
    backgroundColor: '#4CAF50',
  },
};

const additionalStyles = {
  radioContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  radioButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C2E6E',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginHorizontal: 4,
    borderWidth: 2,
    borderColor: 'rgba(255, 215, 0, 0.3)',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  radioButtonSelected: {
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
    borderColor: '#FFD700',
    shadowColor: '#FFD700',
    shadowOpacity: 0.3,
  },
  radioButtonDisabled: {
    backgroundColor: '#2C2C2C',
    borderColor: 'rgba(255, 215, 0, 0.1)',
  },
  radioCircle: {
    width: 15,
    height: 15,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#B0B0B0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFD700',
  },
  radioText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
    textAlign: 'center',
  },
  radioTextSelected: {
    color: '#FFD700',
    fontWeight: '600',
  },
  radioTextDisabled: {
    color: '#666',
  },
};

const alertModal = {
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  customAlertModal: {
    width: '80%',
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  successModal: {
    backgroundColor: '#1C2E6E',
  },
  errorModal: {
    backgroundColor: '#F44336',
  },
  customAlertTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 10,
  },
  customAlertMessage: {
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
    marginBottom: 20,
  },
  customAlertButton: {
    backgroundColor: 'white',
    paddingHorizontal: 30,
    paddingVertical: 10,
    borderRadius: 5,
  },
  customAlertButtonText: {
    color: '#333',
    fontWeight: 'bold',
  },
};

const fields = {
  addOptionButton: {
    backgroundColor: '#4A399F',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: 5,
    width: 150,
  },
  addOptionButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  validationText: {
    color: 'red',
    fontSize: 12,
    marginTop: 5,
    textAlign: 'center',
  },
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1C2E6E',
    padding: width * 0.05,
    //
  },
  header: {
    color: 'white',
    fontSize: width * 0.06,
    fontWeight: 'bold',
    marginBottom: height * 0.05,
    textAlign: 'center',
    marginTop: 18,
  },
  optionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  optionCard: {
    width: width * 0.28,
    height: width * 0.28,
    backgroundColor: '#002147',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: height * 0.02,
    padding: width * 0.02,
  },

  modalContainer: {
    flex: 1,
    backgroundColor: '#1C2E6E',
    padding: width * 0.05,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: height * 0.03,
    borderBottomWidth: 1,
    borderBottomColor: '#FFFFFF30',
    paddingBottom: height * 0.02,
  },
  modalTitle: {
    color: 'white',
    fontSize: width * 0.06,
    fontWeight: 'bold',
  },
  modalContent: {
    paddingBottom: height * 0.05,
  },
  inputContainer: {
    marginBottom: height * 0.02,
  },
  label: {
    color: 'white',
    fontSize: width * 0.04,
    marginBottom: height * 0.01,
  },
  questionInput: {
    backgroundColor: '#FFFFFF20',
    color: 'white',
    borderRadius: 10,
    padding: width * 0.03,
    minHeight: height * 0.15,
    textAlignVertical: 'top',
  },
  optionInput: {
    backgroundColor: '#FFFFFF20',
    color: 'white',
    borderRadius: 10,
    padding: width * 0.03,
    height: height * 0.06,
  },
  charCount: {
    color: '#888',
    fontSize: width * 0.03,
    textAlign: 'right',
    marginTop: height * 0.005,
  },
  pickerContainer: {
    backgroundColor: '#FFFFFF20',
    borderRadius: 10,
    overflow: 'hidden',
    height: height * 0.06,
  },
  picker: {
    color: 'white',
    height: height * 0.07,
  },
  submitButton: {
    backgroundColor: '#F26F21',
    padding: width * 0.04,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: height * 0.02,
  },
  disabledButton: {
    backgroundColor: '#A0A0A0',
    opacity: 0.7,
  },
  submitButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: width * 0.04,
  },
  selectionInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    paddingHorizontal: 10,
  },
  selectionText: {
    color: 'white',
    fontSize: 16,
  },
  maxSelectedText: {
    color: '#F26F21',
    fontSize: 14,
    fontStyle: 'italic',
  },
  questionItem: {
    backgroundColor: '#4A399F',
    borderRadius: 10,
    marginBottom: 10,
    padding: 15,
  },
  questionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  questionTextContainer: {
    flex: 1,
    marginLeft: 10,
  },
  questionText: {
    color: 'white',
    fontSize: 16,
  },
  difficultyBadge: {
    marginTop: 5,
    // alignSelf: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  difficultyText: {
    fontSize: 12,
    fontWeight: 'bold',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  pts: {
    borderRadius: 10,
    color: 'white',
    fontWeight: 'bold',
  },
  easy: {
    backgroundColor: '#4CAF50',
    color: 'white',
  },
  medium: {
    backgroundColor: '#FFC107',
    color: 'black',
  },
  hard: {
    backgroundColor: '#F44336',
    color: 'white',
  },
  questionDetails: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#FFFFFF30',
  },
  detailTitle: {
    color: 'white',
    fontWeight: 'bold',
    marginBottom: 5,
  },
  optionDetail: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 10,
    backgroundColor: '#FFFFFF10',
    borderRadius: 5,
    marginBottom: 5,
  },
  correctOption: {
    backgroundColor: '#4CAF5020',
    borderLeftWidth: 3,
    borderLeftColor: '#4CAF50',
  },
  optionText: {
    color: 'white',
    fontSize: 12,
  },
  listContent: {
    paddingBottom: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: 'white',
    marginTop: 10,
  },
  selectionInfoContainer: {
    marginBottom: 15,
    gap: 20,
  },
  filterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  filterLabel: {
    color: 'white',
    fontSize: 14,
    marginRight: 10,
    width: 80,
  },

  filterPicker: {
    color: 'white',
    fontSize: 14,
    // fontWeight:'bold'
  },
  generatedQuestionContainer: {
    marginTop: 20,
    backgroundColor: '#4A399F',
    borderRadius: 10,
    padding: 15,
  },
  generatedTitle: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 10,
  },
  generatedQuestionText: {
    color: 'white',
    fontSize: 15,
    marginBottom: 15,
  },
  generatedOptionsTitle: {
    color: 'white',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  generatedOption: {
    backgroundColor: '#FFFFFF10',
    padding: 10,
    borderRadius: 5,
    marginBottom: 8,
  },
  correctGeneratedOption: {
    backgroundColor: '#4CAF5020',
    borderLeftWidth: 3,
    borderLeftColor: '#4CAF50',
  },
  generatedOptionText: {
    color: 'white',
  },
  useQuestionButton: {
    backgroundColor: '#F26F21',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 15,
  },
  useQuestionButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  progressContainer: {
    marginBottom: 15,
  },
  progressText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  progressBars: {
    marginBottom: 15,
  },
  progressBarContainer: {
    marginBottom: 8,
  },
  progressLabel: {
    color: 'white',
    fontSize: 14,
    marginBottom: 4,
  },
  progressBarBackground: {
    height: 10,
    backgroundColor: '#FFFFFF20',
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 5,
  },
  currentFilterContainer: {
    backgroundColor: '#4A399F',
    padding: 10,
    borderRadius: 8,
    marginBottom: 15,
    alignItems: 'center',
  },
  currentFilterText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  filterPickerContainer: {
    flex: 1,
    backgroundColor: '#4A399F',
    borderRadius: 10,
    overflow: 'hidden',
    height: 40,
    justifyContent: 'center',
    borderWidth: 1,
    // borderColor: '#F26F21',
  },
  pickerContainerEmpty: {
    // borderColor: '#FFA500', // Orange border when nothing selected
    // backgroundColor: '#FFFFFF10',
  },

  placeholderItem: {
    color: '#AAAAAA', // Gray color for placeholder
    fontSize: 16,
  },
  pickerItem: {
    color: 'white',
    fontSize: 16,
    backgroundColor: '#4A399F',
  },
  dropdownIcon: {
    position: 'absolute',
    right: 10,
  },
  selectedValue: {
    color: 'white',
    paddingLeft: 10,
  },
  // For Android modal styling
  pickerModal: {
    backgroundColor: '#1C2E6E',
  },
  pickerModalItem: {
    color: 'white',
    fontSize: 18,
    height: 50,
  },
  pickerModalHeader: {
    backgroundColor: '#4A399F',
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerModalHeaderText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  backButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 40 : 20,
    left: 19,
    zIndex: 100,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 20,
    padding: 8,
  },
  ...additionalStyles,
  ...fields,
  ...alertModal,
  ...progress,
});

export default CreateQuestionScreen;
