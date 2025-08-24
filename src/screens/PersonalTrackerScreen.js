// PersonalTrackerScreen.js - Personal Progress Dashboard
// Weekly streaks, daily accountability, and personal progress tracking

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Dimensions,
  Animated,
  Alert
} from 'react-native';

import AudioTracker from '../services/AudioTracker';
import { CONFIG } from '../constants/config';

const { width: screenWidth } = Dimensions.get('window');

const PersonalTrackerScreen = ({ navigation, route }) => {
  // State management
  const [progressData, setProgressData] = useState({});
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedWeek, setSelectedWeek] = useState(0); // 0 = current week
  const [showDetails, setShowDetails] = useState(false);

  // Animation refs
  const fadeAnimation = useRef(new Animated.Value(0)).current;
  const slideAnimation = useRef(new Animated.Value(-50)).current;

  useEffect(() => {
    loadProgressData();
    startAnimations();
  }, []);

  // Load progress data from storage
  const loadProgressData = async () => {
    try {
      setLoading(true);
      
      const history = await AudioTracker.getProgressHistory();
      setProgressData(history.dailyProgress);
      setStats(history.stats);
      
      // If we have new session result from route params
      if (route.params?.sessionResult) {
        const { sessionResult } = route.params;
        console.log('📊 Displaying new session result:', sessionResult);
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error loading progress data:', error);
      setLoading(false);
    }
  };

  // Start entrance animations
  const startAnimations = () => {
    Animated.parallel([
      Animated.timing(fadeAnimation, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnimation, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // Calculate current streak
  const getCurrentStreak = () => {
    if (!stats) return 0;
    return stats.currentStreak || 0;
  };

  // Calculate weekly progress
  const getWeeklyProgress = () => {
    if (!stats) return { completed: 0, total: CONFIG.WEEKLY_GOAL_DAYS };
    return {
      completed: stats.weeklyStats?.daysCompleted || 0,
      total: stats.weeklyStats?.weeklyGoal || CONFIG.WEEKLY_GOAL_DAYS
    };
  };

  // Get current week dates
  const getCurrentWeekDates = () => {
    const today = new Date();
    const currentDay = today.getDay();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - currentDay);
    
    const weekDates = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      const dateString = date.toDateString();
      
      weekDates.push({
        day: dayNames[i],
        date: date.getDate(),
        dateString: dateString,
        completed: progressData[dateString]?.completed || false,
        minutes: progressData[dateString]?.audioMinutes || 0,
        isToday: dateString === new Date().toDateString()
      });
    }
    
    return weekDates;
  };

  // Calculate monthly stats
  const getMonthlyStats = () => {
    if (!stats) return { completed: 0, total: 30 };
    return {
      completed: stats.monthlyStats?.completedDays || 0,
      total: stats.monthlyStats?.totalDays || 30,
      rate: stats.monthlyStats?.completionRate || 0
    };
  };

  // Handle day press to show details
  const handleDayPress = (dayData) => {
    if (dayData.completed) {
      Alert.alert(
        `${dayData.day}, ${dayData.date}`,
        `✅ Workout completed!\n${dayData.minutes} minutes of audio played\n\n${dayData.isToday ? 'Great work today!' : 'Keep up the momentum!'}`,
        [{ text: 'Nice!', style: 'default' }]
      );
    } else if (dayData.isToday) {
      Alert.alert(
        'Today\'s Goal',
        'You haven\'t completed your workout today. Ready to get started?',
        [
          { text: 'Later', style: 'cancel' },
          { text: 'Start Workout', onPress: navigateToEquipmentDetection }
        ]
      );
    } else {
      Alert.alert(
        `${dayData.day}, ${dayData.date}`,
        dayData.date > new Date().getDate() ? 'Future workout day' : 'Missed workout day',
        [{ text: 'OK', style: 'default' }]
      );
    }
  };

  // Navigate to equipment detection
  const navigateToEquipmentDetection = () => {
    navigation.navigate('EquipmentDetection');
  };

  // Reset progress data (for testing)
  const resetProgress = () => {
    Alert.alert(
      'Reset Progress',
      'Are you sure you want to reset all progress data? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Reset', 
          style: 'destructive',
          onPress: async () => {
            const success = await AudioTracker.resetProgressData();
            if (success) {
              setProgressData({});
              setStats(null);
              Alert.alert('Progress Reset', 'All progress data has been cleared.');
            }
          }
        }
      ]
    );
  };

  // Export progress data
  const exportProgress = async () => {
    try {
      const exportData = await AudioTracker.exportProgressData();
      console.log('📤 Export data:', exportData);
      
      Alert.alert(
        'Progress Exported',
        'Progress data has been exported to console. In a real app, this would save to a file or share.',
        [{ text: 'OK', style: 'default' }]
      );
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('Export Error', 'Failed to export progress data.');
    }
  };

  const weeklyProgress = getWeeklyProgress();
  const monthlyStats = getMonthlyStats();
  const currentStreak = getCurrentStreak();
  const weekDates = getCurrentWeekDates();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <Animated.View 
          style={[
            styles.content,
            {
              opacity: fadeAnimation,
              transform: [{ translateY: slideAnimation }]
            }
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Personal Tracker</Text>
            <Text style={styles.subtitle}>Your fitness journey progress</Text>
          </View>

          {/* Streak Card */}
          <View style={styles.streakCard}>
            <View style={styles.streakHeader}>
              <Text style={styles.streakTitle}>🔥 Current Streak</Text>
              <Text style={styles.streakNumber}>{currentStreak}</Text>
              <Text style={styles.streakLabel}>
                {currentStreak === 1 ? 'day' : 'days'}
              </Text>
            </View>
            
            <Text style={styles.streakMessage}>
              {currentStreak === 0 
                ? "Ready to start your streak? Complete a workout today!"
                : currentStreak < 7 
                ? `Great start! ${7 - currentStreak} more days to reach a week streak.`
                : "Amazing consistency! You're building a strong habit."
              }
            </Text>
          </View>

          {/* Weekly Progress */}
          <View style={styles.progressCard}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressTitle}>This Week</Text>
              <Text style={styles.progressNumbers}>
                {weeklyProgress.completed}/{weeklyProgress.total} days
              </Text>
            </View>

            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { width: `${(weeklyProgress.completed / weeklyProgress.total) * 100}%` }
                ]} 
              />
            </View>

            <Text style={styles.progressPercentage}>
              {Math.round((weeklyProgress.completed / weeklyProgress.total) * 100)}% complete
            </Text>
          </View>

          {/* Weekly Calendar */}
          <View style={styles.calendarCard}>
            <Text style={styles.calendarTitle}>Weekly View</Text>
            
            <View style={styles.calendarGrid}>
              {weekDates.map((day, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.dayCircle,
                    day.completed && styles.dayCompleted,
                    day.isToday && styles.dayToday,
                    day.isToday && day.completed && styles.dayTodayCompleted
                  ]}
                  onPress={() => handleDayPress(day)}
                >
                  <Text style={[
                    styles.dayName,
                    day.completed && styles.dayNameCompleted,
                    day.isToday && styles.dayNameToday
                  ]}>
                    {day.day}
                  </Text>
                  <Text style={[
                    styles.dayNumber,
                    day.completed && styles.dayNumberCompleted,
                    day.isToday && styles.dayNumberToday
                  ]}>
                    {day.date}
                  </Text>
                  {day.completed && (
                    <Text style={styles.dayMinutes}>{day.minutes}m</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Monthly Stats */}
          <View style={styles.statsCard}>
            <Text style={styles.statsTitle}>Monthly Overview</Text>
            
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{monthlyStats.completed}</Text>
                <Text style={styles.statLabel}>Days Completed</Text>
              </View>
              
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{monthlyStats.rate}%</Text>
                <Text style={styles.statLabel}>Completion Rate</Text>
              </View>
              
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{stats?.totalWorkouts || 0}</Text>
                <Text style={styles.statLabel}>Total Workouts</Text>
              </View>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity 
              style={styles.primaryButton}
              onPress={navigateToEquipmentDetection}
            >
              <Text style={styles.primaryButtonText}>🏋️ Start New Workout</Text>
            </TouchableOpacity>
            
            <View style={styles.secondaryButtons}>
              <TouchableOpacity 
                style={styles.secondaryButton}
                onPress={exportProgress}
              >
                <Text style={styles.secondaryButtonText}>📤 Export</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.secondaryButton, styles.resetButton]}
                onPress={resetProgress}
              >
                <Text style={styles.secondaryButtonText}>🔄 Reset</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Motivational Quote */}
          <View style={styles.quoteCard}>
            <Text style={styles.quoteText}>
              "The groundwork for all happiness is good health."
            </Text>
            <Text style={styles.quoteAuthor}>— Leigh Hunt</Text>
          </View>

          {/* Debug Info (for development) */}
          {CONFIG.DEBUG && (
            <View style={styles.debugCard}>
              <Text style={styles.debugTitle}>Debug Info</Text>
              <Text style={styles.debugText}>
                Progress entries: {Object.keys(progressData).length}
              </Text>
              <Text style={styles.debugText}>
                Stats available: {stats ? 'Yes' : 'No'}
              </Text>
              <Text style={styles.debugText}>
                Last updated: {stats?.lastUpdated ? new Date(stats.lastUpdated).toLocaleString() : 'Never'}
              </Text>
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: CONFIG.THEME.DARK_BACKGROUND,
  },
  scrollView: {
    flex: 1,
  },
  content: {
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
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: CONFIG.THEME.TEXT_GRAY,
  },
  streakCard: {
    backgroundColor: '#2a2a2a',
    padding: 25,
    borderRadius: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  streakHeader: {
    alignItems: 'center',
    marginBottom: 15,
  },
  streakTitle: {
    fontSize: 18,
    color: CONFIG.THEME.TEXT_WHITE,
    fontWeight: '600',
    marginBottom: 10,
  },
  streakNumber: {
    fontSize: 48,
    fontWeight: 'bold',
    color: CONFIG.THEME.PRIMARY_GREEN,
  },
  streakLabel: {
    fontSize: 16,
    color: CONFIG.THEME.TEXT_GRAY,
  },
  streakMessage: {
    fontSize: 14,
    color: CONFIG.THEME.TEXT_GRAY,
    textAlign: 'center',
    lineHeight: 20,
  },
  progressCard: {
    backgroundColor: '#2a2a2a',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: CONFIG.THEME.TEXT_WHITE,
  },
  progressNumbers: {
    fontSize: 16,
    fontWeight: 'bold',
    color: CONFIG.THEME.PRIMARY_GREEN,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#333333',
    borderRadius: 4,
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: CONFIG.THEME.PRIMARY_GREEN,
    borderRadius: 4,
  },
  progressPercentage: {
    fontSize: 14,
    color: CONFIG.THEME.TEXT_GRAY,
    textAlign: 'center',
  },
  calendarCard: {
    backgroundColor: '#2a2a2a',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
  },
  calendarTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: CONFIG.THEME.TEXT_WHITE,
    marginBottom: 15,
    textAlign: 'center',
  },
  calendarGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  dayCircle: {
    width: 42,
    height: 50,
    borderRadius: 21,
    backgroundColor: '#333333',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
  },
  dayCompleted: {
    backgroundColor: CONFIG.THEME.PRIMARY_GREEN,
  },
  dayToday: {
    borderWidth: 2,
    borderColor: CONFIG.THEME.PRIMARY_GREEN,
  },
  dayTodayCompleted: {
    borderColor: '#ffffff',
  },
  dayName: {
    fontSize: 10,
    color: CONFIG.THEME.TEXT_GRAY,
    fontWeight: '500',
  },
  dayNameCompleted: {
    color: CONFIG.THEME.TEXT_WHITE,
  },
  dayNameToday: {
    color: CONFIG.THEME.PRIMARY_GREEN,
  },
  dayNumber: {
    fontSize: 14,
    fontWeight: 'bold',
    color: CONFIG.THEME.TEXT_WHITE,
  },
  dayNumberCompleted: {
    color: CONFIG.THEME.TEXT_WHITE,
  },
  dayNumberToday: {
    color: CONFIG.THEME.PRIMARY_GREEN,
  },
  dayMinutes: {
    fontSize: 8,
    color: CONFIG.THEME.TEXT_WHITE,
    fontWeight: '500',
  },
  statsCard: {
    backgroundColor: '#2a2a2a',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: CONFIG.THEME.TEXT_WHITE,
    marginBottom: 15,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: CONFIG.THEME.PRIMARY_GREEN,
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 12,
    color: CONFIG.THEME.TEXT_GRAY,
    textAlign: 'center',
  },
  actionButtons: {
    marginBottom: 20,
  },
  primaryButton: {
    backgroundColor: CONFIG.THEME.PRIMARY_GREEN,
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 15,
  },
  primaryButtonText: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 18,
    fontWeight: '600',
  },
  secondaryButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  secondaryButton: {
    backgroundColor: '#333333',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  resetButton: {
    backgroundColor: '#ff4444',
  },
  secondaryButtonText: {
    color: CONFIG.THEME.TEXT_WHITE,
    fontSize: 14,
    fontWeight: '500',
  },
  quoteCard: {
    backgroundColor: '#2a2a2a',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
    alignItems: 'center',
  },
  quoteText: {
    fontSize: 16,
    color: CONFIG.THEME.TEXT_WHITE,
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 10,
  },
  quoteAuthor: {
    fontSize: 14,
    color: CONFIG.THEME.TEXT_GRAY,
  },
  debugCard: {
    backgroundColor: '#1a1a1a',
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#333333',
  },
  debugTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: CONFIG.THEME.PRIMARY_GREEN,
    marginBottom: 10,
  },
  debugText: {
    fontSize: 12,
    color: CONFIG.THEME.TEXT_GRAY,
    marginBottom: 5,
  },
});

export default PersonalTrackerScreen;