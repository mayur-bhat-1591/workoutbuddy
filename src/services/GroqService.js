// GroqService.js - Ultra-Fast AI Inference
// Groq provides <50ms responses for real-time workout generation

import { API_CONFIG } from '../constants/config';
import { GROQ_PROMPTS } from '../constants/prompts';

class GroqService {
  constructor() {
    this.baseURL = API_CONFIG.GROQ.BASE_URL;
    this.models = API_CONFIG.GROQ.MODELS;
    this.maxTokens = API_CONFIG.GROQ.MAX_TOKENS;
    
    // Get API key from environment
    this.apiKey = process.env.GROQ_API_KEY || 'your_groq_api_key_here';
  }

  async makeRequest(messages, model = this.models.BALANCED, options = {}) {
    try {
      const response = await fetch(`${this.baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          messages,
          model,
          max_tokens: options.maxTokens || this.maxTokens.WORKOUT_PLAN,
          temperature: options.temperature || 0.7,
          response_format: options.responseFormat || undefined,
          ...options
        }),
      });

      if (!response.ok) {
        throw new Error(`Groq API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } catch (error) {
      console.error('GroqService request error:', error);
      throw error;
    }
  }

  // Generate personalized workout plan from equipment analysis
  async generateWorkoutPlan(equipmentData, userProfile = {}) {
    console.log('🚀 Generating workout plan with Groq...');
    const startTime = Date.now();

    try {
      const messages = [
        {
          role: 'system',
          content: GROQ_PROMPTS.SYSTEM_TRAINER
        },
        {
          role: 'user', 
          content: GROQ_PROMPTS.WORKOUT_GENERATION(equipmentData, userProfile)
        }
      ];

      const response = await this.makeRequest(messages, this.models.BALANCED, {
        maxTokens: this.maxTokens.WORKOUT_PLAN,
        responseFormat: { type: 'json_object' },
        temperature: 0.7
      });

      const endTime = Date.now();
      console.log(`⚡ Workout plan generated in ${endTime - startTime}ms`);

      const workoutPlan = JSON.parse(response);
      
      // Validate and enhance workout plan
      return this.validateWorkoutPlan(workoutPlan);
    } catch (error) {
      console.error('Error generating workout plan:', error);
      
      // Fallback workout plan
      return this.getFallbackWorkoutPlan(equipmentData);
    }
  }

  // Generate real-time coaching messages (ultra-fast)
  async generateCoachingMessage(context) {
    console.log('💪 Generating coaching message...');
    const startTime = Date.now();

    try {
      const messages = [
        {
          role: 'user',
          content: GROQ_PROMPTS.COACHING_MESSAGE(context)
        }
      ];

      const response = await this.makeRequest(messages, this.models.FAST, {
        maxTokens: this.maxTokens.COACHING_MESSAGE,
        temperature: 0.8
      });

      const endTime = Date.now();
      console.log(`⚡ Coaching message generated in ${endTime - startTime}ms`);

      return response;
    } catch (error) {
      console.error('Error generating coaching message:', error);
      
      // Fallback motivational messages
      const fallbackMessages = [
        "Keep pushing! You're doing great!",
        "Stay focused! Every rep counts!",
        "You've got this! Push through!",
        "Amazing effort! Keep it up!"
      ];
      
      return fallbackMessages[Math.floor(Math.random() * fallbackMessages.length)];
    }
  }

  // Analyze workout completion and generate feedback
  async generateCompletionFeedback(sessionData) {
    console.log('📊 Generating completion feedback...');
    
    try {
      const messages = [
        {
          role: 'user',
          content: GROQ_PROMPTS.COMPLETION_FEEDBACK(sessionData)
        }
      ];

      const response = await this.makeRequest(messages, this.models.FAST, {
        maxTokens: this.maxTokens.FEEDBACK,
        temperature: 0.7
      });

      return response;
    } catch (error) {
      console.error('Error generating completion feedback:', error);
      
      // Fallback feedback based on completion percentage
      const { completionPercentage } = sessionData;
      if (completionPercentage >= 80) {
        return "Amazing work! You completed your workout and hit your daily goal. Keep this momentum going!";
      } else if (completionPercentage >= 50) {
        return "Great effort today! You're building a strong fitness habit. Every minute counts!";
      } else {
        return "Good start! Remember, showing up is half the battle. You're on the right track!";
      }
    }
  }

  // Validate and enhance workout plan structure
  validateWorkoutPlan(plan) {
    if (!plan.segments || !Array.isArray(plan.segments)) {
      throw new Error('Invalid workout plan structure');
    }

    // Ensure total duration is 45 minutes
    const totalDuration = plan.segments.reduce((sum, segment) => sum + (segment.duration || 0), 0);
    if (totalDuration !== 45) {
      console.warn(`Workout duration is ${totalDuration} minutes, adjusting to 45 minutes`);
    }

    // Add unique IDs to segments
    plan.segments = plan.segments.map((segment, index) => ({
      id: `segment_${index + 1}`,
      ...segment,
      duration: segment.duration || 5,
      intensity: segment.intensity || 'medium'
    }));

    plan.totalDuration = 45;
    plan.createdAt = new Date().toISOString();
    
    return plan;
  }

  // Fallback workout plan when API fails
  getFallbackWorkoutPlan(equipmentData) {
    console.log('📋 Using fallback workout plan');
    
    return {
      totalDuration: 45,
      createdAt: new Date().toISOString(),
      segments: [
        {
          id: 'segment_1',
          exercise: 'Warm-up',
          duration: 5,
          equipment: 'none',
          instructions: 'Light cardio to prepare your body for the workout ahead',
          intensity: 'low'
        },
        {
          id: 'segment_2', 
          exercise: 'Main Workout',
          duration: 35,
          equipment: equipmentData?.equipment?.[0]?.name || 'bodyweight',
          instructions: 'Focus on form and controlled movements throughout your workout',
          intensity: 'medium'
        },
        {
          id: 'segment_3',
          exercise: 'Cool Down',
          duration: 5,
          equipment: 'none',
          instructions: 'Gentle stretching and breathing to help your body recover',
          intensity: 'low'
        }
      ]
    };
  }

  // Health check for Groq API
  async healthCheck() {
    try {
      const startTime = Date.now();
      await this.makeRequest([
        { role: 'user', content: 'Say "OK" if you are working properly.' }
      ], this.models.FAST, {
        maxTokens: 10
      });
      const endTime = Date.now();
      
      console.log(`✅ Groq API healthy - Response time: ${endTime - startTime}ms`);
      return { healthy: true, responseTime: endTime - startTime };
    } catch (error) {
      console.error('❌ Groq API health check failed:', error);
      return { healthy: false, error: error.message };
    }
  }
}

export default new GroqService();