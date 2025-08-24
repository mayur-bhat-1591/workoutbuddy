// WorkoutBuddy Configuration
// Core app settings and API configurations

export const CONFIG = {
  // App Configuration
  APP_NAME: 'WorkoutBuddy',
  VERSION: '1.0.0',
  WORKOUT_TARGET_MINUTES: 45,
  WEEKLY_GOAL_DAYS: 5,
  
  // Workout Completion Threshold
  COMPLETION_THRESHOLD: 0.8, // 80% = 36 minutes minimum
  
  // Audio Settings
  AUDIO_QUALITY: {
    FORMAT: 'mp3_44100_128',
    SAMPLE_RATE: 44100,
    BIT_RATE: 128
  },
  
  // UI Settings
  THEME: {
    DARK_BACKGROUND: '#1a1a1a',
    PRIMARY_GREEN: '#4CAF50',
    TEXT_WHITE: '#ffffff',
    TEXT_GRAY: '#cccccc',
    ACCENT_GREEN: '#45a049'
  },
  
  // Development Settings
  DEBUG: __DEV__,
  LOG_LEVEL: __DEV__ ? 'debug' : 'error'
};

export const API_CONFIG = {
  // Groq Configuration (Ultra-fast inference)
  GROQ: {
    BASE_URL: 'https://api.groq.com/openai/v1',
    MODELS: {
      FAST: 'llama-3.1-8b-instant',      // <50ms responses
      BALANCED: 'llama-3.1-70b-versatile', // Best quality/speed
      REASONING: 'mixtral-8x7b-32768'      // Complex analysis
    },
    MAX_TOKENS: {
      WORKOUT_PLAN: 2000,
      COACHING_MESSAGE: 50,
      FEEDBACK: 100
    }
  },
  
  // ElevenLabs Configuration (Voice coaching)  
  ELEVENLABS: {
    BASE_URL: 'https://api.elevenlabs.io/v1',
    MODEL_ID: 'eleven_turbo_v2_5', // Fastest model
    VOICE_SETTINGS: {
      stability: 0.8,
      similarity_boost: 0.7,
      style: 0.6,
      use_speaker_boost: true
    }
  },
  
  // OpenAI Configuration (Video analysis)
  OPENAI: {
    BASE_URL: 'https://api.openai.com/v1',
    MODEL: 'gpt-4o',
    MAX_TOKENS: 1500,
    TEMPERATURE: 0.3
  }
};

export default CONFIG;