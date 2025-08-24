// AudioTracker.js - Workout Completion Tracking
// Tracks actual audio playback time for daily goal achievement (36+ minutes = success)

import AsyncStorage from '@react-native-async-storage/async-storage';
import { CONFIG } from '../constants/config';

class AudioTracker {
  constructor() {
    this.audioPlaybackTime = 0; // Milliseconds of actual audio played
    this.sessionStartTime = null;
    this.trackingInterval = null;
    this.isPlaying = false;
    this.isPaused = false;
    this.currentAudio = null;
    
    // Workout completion settings
    this.targetTime = CONFIG.WORKOUT_TARGET_MINUTES * 60 * 1000; // 45 minutes in ms
    this.completionThreshold = this.targetTime * CONFIG.COMPLETION_THRESHOLD; // 36 minutes minimum
    
    // Callbacks
    this.onProgressUpdate = null;
    this.onWorkoutComplete = null;
    this.onDailyGoalAchieved = null;
  }

  // Initialize audio tracking for workout session
  startSession(workoutId = null) {
    console.log('🏁 Starting workout tracking session...');
    
    this.sessionStartTime = Date.now();
    this.audioPlaybackTime = 0;
    this.isPlaying = false;
    this.isPaused = false;
    this.workoutId = workoutId || `workout_${Date.now()}`;
    
    console.log(`📊 Session started - Target: ${CONFIG.WORKOUT_TARGET_MINUTES} minutes (${Math.round(this.completionThreshold / 60000)} min minimum for daily goal)`);
    
    this.startPlaybackTracking();
    return this.workoutId;
  }

  // Track actual audio playback time (not session time)
  startPlaybackTracking() {
    if (this.trackingInterval) {
      clearInterval(this.trackingInterval);
    }

    console.log('⏱️ Starting audio playback tracking...');

    this.trackingInterval = setInterval(() => {
      if (this.isPlaying && !this.isPaused) {
        this.audioPlaybackTime += 1000; // Add 1 second
        this.notifyProgressUpdate();
        
        // Check for milestone achievements
        this.checkMilestones();
      }
    }, 1000);
  }

  // Audio event handlers
  onAudioPlay() {
    console.log('▶️ Audio started playing');
    this.isPlaying = true;
    this.isPaused = false;
  }

  onAudioPause() {
    console.log('⏸️ Audio paused');
    this.isPaused = true;
  }

  onAudioResume() {
    console.log('▶️ Audio resumed');
    this.isPaused = false;
  }

  onAudioEnd() {
    console.log('⏹️ Audio ended');
    this.isPlaying = false;
    this.isPaused = false;
    this.checkWorkoutCompletion();
  }

  onAudioStop() {
    console.log('🛑 Audio stopped by user');
    this.isPlaying = false;
    this.isPaused = false;
    this.checkWorkoutCompletion();
  }

  // Check workout completion status
  checkWorkoutCompletion() {
    const playedMinutes = Math.round(this.audioPlaybackTime / 60000);
    const completionPercentage = Math.round((this.audioPlaybackTime / this.targetTime) * 100);
    const workoutCompleted = this.audioPlaybackTime >= this.completionThreshold;

    console.log(`📈 Workout completion check:`);
    console.log(`   Audio played: ${playedMinutes} minutes`);
    console.log(`   Completion: ${completionPercentage}%`);
    console.log(`   Daily goal achieved: ${workoutCompleted ? '✅' : '❌'}`);

    const sessionResult = {
      workoutId: this.workoutId,
      completed: workoutCompleted,
      audioPlaybackMinutes: playedMinutes,
      targetMinutes: CONFIG.WORKOUT_TARGET_MINUTES,
      completionPercentage: completionPercentage,
      date: new Date().toDateString(),
      timestamp: Date.now(),
      sessionDuration: this.getSessionDuration()
    };

    if (workoutCompleted) {
      this.markDailyGoalComplete(sessionResult);
    }

    // Notify completion callback
    if (this.onWorkoutComplete) {
      this.onWorkoutComplete(sessionResult);
    }

    return sessionResult;
  }

