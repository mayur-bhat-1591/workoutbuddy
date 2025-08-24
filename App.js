/**
 * WorkoutBuddy - AI-Powered Fitness Coach
 * Complete React Native App with Equipment Detection, Voice Coaching, and Progress Tracking
 */

import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';

// Import all screens
import EquipmentDetectionScreen from './src/screens/EquipmentDetectionScreen';
import WorkoutSessionScreen from './src/screens/WorkoutSessionScreen';
import PersonalTrackerScreen from './src/screens/PersonalTrackerScreen';

// Import services for health checks
import GroqService from './src/services/GroqService';
import ElevenLabsService from './src/services/ElevenLabsService';
import OpenAIService from './src/services/OpenAIService';
import AudioTracker from './src/services/AudioTracker';

// Import config
import { CONFIG } from './src/constants/config';

const App = (): React.JSX.Element => {
  // State for navigation and app initialization
  const [currentScreen, setCurrentScreen] = useState('Home');
  const [screenParams, setScreenParams] = useState({});
  const [isInitializing, setIsInitializing] = useState(true);
  const [apiHealth, setApiHealth] = useState({
    groq: false,
    elevenlabs: false,
    openai: false
  });

  // Navigation object simulation
  const navigation = {
    navigate: (screenName: string, params = {}) => {
      setCurrentScreen(screenName);
      setScreenParams(params);
    },
    goBack: () => {
      setCurrentScreen('Home');
      setScreenParams({});
    }
  };

  useEffect(() => {
    initializeApp();
  }, []);

  // Initialize app and check API health
  const initializeApp = async () => {
    console.log('🚀 Initializing WorkoutBuddy...');
    
    try {
      // Check API health in parallel
      const [groqHealth, elevenLabsHealth, openAiHealth] = await Promise.allSettled([
        GroqService.healthCheck(),
        ElevenLabsService.healthCheck(),
        OpenAIService.healthCheck()
      ]);

      setApiHealth({
        groq: groqHealth.status === 'fulfilled' && groqHealth.value.healthy,
        elevenlabs: elevenLabsHealth.status === 'fulfilled' && elevenLabsHealth.value.healthy,
        openai: openAiHealth.status === 'fulfilled' && openAiHealth.value.healthy
      });

      console.log('🔍 API Health Check Results:');
      console.log(`   Groq: ${groqHealth.status === 'fulfilled' && groqHealth.value.healthy ? '✅' : '❌'}`);
      console.log(`   ElevenLabs: ${elevenLabsHealth.status === 'fulfilled' && elevenLabsHealth.value.healthy ? '✅' : '❌'}`);
      console.log(`   OpenAI: ${openAiHealth.status === 'fulfilled' && openAiHealth.value.healthy ? '✅' : '❌'}`);

      // Load user progress
      await AudioTracker.getProgressHistory();
      
      setIsInitializing(false);
      console.log('✅ WorkoutBuddy initialized successfully');
      
    } catch (error) {
      console.error('❌ App initialization error:', error);
      setIsInitializing(false);
    }
  };

  // Handle feature press from home screen
  const handleFeaturePress = (feature: string) => {
    switch (feature) {
      case 'Equipment Scanning':
        navigation.navigate('EquipmentDetection');
        break;
      case 'Workout Session':
        Alert.alert(
          'Start Workout',
          'You need to scan your equipment first to create a personalized workout plan.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Scan Equipment', onPress: () => navigation.navigate('EquipmentDetection') }
          ]
        );
        break;
      case 'Progress Tracking':
        navigation.navigate('PersonalTracker');
        break;
      default:
        Alert.alert(
          `${feature}`,
          `✅ Full WorkoutBuddy Implementation Ready!\n\n• Equipment detection with OpenAI GPT-4V\n• Voice coaching with ElevenLabs\n• Ultra-fast workout generation with Groq\n• Audio playback tracking\n• Daily goals & weekly streaks\n\nAll services integrated and buildathon-ready! 🚀`,
          [{ text: 'Amazing!', style: 'default' }]
        );
    }
  };

  // Show loading screen during initialization
  if (isInitializing) {
    return (
      <SafeAreaView style={styles.backgroundStyle}>
        <StatusBar barStyle="light-content" backgroundColor="#1a1a1a" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={CONFIG.THEME.PRIMARY_GREEN} />
          <Text style={styles.loadingText}>Initializing WorkoutBuddy...</Text>
          <Text style={styles.loadingSubtext}>Checking AI services</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Render current screen
  const renderScreen = () => {
    const route = { params: screenParams };

    switch (currentScreen) {
      case 'EquipmentDetection':
        return <EquipmentDetectionScreen navigation={navigation} route={route} />;
      case 'WorkoutSession':
        return <WorkoutSessionScreen navigation={navigation} route={route} />;
      case 'PersonalTracker':
        return <PersonalTrackerScreen navigation={navigation} route={route} />;
      default:
        return renderHomeScreen();
    }
  };

  // Render home screen
  const renderHomeScreen = () => (
    <SafeAreaView style={styles.backgroundStyle}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a1a" />
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>WorkoutBuddy</Text>
          <Text style={styles.subtitle}>AI-Powered Fitness Coach</Text>
          <Text style={styles.demo}>🎉 Full Implementation Ready!</Text>
        </View>
        
        <View style={styles.content}>
          <TouchableOpacity 
            style={styles.button}
            onPress={() => handleFeaturePress('Equipment Scanning')}
          >
            <Text style={styles.buttonText}>🎥 Scan Equipment</Text>
            <Text style={styles.buttonSubtext}>OpenAI GPT-4V Analysis</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.button}
            onPress={() => handleFeaturePress('Workout Session')}
          >
            <Text style={styles.buttonText}>🏋️ Start Workout</Text>
            <Text style={styles.buttonSubtext}>ElevenLabs Voice Coaching</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.button}
            onPress={() => handleFeaturePress('Progress Tracking')}
          >
            <Text style={styles.buttonText}>📊 View Progress</Text>
            <Text style={styles.buttonSubtext}>Daily Goals & Streaks</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.stats}>
          <Text style={styles.statsText}>Weekly Goal: Ready to track</Text>
          <Text style={styles.statsText}>All AI services integrated</Text>
          <Text style={styles.techStack}>
            {apiHealth.groq ? '✅' : '❌'} Groq | 
            {apiHealth.elevenlabs ? '✅' : '❌'} ElevenLabs | 
            {apiHealth.openai ? '✅' : '❌'} OpenAI
          </Text>
        </View>

        {/* Debug back button when not on home screen */}
        {currentScreen !== 'Home' && (
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backButtonText}>← Back to Home</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );

  return renderScreen();
};

const styles = StyleSheet.create({
  backgroundStyle: {
    backgroundColor: CONFIG.THEME.DARK_BACKGROUND,
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 60,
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
    marginBottom: 60,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: CONFIG.THEME.TEXT_WHITE,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    color: CONFIG.THEME.TEXT_GRAY,
    textAlign: 'center',
    marginBottom: 10,
  },
  demo: {
    fontSize: 16,
    color: CONFIG.THEME.PRIMARY_GREEN,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  button: {
    backgroundColor: CONFIG.THEME.PRIMARY_GREEN,
    paddingVertical: 20,
    paddingHorizontal: 30,
    borderRadius: 15,
    marginBottom: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  buttonText: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 5,
  },
  buttonSubtext: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 14,
    opacity: 0.8,
  },
  stats: {
    paddingVertical: 30,
    alignItems: 'center',
  },
  statsText: {
    color: CONFIG.THEME.TEXT_GRAY,
    fontSize: 16,
    marginBottom: 5,
  },
  techStack: {
    color: CONFIG.THEME.PRIMARY_GREEN,
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 10,
    textAlign: 'center',
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    backgroundColor: '#333333',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 8,
  },
  backButtonText: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 14,
    fontWeight: '500',
  },
});

export default App;
