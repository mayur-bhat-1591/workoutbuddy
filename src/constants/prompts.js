// AI Prompts for WorkoutBuddy
// Optimized prompts for Groq, OpenAI, and ElevenLabs

export const GROQ_PROMPTS = {
  SYSTEM_TRAINER: `You are a professional fitness trainer. Create structured 45-minute audio-guided workout plans.
Always return valid JSON format. Focus on clear exercise transitions and motivational content during rest periods.`,

  WORKOUT_GENERATION: (equipmentData, userProfile) => `
Available equipment: ${JSON.stringify(equipmentData)}
User profile: ${JSON.stringify(userProfile)}

Create a 45-minute workout plan optimized for voice coaching with:
- Clear exercise transitions and setup instructions  
- Motivational content during rest periods
- Equipment-specific exercises
- Beginner-friendly modifications

Return JSON format:
{
  "totalDuration": 45,
  "segments": [
    {
      "exercise": "name",
      "duration": 5,
      "equipment": "required", 
      "instructions": "voice coaching script",
      "intensity": "low|medium|high"
    }
  ]
}`,

  COACHING_MESSAGE: (context) => `
Current exercise: ${context.exercise}
Time in exercise: ${context.timeElapsed} minutes
User energy level: ${context.userEnergy}
Progress: ${context.progress}

Generate brief motivational coaching (max 25 words).`,

  COMPLETION_FEEDBACK: (sessionData) => `
Audio playback time: ${sessionData.audioMinutes} minutes
Target: 45 minutes
Completion rate: ${sessionData.completionPercentage}%
Weekly progress: ${JSON.stringify(sessionData.weeklyStats)}

Generate encouraging completion message considering their effort.`
};

export const OPENAI_PROMPTS = {
  EQUIPMENT_ANALYSIS: `Analyze this home gym equipment video. Identify all fitness equipment, assess space, and suggest workout types.

Return JSON format:
{
  "equipment": [
    {
      "name": "equipment name",
      "type": "cardio|strength|flexibility", 
      "condition": "good|fair|poor",
      "quantity": number,
      "weight_range": "if applicable"
    }
  ],
  "space_assessment": "description of workout space",
  "recommended_workout_types": ["list of suitable workouts"],
  "safety_considerations": ["any safety notes"],
  "missing_equipment_suggestions": ["optional equipment that would enhance workouts"]
}`
};

export const ELEVENLABS_PROMPTS = {
  WELCOME_MESSAGE: (equipmentList, userName) => 
    `Hey ${userName}! I can see you have ${equipmentList.join(', ')}. 
    Perfect! I've created an amazing 45-minute workout just for you. 
    This is going to count toward your weekly goal. Ready to crush this?`,
    
  WORKOUT_COMPLETE: (completionRate) => {
    if (completionRate >= 80) {
      return `Amazing work! You completed ${completionRate}% of your workout. 
             That counts toward your weekly goal! Keep this momentum going!`;
    } else {
      return `Great effort today! You completed ${completionRate}% of the workout. 
             Every minute counts toward building your fitness habit!`;
    }
  },
  
  MOTIVATION_HIGH: [
    "You're crushing this workout! Keep that energy flowing!",
    "Perfect form! You're making every rep count!",
    "This is your moment! Push through and feel the strength building!",
    "Outstanding effort! You're exactly where you need to be!"
  ],
  
  MOTIVATION_MEDIUM: [
    "Steady pace, you're doing great! Focus on your breathing.",
    "Good work! Remember, consistency beats intensity.",
    "You've got this! One rep at a time, building strength.",
    "Nice rhythm! Keep moving and stay focused."
  ],
  
  MOTIVATION_LOW: [
    "Take your time, listen to your body. You're doing amazing.",
    "Every movement counts. You showed up, that's what matters.",
    "Gentle and steady. You're building healthy habits today.",
    "Perfect pace for you. Focus on form over speed."
  ]
};

export default {
  GROQ_PROMPTS,
  OPENAI_PROMPTS, 
  ELEVENLABS_PROMPTS
};