  // Check for milestone achievements during workout
  checkMilestones() {
    const completionPercentage = (this.audioPlaybackTime / this.targetTime) * 100;
    
    // Check for 25%, 50%, 75% milestones
    const milestones = [25, 50, 75];
    milestones.forEach(milestone => {
      if (completionPercentage >= milestone && !this.achievedMilestones?.includes(milestone)) {
        this.achievedMilestones = this.achievedMilestones || [];
        this.achievedMilestones.push(milestone);
        console.log(`🎯 Milestone achieved: ${milestone}% complete!`);
      }
    });
  }

  // Update daily progress tracking
  async markDailyGoalComplete(sessionResult) {
    try {
      console.log('🎉 Daily goal achieved! Updating progress...');
      
      const today = new Date().toDateString();
      
      // Get existing progress
      const existingProgress = await AsyncStorage.getItem('dailyProgress');
      const progressData = existingProgress ? JSON.parse(existingProgress) : {};
      
      // Update today's progress
      progressData[today] = {
        completed: true,
        workoutId: sessionResult.workoutId,
        audioMinutes: sessionResult.audioPlaybackMinutes,
        completionPercentage: sessionResult.completionPercentage,
        timestamp: sessionResult.timestamp,
        sessionDuration: sessionResult.sessionDuration
      };
      
      // Save updated progress
      await AsyncStorage.setItem('dailyProgress', JSON.stringify(progressData));
      
      // Update streak and weekly stats
      const stats = await this.updateStreakAndStats(progressData);
      
      console.log('✅ Daily progress saved successfully');
      console.log(`📊 Current streak: ${stats.currentStreak} days`);
      console.log(`📅 Weekly progress: ${stats.weeklyStats.daysCompleted}/${stats.weeklyStats.weeklyGoal} days`);
      
      // Notify daily goal achieved callback
      if (this.onDailyGoalAchieved) {
        this.onDailyGoalAchieved(progressData[today], stats);
      }
      
      return progressData;
    } catch (error) {
      console.error('❌ Error saving daily progress:', error);
      throw error;
    }
  }

  // Calculate and update streak information
  async updateStreakAndStats(progressData) {
    try {
      const currentStreak = this.calculateCurrentStreak(progressData);
      const weeklyStats = this.calculateWeeklyStats(progressData);
      const monthlyStats = this.calculateMonthlyStats(progressData);
      
      const statsData = {
        currentStreak,
        weeklyStats,
        monthlyStats,
        totalWorkouts: Object.keys(progressData).length,
        lastUpdated: Date.now()
      };
      
      await AsyncStorage.setItem('userStats', JSON.stringify(statsData));
      return statsData;
    } catch (error) {
      console.error('Error updating streak and stats:', error);
      throw error;
    }
  }

  // Calculate consecutive day streak
  calculateCurrentStreak(progressData) {
    const sortedDates = Object.keys(progressData)
      .filter(date => progressData[date].completed)
      .sort((a, b) => new Date(b) - new Date(a)); // Most recent first
    
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset to start of day
    
    for (const dateString of sortedDates) {
      const progressDate = new Date(dateString);
      const daysDifference = Math.floor((today - progressDate) / (1000 * 60 * 60 * 24));
      
      if (daysDifference === streak) {
        streak++;
      } else if (daysDifference > streak) {
        break;
      }
    }
    
    return streak;
  }

  // Calculate weekly progress stats
  calculateWeeklyStats(progressData) {
    const currentWeekDates = this.getCurrentWeekDates();
    const completedThisWeek = currentWeekDates.filter(date => 
      progressData[date] && progressData[date].completed
    ).length;
    
    const weeklyGoal = CONFIG.WEEKLY_GOAL_DAYS;
    
    return {
      daysCompleted: completedThisWeek,
      weeklyGoal: weeklyGoal,
      daysRemaining: Math.max(0, weeklyGoal - completedThisWeek),
      weeklyPercentage: Math.round((completedThisWeek / weeklyGoal) * 100),
      currentWeekDates: currentWeekDates,
      goalAchieved: completedThisWeek >= weeklyGoal
    };
  }

