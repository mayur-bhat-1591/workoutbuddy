// Quick test script to verify API keys are working
require('dotenv').config();

// Test Groq API
async function testGroq() {
  console.log('🔍 Testing Groq API...');
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'Say "Groq API working" if you can respond.' }],
        model: 'llama-3.1-8b-instant',
        max_tokens: 50,
        temperature: 0.1
      }),
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Groq API Response:', data.choices[0].message.content);
      return true;
    } else {
      console.log('❌ Groq API Error:', response.status, response.statusText);
      return false;
    }
  } catch (error) {
    console.log('❌ Groq API Error:', error.message);
    return false;
  }
}

// Test OpenAI API
async function testOpenAI() {
  console.log('🔍 Testing OpenAI API...');
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'Say "OpenAI API working" if you can respond.' }],
        model: 'gpt-4o-mini',
        max_tokens: 50,
        temperature: 0.1
      }),
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ OpenAI API Response:', data.choices[0].message.content);
      return true;
    } else {
      console.log('❌ OpenAI API Error:', response.status, response.statusText);
      return false;
    }
  } catch (error) {
    console.log('❌ OpenAI API Error:', error.message);
    return false;
  }
}

// Test ElevenLabs API
async function testElevenLabs() {
  console.log('🔍 Testing ElevenLabs API...');
  try {
    const response = await fetch('https://api.elevenlabs.io/v1/voices', {
      method: 'GET',
      headers: {
        'xi-api-key': process.env.ELEVENLABS_API_KEY,
      },
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ ElevenLabs API Response: Found', data.voices.length, 'voices');
      return true;
    } else {
      console.log('❌ ElevenLabs API Error:', response.status, response.statusText);
      return false;
    }
  } catch (error) {
    console.log('❌ ElevenLabs API Error:', error.message);
    return false;
  }
}

async function runTests() {
  console.log('🚀 Testing WorkoutBuddy API Keys...\n');
  
  const results = await Promise.allSettled([
    testGroq(),
    testOpenAI(),
    testElevenLabs()
  ]);
  
  const successful = results.filter(r => r.status === 'fulfilled' && r.value).length;
  
  console.log(`\n📊 Results: ${successful}/3 APIs working`);
  
  if (successful === 3) {
    console.log('🎉 All APIs are working! Your WorkoutBuddy app should run properly.');
  } else {
    console.log('⚠️  Some APIs are not working. The app may get stuck during initialization.');
  }
}

runTests();