// ElevenLabsService.js - Voice Coaching
// Natural voice synthesis for AI-powered fitness coaching

import { API_CONFIG } from '../constants/config';
import { ELEVENLABS_PROMPTS } from '../constants/prompts';

class ElevenLabsService {
  constructor() {
    this.baseURL = API_CONFIG.ELEVENLABS.BASE_URL;
    this.modelId = API_CONFIG.ELEVENLABS.MODEL_ID;
    this.voiceSettings = API_CONFIG.ELEVENLABS.VOICE_SETTINGS;
    
    // Get API key and voice ID from environment
    this.apiKey = process.env.ELEVENLABS_API_KEY || 'your_elevenlabs_api_key_here';
    this.voiceId = process.env.ELEVENLABS_VOICE_ID || 'your_voice_id_here'; // Default: Adam voice
  }

  async makeRequest(endpoint, data, options = {}) {
    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': this.apiKey,
          ...options.headers
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error(`ElevenLabs API error: ${response.status} ${response.statusText}`);
      }

      return response;
    } catch (error) {
      console.error('ElevenLabsService request error:', error);
      throw error;
    }
  }

  // Generate workout coaching audio
  async generateCoachingAudio(text, intensity = 'medium', options = {}) {
    console.log('🎵 Generating coaching audio with ElevenLabs...');
    const startTime = Date.now();

    try {
      // Adjust voice settings based on intensity
      const voiceSettings = this.getVoiceSettingsForIntensity(intensity);

      const requestData = {
        text: text,
        model_id: this.modelId,
        voice_settings: { ...voiceSettings, ...options.voiceSettings },
        output_format: options.outputFormat || 'mp3_44100_128'
      };

      const response = await this.makeRequest(
        `/text-to-speech/${this.voiceId}`, 
        requestData,
        { headers: { 'Accept': 'audio/mpeg' } }
      );

      const audioBuffer = await response.arrayBuffer();
      const endTime = Date.now();
      
      console.log(`🔊 Audio generated in ${endTime - startTime}ms - Size: ${audioBuffer.byteLength} bytes`);

      return {
        audioBuffer,
        duration: this.estimateAudioDuration(text),
        text,
        intensity,
        generatedAt: new Date().toISOString(),
        size: audioBuffer.byteLength
      };
    } catch (error) {
      console.error('Error generating coaching audio:', error);
      throw error;
    }
  }

  // Generate complete workout audio sequence
  async generateWorkoutSequence(workoutPlan) {
    console.log('🎼 Generating complete workout audio sequence...');
    const startTime = Date.now();

    try {
      const audioSegments = [];
      let totalDuration = 0;

      for (let i = 0; i < workoutPlan.segments.length; i++) {
        const segment = workoutPlan.segments[i];
        
        console.log(`Generating audio for segment ${i + 1}/${workoutPlan.segments.length}: ${segment.exercise}`);

        const segmentAudio = await this.generateCoachingAudio(
          segment.instructions,
          segment.intensity
        );

        const audioSegment = {
          id: segment.id,
          audio: segmentAudio,
          duration: segment.duration * 60 * 1000, // Convert to milliseconds
          exercise: segment.exercise,
          intensity: segment.intensity,
          order: i + 1
        };

        audioSegments.push(audioSegment);
        totalDuration += audioSegment.duration;

        // Add small delay to avoid rate limiting
        if (i < workoutPlan.segments.length - 1) {
          await this.delay(200);
        }
      }

      const endTime = Date.now();
      console.log(`✅ Complete audio sequence generated in ${endTime - startTime}ms`);
      console.log(`📊 Total sequence duration: ${totalDuration / 1000 / 60} minutes`);

      return {
        segments: audioSegments,
        totalDuration,
        workoutId: workoutPlan.analysis_id || `workout_${Date.now()}`,
        generatedAt: new Date().toISOString(),
        segmentCount: audioSegments.length
      };
    } catch (error) {
      console.error('Error generating workout sequence:', error);
      throw error;
    }
  }

  // Generate personalized welcome message
  async generateWelcomeAudio(equipmentList, userName = 'friend') {
    console.log('👋 Generating personalized welcome message...');

    try {
      const welcomeText = ELEVENLABS_PROMPTS.WELCOME_MESSAGE(equipmentList, userName);
      
      return await this.generateCoachingAudio(welcomeText, 'high', {
        voiceSettings: {
          ...this.voiceSettings,
          style: 0.8, // Extra enthusiasm for welcome
          stability: 0.9 // More stable for longer text
        }
      });
    } catch (error) {
      console.error('Error generating welcome audio:', error);
      throw error;
    }
  }

  // Generate workout completion message
  async generateCompletionAudio(sessionData) {
    console.log('🏆 Generating workout completion message...');

    try {
      const completionText = ELEVENLABS_PROMPTS.WORKOUT_COMPLETE(
        sessionData.completionPercentage
      );

      const intensity = sessionData.completionPercentage >= 80 ? 'high' : 'medium';
      
      return await this.generateCoachingAudio(completionText, intensity);
    } catch (error) {
      console.error('Error generating completion audio:', error);
      throw error;
    }
  }

  // Generate real-time motivational audio
  async generateMotivationalAudio(intensityLevel = 'medium') {
    console.log(`💪 Generating ${intensityLevel} intensity motivational audio...`);

    try {
      const prompts = ELEVENLABS_PROMPTS[`MOTIVATION_${intensityLevel.toUpperCase()}`];
      
      if (!prompts || prompts.length === 0) {
        throw new Error(`No motivation prompts available for intensity: ${intensityLevel}`);
      }

      const randomPrompt = prompts[Math.floor(Math.random() * prompts.length)];
      
      return await this.generateCoachingAudio(randomPrompt, intensityLevel, {
        voiceSettings: {
          ...this.voiceSettings,
          style: intensityLevel === 'high' ? 0.9 : 0.6
        }
      });
    } catch (error) {
      console.error('Error generating motivational audio:', error);
      throw error;
    }
  }

  // Get voice settings based on workout intensity
  getVoiceSettingsForIntensity(intensity) {
    const baseSettings = { ...this.voiceSettings };

    switch (intensity) {
      case 'high':
        return {
          ...baseSettings,
          style: 0.8,
          stability: 0.7,
          similarity_boost: 0.8
        };
      case 'low':
        return {
          ...baseSettings,
          style: 0.4,
          stability: 0.9,
          similarity_boost: 0.6
        };
      case 'medium':
      default:
        return baseSettings;
    }
  }

  // Estimate audio duration based on text length
  estimateAudioDuration(text) {
    // Average speaking rate is about 150-160 words per minute
    const wordsPerMinute = 155;
    const words = text.split(' ').length;
    const durationMinutes = words / wordsPerMinute;
    return Math.ceil(durationMinutes * 60 * 1000); // Convert to milliseconds
  }

  // Convert audio buffer to base64 for storage/playback
  audioBufferToBase64(buffer) {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    
    return btoa(binary);
  }

  // Save audio to local storage for offline playback
  async saveAudioLocally(audioData, filename) {
    try {
      // This would integrate with react-native-fs for file system access
      console.log(`💾 Saving audio locally: ${filename}`);
      
      const base64Audio = this.audioBufferToBase64(audioData.audioBuffer);
      
      // Placeholder for file system integration
      // await RNFS.writeFile(path, base64Audio, 'base64');
      
      return {
        success: true,
        localPath: filename,
        size: audioData.size
      };
    } catch (error) {
      console.error('Error saving audio locally:', error);
      return { success: false, error: error.message };
    }
  }

  // Get available voices from ElevenLabs
  async getAvailableVoices() {
    console.log('🎭 Fetching available voices...');

    try {
      const response = await fetch(`${this.baseURL}/voices`, {
        headers: {
          'xi-api-key': this.apiKey
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch voices: ${response.status}`);
      }

      const data = await response.json();
      
      return data.voices.map(voice => ({
        id: voice.voice_id,
        name: voice.name,
        category: voice.category,
        description: voice.description,
        previewUrl: voice.preview_url,
        settings: voice.settings
      }));
    } catch (error) {
      console.error('Error fetching available voices:', error);
      
      // Return default voice info
      return [{
        id: this.voiceId,
        name: 'Default Coach',
        category: 'professional',
        description: 'Your default AI fitness coach voice'
      }];
    }
  }

  // Health check for ElevenLabs API
  async healthCheck() {
    try {
      const startTime = Date.now();
      await this.generateCoachingAudio('Health check test', 'medium');
      const endTime = Date.now();
      
      console.log(`✅ ElevenLabs API healthy - Response time: ${endTime - startTime}ms`);
      return { healthy: true, responseTime: endTime - startTime };
    } catch (error) {
      console.error('❌ ElevenLabs API health check failed:', error);
      return { healthy: false, error: error.message };
    }
  }

  // Utility: Add delay between requests
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Get current API usage/quota
  async getApiUsage() {
    try {
      const response = await fetch(`${this.baseURL}/user`, {
        headers: {
          'xi-api-key': this.apiKey
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch API usage: ${response.status}`);
      }

      const userData = await response.json();
      
      return {
        charactersUsed: userData.subscription?.character_count || 0,
        charactersLimit: userData.subscription?.character_limit || 10000,
        resetDate: userData.subscription?.next_character_count_reset_unix
      };
    } catch (error) {
      console.error('Error fetching API usage:', error);
      return { charactersUsed: 0, charactersLimit: 10000 };
    }
  }
}

export default new ElevenLabsService();