  // Calculate monthly progress stats
  calculateMonthlyStats(progressData) {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const monthlyCompletions = Object.keys(progressData).filter(date => {
      const progressDate = new Date(date);
      return progressDate.getMonth() === currentMonth && 
             progressDate.getFullYear() === currentYear &&
             progressData[date].completed;
    }).length;
    
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    
    return {
      completedDays: monthlyCompletions,
      totalDays: daysInMonth,
      completionRate: Math.round((monthlyCompletions / daysInMonth) * 100)
    };
  }

  // Get current week's dates (Sunday to Saturday)
  getCurrentWeekDates() {
    const today = new Date();
    const currentDay = today.getDay(); // 0 = Sunday
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - currentDay);
    startOfWeek.setHours(0, 0, 0, 0);
    
    const weekDates = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      weekDates.push(date.toDateString());
    }
    
    return weekDates;
  }

  // Progress update callback
  notifyProgressUpdate() {
    const progress = {
      audioPlaybackTime: this.audioPlaybackTime,
      playedMinutes: Math.round(this.audioPlaybackTime / 60000),
      targetMinutes: CONFIG.WORKOUT_TARGET_MINUTES,
      completionPercentage: Math.round((this.audioPlaybackTime / this.targetTime) * 100),
      sessionDuration: this.getSessionDuration(),
      isOnTrackForGoal: this.audioPlaybackTime >= this.completionThreshold
    };
    
    // Emit event or call callback
    if (this.onProgressUpdate) {
      this.onProgressUpdate(progress);
    }
  }

  // Get session duration (total time since start)
  getSessionDuration() {
    if (!this.sessionStartTime) return 0;
    return Date.now() - this.sessionStartTime;
  }

  // Clean up tracking
  stopTracking() {
    console.log('⏹️ Stopping workout tracking...');
    
    if (this.trackingInterval) {
      clearInterval(this.trackingInterval);
      this.trackingInterval = null;
    }
    
    this.isPlaying = false;
    this.isPaused = false;
    
    return this.checkWorkoutCompletion();
  }

  // Get current session progress
  getCurrentProgress() {
    return {
      workoutId: this.workoutId,
      audioPlaybackTime: this.audioPlaybackTime,
      playedMinutes: Math.round(this.audioPlaybackTime / 60000),
      targetMinutes: CONFIG.WORKOUT_TARGET_MINUTES,
      completionPercentage: Math.round((this.audioPlaybackTime / this.targetTime) * 100),
      isPlaying: this.isPlaying,
      isPaused: this.isPaused,
      sessionDuration: this.getSessionDuration(),
      remainingTime: Math.max(0, this.targetTime - this.audioPlaybackTime),
      isOnTrackForGoal: this.audioPlaybackTime >= this.completionThreshold
    };
  }

  // Get user's progress history
  async getProgressHistory() {
    try {
      const progressData = await AsyncStorage.getItem('dailyProgress');
      const statsData = await AsyncStorage.getItem('userStats');
      
      return {
        dailyProgress: progressData ? JSON.parse(progressData) : {},
        stats: statsData ? JSON.parse(statsData) : null
      };
    } catch (error) {
      console.error('Error getting progress history:', error);
      return { dailyProgress: {}, stats: null };
    }
  }

  // Reset all progress data (use with caution)
  async resetProgressData() {
    try {
      await AsyncStorage.removeItem('dailyProgress');
      await AsyncStorage.removeItem('userStats');
      console.log('🔄 All progress data reset');
      return true;
    } catch (error) {
      console.error('Error resetting progress data:', error);
      return false;
    }
  }

  // Export progress data for backup
  async exportProgressData() {
    try {
      const history = await this.getProgressHistory();
      const exportData = {
        ...history,
        exportDate: new Date().toISOString(),
        appVersion: CONFIG.VERSION
      };
      
      return JSON.stringify(exportData, null, 2);
    } catch (error) {
      console.error('Error exporting progress data:', error);
      throw error;
    }
  }
}

export default new AudioTracker();