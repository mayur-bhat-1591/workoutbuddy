// EquipmentDetectionScreen.js - Equipment Detection & Analysis
// ChatGPT-style video analysis for home gym equipment identification

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  SafeAreaView,
  Animated,
  Dimensions
} from 'react-native';

import OpenAIService from '../services/OpenAIService';
import GroqService from '../services/GroqService';
import { CONFIG } from '../constants/config';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const EquipmentDetectionScreen = ({ navigation, route }) => {
  // State management
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [equipmentData, setEquipmentData] = useState(null);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordedVideo, setRecordedVideo] = useState(null);

  // Animation refs
  const scanAnimation = useRef(new Animated.Value(0)).current;
  const pulseAnimation = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Start scan animation
    const startScanAnimation = () => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(scanAnimation, {
            toValue: 1,
            duration: 2000,
            useNativeDriver: false,
          }),
          Animated.timing(scanAnimation, {
            toValue: 0,
            duration: 2000,
            useNativeDriver: false,
          }),
        ])
      ).start();
    };

    if (isAnalyzing) {
      startScanAnimation();
    } else {
      scanAnimation.setValue(0);
    }
  }, [isAnalyzing]);

  // Start equipment video recording
  const startVideoRecording = async () => {
    try {
      setIsRecording(true);
      setCurrentStep('Recording equipment video...');
      
      // Simulate video recording for demo
      // In real implementation, this would use react-native-camera
      setTimeout(() => {
        setIsRecording(false);
        setRecordedVideo({
          uri: 'demo_equipment_video.mp4',
          duration: 10,
          size: 5242880 // 5MB
        });
        setCurrentStep('Video recorded successfully!');
      }, 3000);

    } catch (error) {
      console.error('Error recording video:', error);
      setIsRecording(false);
      Alert.alert('Recording Error', 'Failed to record equipment video. Please try again.');
    }
  };

  // Analyze recorded equipment video
  const analyzeEquipment = async () => {
    if (!recordedVideo) {
      Alert.alert('No Video', 'Please record your equipment first.');
      return;
    }

    setIsAnalyzing(true);
    setAnalysisProgress(0);
    setCurrentStep('Preparing video analysis...');

    try {
      // Step 1: Extract video frames
      setCurrentStep('Extracting video frames...');
      setAnalysisProgress(20);
      
      const videoFrames = await OpenAIService.extractVideoFrames(recordedVideo.uri, 5);
      
      // Step 2: Analyze with OpenAI GPT-4V
      setCurrentStep('Analyzing equipment with AI...');
      setAnalysisProgress(50);
      
      const analysisResult = await OpenAIService.analyzeEquipmentVideo(videoFrames);
      
      // Step 3: Generate workout recommendations
      setCurrentStep('Generating workout recommendations...');
      setAnalysisProgress(80);
      
      const workoutRecommendations = OpenAIService.generateWorkoutRecommendations(analysisResult);
      
      // Step 4: Complete analysis
      setCurrentStep('Analysis complete!');
      setAnalysisProgress(100);
      
      const finalResult = {
        ...analysisResult,
        workoutRecommendations,
        videoInfo: recordedVideo
      };
      
      setEquipmentData(finalResult);
      
      // Show success message
      setTimeout(() => {
        Alert.alert(
          'Equipment Analysis Complete!',
          `Found ${finalResult.total_equipment_count} pieces of equipment. Ready to create your personalized workout!`,
          [
            { text: 'View Details', onPress: () => showEquipmentDetails(finalResult) },
            { text: 'Create Workout', onPress: () => navigateToWorkoutGeneration(finalResult) }
          ]
        );
      }, 500);

    } catch (error) {
      console.error('Equipment analysis error:', error);
      Alert.alert('Analysis Error', 'Failed to analyze equipment. Please try again.');
    } finally {
      setIsAnalyzing(false);
      setAnalysisProgress(0);
      setCurrentStep('');
    }
  };

  // Show detailed equipment analysis
  const showEquipmentDetails = (data) => {
    const equipmentList = data.equipment.map(item => 
      `• ${item.name} (${item.type}) - ${item.condition}`
    ).join('\n');
    
    const recommendations = data.recommended_workout_types.join(', ');
    
    Alert.alert(
      'Equipment Analysis Details',
      `Equipment Found:\n${equipmentList}\n\nRecommended Workouts:\n${recommendations}\n\nSpace Assessment:\n${data.space_assessment}`,
      [
        { text: 'OK', style: 'default' },
        { text: 'Create Workout', onPress: () => navigateToWorkoutGeneration(data) }
      ]
    );
  };

  // Navigate to workout generation
  const navigateToWorkoutGeneration = async (data) => {
    try {
      setCurrentStep('Generating personalized workout...');
      setIsAnalyzing(true);
      
      // Generate workout plan with Groq
      const workoutPlan = await GroqService.generateWorkoutPlan(data, {
        fitnessLevel: 'beginner',
        preferredIntensity: 'medium',
        availableTime: 45
      });
      
      setIsAnalyzing(false);
      
      // Navigate to workout session screen
      navigation.navigate('WorkoutSession', {
        workoutPlan,
        equipmentData: data
      });
      
    } catch (error) {
      console.error('Workout generation error:', error);
      setIsAnalyzing(false);
      Alert.alert('Error', 'Failed to generate workout plan. Please try again.');
    }
  };

  // Simulate using demo equipment
  const useDemoEquipment = async () => {
    setCurrentStep('Loading demo equipment...');
    setIsAnalyzing(true);
    
    // Simulate analysis delay
    setTimeout(() => {
      const demoData = {
        analysis_id: `demo_${Date.now()}`,
        created_at: new Date().toISOString(),
        equipment: [
          {
            id: 'equipment_1',
            name: 'dumbbells',
            type: 'strength',
            condition: 'good',
            quantity: 2,
            weight_range: '5-25 lbs'
          },
          {
            id: 'equipment_2',
            name: 'yoga mat',
            type: 'flexibility',
            condition: 'good',
            quantity: 1
          },
          {
            id: 'equipment_3',
            name: 'resistance bands',
            type: 'strength',
            condition: 'good',
            quantity: 3
          }
        ],
        space_assessment: 'Well-organized home gym space with adequate room for movement',
        recommended_workout_types: ['strength training', 'flexibility', 'functional fitness'],
        safety_considerations: ['Ensure proper form', 'Start with lighter weights'],
        equipment_categories: {
          strength: 2,
          flexibility: 1,
          cardio: 0,
          counts: { strength: 2, flexibility: 1, cardio: 0, total: 3 }
        },
        total_equipment_count: 3
      };
      
      setEquipmentData(demoData);
      setIsAnalyzing(false);
      setCurrentStep('');
      
      Alert.alert(
        'Demo Equipment Loaded!',
        'Found 3 pieces of equipment: dumbbells, yoga mat, and resistance bands. Ready to create your workout!',
        [
          { text: 'View Details', onPress: () => showEquipmentDetails(demoData) },
          { text: 'Create Workout', onPress: () => navigateToWorkoutGeneration(demoData) }
        ]
      );
    }, 2000);
  };

  // Pulse animation for recording
  useEffect(() => {
    if (isRecording) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnimation, {
            toValue: 1.2,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnimation, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [isRecording]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Equipment Detection</Text>
          <Text style={styles.subtitle}>
            Let AI analyze your home gym equipment to create the perfect workout
          </Text>
        </View>

        {/* Video Recording Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📹 Record Your Equipment</Text>
          
          {!recordedVideo ? (
            <TouchableOpacity 
              style={[styles.recordButton, isRecording && styles.recordingButton]}
              onPress={startVideoRecording}
              disabled={isRecording || isAnalyzing}
            >
              <Animated.View style={{ transform: [{ scale: isRecording ? pulseAnimation : 1 }] }}>
                <Text style={styles.recordButtonText}>
                  {isRecording ? '🔴 Recording...' : '🎥 Start Recording'}
                </Text>
              </Animated.View>
            </TouchableOpacity>
          ) : (
            <View style={styles.videoInfo}>
              <Text style={styles.videoInfoText}>✅ Video Recorded</Text>
              <Text style={styles.videoDetails}>
                Duration: {recordedVideo.duration}s | Size: {Math.round(recordedVideo.size / 1024 / 1024)}MB
              </Text>
            </View>
          )}

          <Text style={styles.helpText}>
            Pan around your workout space to show all available equipment
          </Text>
        </View>

        {/* Analysis Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🤖 AI Analysis</Text>
          
          <TouchableOpacity 
            style={[styles.analyzeButton, (!recordedVideo && !isAnalyzing) && styles.disabledButton]}
            onPress={analyzeEquipment}
            disabled={!recordedVideo || isAnalyzing}
          >
            {isAnalyzing ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text style={styles.analyzeButtonText}>Analyze Equipment</Text>
            )}
          </TouchableOpacity>

          {/* Progress Indicator */}
          {isAnalyzing && (
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <Animated.View 
                  style={[
                    styles.progressFill, 
                    { 
                      width: `${analysisProgress}%`,
                      backgroundColor: scanAnimation.interpolate({
                        inputRange: [0, 1],
                        outputRange: [CONFIG.THEME.PRIMARY_GREEN, CONFIG.THEME.ACCENT_GREEN]
                      })
                    }
                  ]} 
                />
              </View>
              <Text style={styles.progressText}>{currentStep}</Text>
              <Text style={styles.progressPercentage}>{analysisProgress}%</Text>
            </View>
          )}
        </View>

        {/* Quick Start Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚡ Quick Start</Text>
          
          <TouchableOpacity 
            style={styles.demoButton}
            onPress={useDemoEquipment}
            disabled={isAnalyzing}
          >
            <Text style={styles.demoButtonText}>Use Demo Equipment</Text>
          </TouchableOpacity>
          
          <Text style={styles.helpText}>
            Skip recording and use sample equipment for testing
          </Text>
        </View>

        {/* Equipment Summary */}
        {equipmentData && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>📊 Analysis Results</Text>
            
            <View style={styles.resultsCard}>
              <Text style={styles.resultTitle}>
                Found {equipmentData.total_equipment_count} Equipment Items
              </Text>
              
              <View style={styles.equipmentGrid}>
                {equipmentData.equipment.slice(0, 4).map((item, index) => (
                  <View key={item.id} style={styles.equipmentItem}>
                    <Text style={styles.equipmentName}>{item.name}</Text>
                    <Text style={styles.equipmentType}>{item.type}</Text>
                  </View>
                ))}
              </View>
              
              <TouchableOpacity 
                style={styles.continueButton}
                onPress={() => navigateToWorkoutGeneration(equipmentData)}
              >
                <Text style={styles.continueButtonText}>Create Workout →</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: CONFIG.THEME.DARK_BACKGROUND,
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: CONFIG.THEME.TEXT_WHITE,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: CONFIG.THEME.TEXT_GRAY,
    textAlign: 'center',
    lineHeight: 22,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: CONFIG.THEME.TEXT_WHITE,
    marginBottom: 15,
  },
  recordButton: {
    backgroundColor: CONFIG.THEME.PRIMARY_GREEN,
    paddingVertical: 20,
    paddingHorizontal: 30,
    borderRadius: 15,
    alignItems: 'center',
    marginBottom: 10,
  },
  recordingButton: {
    backgroundColor: '#ff4444',
  },
  recordButtonText: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 18,
    fontWeight: '600',
  },
  videoInfo: {
    backgroundColor: '#2a2a2a',
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    marginBottom: 10,
  },
  videoInfoText: {
    color: CONFIG.THEME.PRIMARY_GREEN,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 5,
  },
  videoDetails: {
    color: CONFIG.THEME.TEXT_GRAY,
    fontSize: 14,
  },
  analyzeButton: {
    backgroundColor: CONFIG.THEME.PRIMARY_GREEN,
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 15,
  },
  disabledButton: {
    backgroundColor: '#666666',
  },
  analyzeButtonText: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 16,
    fontWeight: '600',
  },
  progressContainer: {
    alignItems: 'center',
  },
  progressBar: {
    width: '100%',
    height: 6,
    backgroundColor: '#333333',
    borderRadius: 3,
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 5,
  },
  progressPercentage: {
    color: CONFIG.THEME.PRIMARY_GREEN,
    fontSize: 16,
    fontWeight: 'bold',
  },
  demoButton: {
    backgroundColor: '#333333',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  demoButtonText: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 16,
    fontWeight: '500',
  },
  helpText: {
    color: CONFIG.THEME.TEXT_GRAY,
    fontSize: 14,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  resultsCard: {
    backgroundColor: '#2a2a2a',
    padding: 20,
    borderRadius: 15,
  },
  resultTitle: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 15,
  },
  equipmentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  equipmentItem: {
    width: '48%',
    backgroundColor: '#333333',
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    alignItems: 'center',
  },
  equipmentName: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  equipmentType: {
    color: CONFIG.THEME.PRIMARY_GREEN,
    fontSize: 12,
  },
  continueButton: {
    backgroundColor: CONFIG.THEME.PRIMARY_GREEN,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  continueButtonText: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 16,
    fontWeight: '600',
  },
});

export default EquipmentDetectionScreen;