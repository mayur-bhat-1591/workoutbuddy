// OpenAIService.js - Video Equipment Detection
// ChatGPT-style video analysis for home gym equipment identification

import { API_CONFIG } from '../constants/config';
import { OPENAI_PROMPTS } from '../constants/prompts';

class OpenAIService {
  constructor() {
    this.baseURL = API_CONFIG.OPENAI.BASE_URL;
    this.model = API_CONFIG.OPENAI.MODEL;
    this.maxTokens = API_CONFIG.OPENAI.MAX_TOKENS;
    this.temperature = API_CONFIG.OPENAI.TEMPERATURE;
    
    // Get API key from environment
    this.apiKey = process.env.OPENAI_API_KEY || 'your_openai_api_key_here';
  }

  async makeRequest(messages, options = {}) {
    try {
      const response = await fetch(`${this.baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages,
          max_tokens: options.maxTokens || this.maxTokens,
          temperature: options.temperature || this.temperature,
          ...options
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } catch (error) {
      console.error('OpenAIService request error:', error);
      throw error;
    }
  }

  // Analyze equipment video (ChatGPT-style)
  async analyzeEquipmentVideo(videoFrames, additionalContext = '') {
    console.log('📹 Analyzing equipment video with OpenAI GPT-4V...');
    const startTime = Date.now();

    try {
      const messages = [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: OPENAI_PROMPTS.EQUIPMENT_ANALYSIS + (additionalContext ? `\n\nAdditional context: ${additionalContext}` : '')
            },
            ...videoFrames.map(frame => ({
              type: 'image_url',
              image_url: {
                url: frame,
                detail: 'high'
              }
            }))
          ]
        }
      ];

      const response = await this.makeRequest(messages, {
        maxTokens: this.maxTokens,
        temperature: this.temperature
      });

      const endTime = Date.now();
      console.log(`📊 Equipment analysis completed in ${endTime - startTime}ms`);

      const analysisResult = JSON.parse(response);
      
      // Validate and enhance analysis
      return this.validateEquipmentAnalysis(analysisResult);
    } catch (error) {
      console.error('Error analyzing equipment video:', error);
      
      // Return fallback analysis
      return this.getFallbackAnalysis();
    }
  }

  // Analyze single image for equipment
  async analyzeEquipmentImage(imageBase64, additionalContext = '') {
    console.log('📸 Analyzing equipment image...');

    try {
      const imageUrl = imageBase64.startsWith('data:') 
        ? imageBase64 
        : `data:image/jpeg;base64,${imageBase64}`;

      const messages = [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: OPENAI_PROMPTS.EQUIPMENT_ANALYSIS + (additionalContext ? `\n\nAdditional context: ${additionalContext}` : '')
            },
            {
              type: 'image_url',
              image_url: {
                url: imageUrl,
                detail: 'high'
              }
            }
          ]
        }
      ];

      const response = await this.makeRequest(messages);
      const analysisResult = JSON.parse(response);
      
      return this.validateEquipmentAnalysis(analysisResult);
    } catch (error) {
      console.error('Error analyzing equipment image:', error);
      return this.getFallbackAnalysis();
    }
  }

  // Extract key frames from video for analysis
  async extractVideoFrames(videoUri, frameCount = 5) {
    console.log('🎬 Extracting video frames for analysis...');
    
    try {
      // This would typically use react-native-video or similar
      // For now, we'll simulate frame extraction
      const frames = [];
      
      // Get video duration (simulated)
      const videoDuration = await this.getVideoDuration(videoUri);
      const interval = videoDuration / (frameCount + 1);
      
      for (let i = 1; i <= frameCount; i++) {
        const timestamp = interval * i;
        try {
          const frameBase64 = await this.extractFrameAtTime(videoUri, timestamp);
          frames.push(`data:image/jpeg;base64,${frameBase64}`);
        } catch (frameError) {
          console.warn(`Failed to extract frame at ${timestamp}s:`, frameError);
        }
      }
      
      if (frames.length === 0) {
        // Fallback: extract first frame
        const firstFrame = await this.extractFrameAtTime(videoUri, 0);
        frames.push(`data:image/jpeg;base64,${firstFrame}`);
      }
      
      console.log(`✅ Extracted ${frames.length} frames from video`);
      return frames;
    } catch (error) {
      console.error('Frame extraction error:', error);
      throw new Error('Failed to extract video frames for analysis');
    }
  }

  // Get video duration (to be implemented with react-native-video)
  async getVideoDuration(videoUri) {
    // Placeholder - would integrate with react-native-video
    console.log(`Getting duration for video: ${videoUri}`);
    return 10; // Default 10 seconds for demo
  }

  // Extract frame at specific time (to be implemented)
  async extractFrameAtTime(videoUri, timestamp) {
    // Placeholder - would integrate with react-native-video or FFmpeg
    console.log(`Extracting frame from ${videoUri} at ${timestamp}s`);
    
    // For demo purposes, return a placeholder base64 image
    // In real implementation, this would extract actual video frames
    return 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
  }

  // Validate and enhance equipment analysis
  validateEquipmentAnalysis(analysis) {
    if (!analysis.equipment || !Array.isArray(analysis.equipment)) {
      console.warn('Invalid equipment analysis structure, using fallback');
      return this.getFallbackAnalysis();
    }

    // Enhance equipment data
    analysis.equipment = analysis.equipment.map((item, index) => ({
      id: `equipment_${index + 1}`,
      ...item,
      confidence: 0.85, // Placeholder confidence score
      detected_at: new Date().toISOString()
    }));

    // Add analysis metadata
    analysis.analysis_id = `analysis_${Date.now()}`;
    analysis.created_at = new Date().toISOString();
    analysis.model_used = this.model;
    analysis.total_equipment_count = analysis.equipment.length;

    // Categorize equipment types
    analysis.equipment_categories = this.categorizeEquipment(analysis.equipment);

    return analysis;
  }

  // Categorize equipment by type
  categorizeEquipment(equipment) {
    const categories = {
      cardio: equipment.filter(item => item.type === 'cardio'),
      strength: equipment.filter(item => item.type === 'strength'),
      flexibility: equipment.filter(item => item.type === 'flexibility')
    };

    return {
      ...categories,
      counts: {
        cardio: categories.cardio.length,
        strength: categories.strength.length,
        flexibility: categories.flexibility.length,
        total: equipment.length
      }
    };
  }

  // Fallback analysis when API fails
  getFallbackAnalysis() {
    console.log('📋 Using fallback equipment analysis');
    
    return {
      analysis_id: `fallback_${Date.now()}`,
      created_at: new Date().toISOString(),
      model_used: 'fallback',
      equipment: [
        {
          id: 'equipment_1',
          name: 'bodyweight',
          type: 'strength',
          condition: 'good',
          quantity: 1,
          confidence: 1.0,
          detected_at: new Date().toISOString()
        }
      ],
      space_assessment: 'Basic workout space suitable for bodyweight exercises',
      recommended_workout_types: ['bodyweight', 'cardio', 'flexibility'],
      safety_considerations: ['Ensure adequate space for movement', 'Check flooring for stability'],
      missing_equipment_suggestions: ['yoga mat', 'resistance bands', 'dumbbells'],
      equipment_categories: {
        cardio: [],
        strength: [{ name: 'bodyweight', type: 'strength' }],
        flexibility: [],
        counts: { cardio: 0, strength: 1, flexibility: 0, total: 1 }
      },
      total_equipment_count: 1
    };
  }

  // Health check for OpenAI API
  async healthCheck() {
    try {
      const startTime = Date.now();
      await this.makeRequest([
        { role: 'user', content: 'Say "OK" if you are working properly.' }
      ], {
        maxTokens: 10
      });
      const endTime = Date.now();
      
      console.log(`✅ OpenAI API healthy - Response time: ${endTime - startTime}ms`);
      return { healthy: true, responseTime: endTime - startTime };
    } catch (error) {
      console.error('❌ OpenAI API health check failed:', error);
      return { healthy: false, error: error.message };
    }
  }

  // Generate workout recommendations based on equipment
  generateWorkoutRecommendations(equipmentAnalysis) {
    const { equipment_categories } = equipmentAnalysis;
    const recommendations = [];

    if (equipment_categories.counts.cardio > 0) {
      recommendations.push({
        type: 'cardio_focused',
        title: 'Cardio Blast Workout',
        duration: 45,
        difficulty: 'medium',
        description: 'High-energy cardio session using your available equipment'
      });
    }

    if (equipment_categories.counts.strength > 0) {
      recommendations.push({
        type: 'strength_focused',
        title: 'Strength Building Session',
        duration: 45,
        difficulty: 'medium',
        description: 'Build muscle and strength with targeted exercises'
      });
    }

    // Always include bodyweight option
    recommendations.push({
      type: 'bodyweight',
      title: 'Bodyweight Power Workout',
      duration: 45,
      difficulty: 'beginner',
      description: 'No equipment needed - just you and your determination'
    });

    return recommendations;
  }
}

export default new OpenAIService();