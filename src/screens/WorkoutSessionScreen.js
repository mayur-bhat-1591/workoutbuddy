// WorkoutSessionScreen.js - Workout Session with Audio Coaching
// Real-time voice coaching with ElevenLabs and audio playback tracking

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  SafeAreaView,
  Animated,
  Dimensions,
  Modal
} from 'react-native';

import ElevenLabsService from '../services/ElevenLabsService';
import GroqService from '../services/GroqService';
import AudioTracker from '../services/AudioTracker';
import { CONFIG } from '../constants/config';

const { width: screenWidth } = Dimensions.get('window');

const WorkoutSessionScreen = ({ navigation, route }) => {
  const { workoutPlan, equipmentData } = route.params;

  // State management
  const [currentSegment, setCurrentSegment] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [sessionActive, setSessionActive] = useState(false);
  const [audioSequence, setAudioSequence] = useState(null);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [sessionResult, setSessionResult] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(45 * 60); // 45 minutes in seconds

  // Animation refs
  const pulseAnimation = useRef(new Animated.Value(1)).current;
  const progressAnimation = useRef(new Animated.Value(0)).current;

  // Timers
  const sessionTimer = useRef(null);

  useEffect(() => {
    initializeWorkoutSession();
    
    return () => {
      cleanup();
    };
  }, []);

  // Initialize workout session
  const initializeWorkoutSession = async () => {
    try {
      setIsLoading(true);
      
      // Start audio tracking session
      const workoutId = AudioTracker.startSession(workoutPlan.analysis_id);
      console.log(`🏁 Started workout session: ${workoutId}`);
      
      // Set up progress tracking callback
      AudioTracker.onProgressUpdate = handleProgressUpdate;
      AudioTracker.onWorkoutComplete = handleWorkoutComplete;
      AudioTracker.onDailyGoalAchieved = handleDailyGoalAchieved;
      
      // Generate complete workout audio sequence
      console.log('🎵 Generating workout audio sequence...');
      const audioSequence = await ElevenLabsService.generateWorkoutSequence(workoutPlan);
      
      setAudioSequence(audioSequence);
      setSessionActive(true);
      setIsLoading(false);
      
      // Generate welcome message
      const equipmentList = equipmentData.equipment.map(item => item.name);
      const welcomeAudio = await ElevenLabsService.generateWelcomeAudio(equipmentList, 'friend');
      
      Alert.alert(
        'Workout Ready!',
        `Your personalized ${workoutPlan.totalDuration}-minute workout is ready with voice coaching. Press play when you\'re ready to start!`,
        [{ text: 'Let\'s Go!', onPress: startWorkout }]
      );

    } catch (error) {
      console.error('Error initializing workout session:', error);
      setIsLoading(false);
      Alert.alert('Error', 'Failed to initialize workout. Please try again.');
    }
  };

  // Start the workout session
  const startWorkout = () => {
    if (!audioSequence) {
      Alert.alert('Error', 'Audio not ready. Please wait...');
      return;
    }

    setIsPlaying(true);
    AudioTracker.onAudioPlay();
    
    // Start session timer
    startSessionTimer();
    
    // Start pulse animation
    startPulseAnimation();
    
    console.log('▶️ Workout started');
  };

  // Pause/Resume workout
  const togglePlayPause = () => {
    if (isPlaying) {
      setIsPlaying(false);
      AudioTracker.onAudioPause();
      clearInterval(sessionTimer.current);
      console.log('⏸️ Workout paused');
    } else {
      setIsPlaying(true);
      AudioTracker.onAudioResume();
      startSessionTimer();
      console.log('▶️ Workout resumed');
    }
  };

  // Stop workout session
  const stopWorkout = () => {
    Alert.alert(
      'Stop Workout',
      'Are you sure you want to stop? Your progress will be saved.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Stop', onPress: confirmStopWorkout, style: 'destructive' }
      ]
    );
  };

  const confirmStopWorkout = () => {
    setIsPlaying(false);
    AudioTracker.onAudioStop();
    clearInterval(sessionTimer.current);
    
    const result = AudioTracker.stopTracking();
    handleWorkoutComplete(result);
  };

  // Start session countdown timer
  const startSessionTimer = () => {
    sessionTimer.current = setInterval(() => {
      setTimeRemaining(prev => {
        const newTime = Math.max(0, prev - 1);
        
        // Auto-complete at end
        if (newTime === 0 && isPlaying) {
          AudioTracker.onAudioEnd();
        }
        
        return newTime;
      });
    }, 1000);
  };

  // Handle progress updates from AudioTracker
  const handleProgressUpdate = (progressData) => {
    setProgress(progressData.completionPercentage);
    
    // Animate progress bar
    Animated.timing(progressAnimation, {
      toValue: progressData.completionPercentage / 100,
      duration: 300,
      useNativeDriver: false,
    }).start();

    // Update current segment based on progress
    const segmentIndex = Math.floor((progressData.completionPercentage / 100) * workoutPlan.segments.length);
    if (segmentIndex !== currentSegment && segmentIndex < workoutPlan.segments.length) {
      setCurrentSegment(segmentIndex);
      
      // Generate real-time coaching message
      generateRealtimeCoaching(workoutPlan.segments[segmentIndex], progressData);
    }
  };

  // Generate real-time coaching messages
  const generateRealtimeCoaching = async (segment, progressData) => {
    try {
      const context = {
        exercise: segment.exercise,
        timeElapsed: Math.round(progressData.playedMinutes),
        userEnergy: segment.intensity,
        progress: progressData.completionPercentage
      };

      const coachingMessage = await GroqService.generateCoachingMessage(context);
      console.log(`💪 Coaching: ${coachingMessage}`);
      
      // In a real app, this would trigger TTS for the coaching message
      
    } catch (error) {
      console.error('Error generating coaching message:', error);
    }
  };

  // Handle workout completion
  const handleWorkoutComplete = (result) => {
    clearInterval(sessionTimer.current);
    setIsPlaying(false);
    setSessionResult(result);
    setShowCompletionModal(true);
    
    console.log('🏆 Workout completed:', result);
    
    // Generate completion feedback
    generateCompletionFeedback(result);
  };

  // Handle daily goal achievement
  const handleDailyGoalAchieved = (dailyProgress, stats) => {
    console.log('🎉 Daily goal achieved!', dailyProgress, stats);
    
    // Show celebration animation or notification
    Alert.alert(
      '🎉 Daily Goal Achieved!',
      `Congratulations! You've completed your workout and hit your daily goal. Current streak: ${stats.currentStreak} days!`,
      [{ text: 'Awesome!', style: 'default' }]
    );
  };

  // Generate completion feedback
  const generateCompletionFeedback = async (result) => {
    try {
      const feedback = await GroqService.generateCompletionFeedback({
        audioMinutes: result.audioPlaybackMinutes,
        completionPercentage: result.completionPercentage,
        weeklyStats: await AudioTracker.calculateWeeklyStats(await AudioTracker.getProgressHistory())
      });
      
      console.log(`📝 Completion feedback: ${feedback}`);
      
    } catch (error) {
      console.error('Error generating completion feedback:', error);
    }
  };

  // Start pulse animation
  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 1.1,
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
  };

  // Cleanup function
  const cleanup = () => {
    if (sessionTimer.current) {
      clearInterval(sessionTimer.current);
    }
    AudioTracker.stopTracking();
  };

  // Format time display
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Navigate back to progress tracker
  const navigateToProgress = () => {
    setShowCompletionModal(false);
    navigation.navigate('PersonalTracker', { sessionResult });
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={CONFIG.THEME.PRIMARY_GREEN} />
          <Text style={styles.loadingText}>Preparing your workout...</Text>
          <Text style={styles.loadingSubtext}>Generating AI voice coaching</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Workout Session</Text>
          <Text style={styles.subtitle}>
            {workoutPlan.segments[currentSegment]?.exercise || 'Ready to start'}
          </Text>
          <Text style={styles.timeRemaining}>{formatTime(timeRemaining)}</Text>
        </View>

        {/* Progress Circle */}
        <View style={styles.progressContainer}>
          <Animated.View 
            style={[
              styles.progressCircle,
              { transform: [{ scale: isPlaying ? pulseAnimation : 1 }] }
            ]}
          >
            <View style={styles.progressInner}>
              <Text style={styles.progressText}>{Math.round(progress)}%</Text>
              <Text style={styles.progressSubtext}>Complete</Text>
            </View>
          </Animated.View>
          
          <Animated.View 
            style={[
              styles.progressBar,
              {
                width: progressAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%']
                })
              }
            ]} 
          />
        </View>

        {/* Workout Info */}
        <View style={styles.infoContainer}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Audio Played</Text>
            <Text style={styles.infoValue}>{Math.round(progress * 0.45)} min</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Daily Goal</Text>
            <Text style={styles.infoValue}>36+ min</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Segment</Text>
            <Text style={styles.infoValue}>{currentSegment + 1}/{workoutPlan.segments.length}</Text>
          </View>
        </View>

        {/* Controls */}
        <View style={styles.controlsContainer}>
          <TouchableOpacity 
            style={styles.playPauseButton}
            onPress={sessionActive ? togglePlayPause : startWorkout}
          >
            <Text style={styles.playPauseText}>
              {!sessionActive ? '▶️ Start Workout' : isPlaying ? '⏸️ Pause' : '▶️ Resume'}
            </Text>
          </TouchableOpacity>

          {sessionActive && (
            <TouchableOpacity 
              style={styles.stopButton}
              onPress={stopWorkout}
            >
              <Text style={styles.stopText}>⏹️ Stop</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Current Exercise Info */}
        {workoutPlan.segments[currentSegment] && (
          <View style={styles.exerciseInfo}>
            <Text style={styles.exerciseTitle}>
              Current: {workoutPlan.segments[currentSegment].exercise}
            </Text>
            <Text style={styles.exerciseInstructions}>
              {workoutPlan.segments[currentSegment].instructions}
            </Text>
            <View style={styles.intensityBadge}>
              <Text style={styles.intensityText}>
                {workoutPlan.segments[currentSegment].intensity} intensity
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Completion Modal */}
      <Modal
        visible={showCompletionModal}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {sessionResult?.completed ? '🎉 Workout Complete!' : '💪 Great Effort!'}
            </Text>
            
            <Text style={styles.modalMessage}>
              You played {sessionResult?.audioPlaybackMinutes} minutes of audio
            </Text>
            
            <Text style={styles.modalCompletion}>
              {sessionResult?.completionPercentage}% Complete
            </Text>
            
            {sessionResult?.completed && (
              <Text style={styles.modalGoal}>
                ✅ Daily goal achieved!
              </Text>
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalButton}
                onPress={navigateToProgress}
              >
                <Text style={styles.modalButtonText}>View Progress</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={() => setShowCompletionModal(false)}
              >
                <Text style={styles.modalButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: CONFIG.THEME.DARK_BACKGROUND,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 18,
    fontWeight: '600',
    marginTop: 20,
  },
  loadingSubtext: {
    color: CONFIG.THEME.TEXT_GRAY,
    fontSize: 14,
    marginTop: 10,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: CONFIG.THEME.TEXT_WHITE,
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 18,
    color: CONFIG.THEME.TEXT_GRAY,
    marginBottom: 10,
  },
  timeRemaining: {
    fontSize: 24,
    fontWeight: 'bold',
    color: CONFIG.THEME.PRIMARY_GREEN,
  },
  progressContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  progressCircle: {
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 8,
    borderColor: CONFIG.THEME.PRIMARY_GREEN,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  progressInner: {
    alignItems: 'center',
  },
  progressText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: CONFIG.THEME.TEXT_WHITE,
  },
  progressSubtext: {
    fontSize: 14,
    color: CONFIG.THEME.TEXT_GRAY,
  },
  progressBar: {
    height: 6,
    backgroundColor: CONFIG.THEME.PRIMARY_GREEN,
    borderRadius: 3,
    alignSelf: 'flex-start',
  },
  infoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 30,
  },
  infoItem: {
    alignItems: 'center',
  },
  infoLabel: {
    color: CONFIG.THEME.TEXT_GRAY,
    fontSize: 12,
    marginBottom: 5,
  },
  infoValue: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 18,
    fontWeight: '600',
  },
  controlsContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  playPauseButton: {
    backgroundColor: CONFIG.THEME.PRIMARY_GREEN,
    paddingHorizontal: 40,
    paddingVertical: 20,
    borderRadius: 30,
    marginBottom: 15,
  },
  playPauseText: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 18,
    fontWeight: 'bold',
  },
  stopButton: {
    backgroundColor: '#ff4444',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
  },
  stopText: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 16,
    fontWeight: '600',
  },
  exerciseInfo: {
    backgroundColor: '#2a2a2a',
    padding: 20,
    borderRadius: 15,
  },
  exerciseTitle: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 10,
  },
  exerciseInstructions: {
    color: CONFIG.THEME.TEXT_GRAY,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  intensityBadge: {
    backgroundColor: CONFIG.THEME.PRIMARY_GREEN,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    alignSelf: 'flex-start',
  },
  intensityText: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 12,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: CONFIG.THEME.DARK_BACKGROUND,
    padding: 30,
    borderRadius: 20,
    width: screenWidth - 40,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: CONFIG.THEME.TEXT_WHITE,
    marginBottom: 15,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: 16,
    color: CONFIG.THEME.TEXT_GRAY,
    marginBottom: 10,
    textAlign: 'center',
  },
  modalCompletion: {
    fontSize: 20,
    fontWeight: 'bold',
    color: CONFIG.THEME.PRIMARY_GREEN,
    marginBottom: 10,
  },
  modalGoal: {
    fontSize: 16,
    color: CONFIG.THEME.PRIMARY_GREEN,
    fontWeight: '600',
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  modalButton: {
    backgroundColor: CONFIG.THEME.PRIMARY_GREEN,
    paddingHorizontal: 25,
    paddingVertical: 15,
    borderRadius: 12,
    flex: 1,
    marginHorizontal: 5,
  },
  modalButtonSecondary: {
    backgroundColor: '#666666',
  },
  modalButtonText: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default WorkoutSessionScreen;