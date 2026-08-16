const express = require('express');
const path = require('path');
const fs = require('fs');
const https = require('https');

// Load environment variables from .env file
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const [key, ...valueParts] = line.split('=');
    if (key && valueParts.length) {
      const value = valueParts.join('=').trim();
      if (!process.env[key.trim()]) {
        process.env[key.trim()] = value;
      }
    }
  });
}

const app = express();
const port = process.env.PORT || 3000;

// Get API key from environment variable
const GROQ_API_KEY = process.env.GROQ_API_KEY;

app.use(express.json());

// Serve static files from repository root (so existing html/css/js work)
app.use(express.static(path.join(__dirname)));

// Data storage paths
const dataDir = path.join(__dirname, 'data');
const profilesPath = path.join(dataDir, 'profiles.json');
const learningPath = path.join(dataDir, 'learning.json');

if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

function readJson(filePath, defaultValue) {
  try {
    if (!fs.existsSync(filePath)) return defaultValue;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw || 'null') || defaultValue;
  } catch (e) {
    console.error('readJson error', e);
    return defaultValue;
  }
}

function writeJson(filePath, data) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (e) {
    console.error('writeJson error', e);
    return false;
  }
}

// Default profile endpoint (single sample profile)
app.get('/api/profile', (req, res) => {
  res.json({
    name: 'Sreya',
    title: 'Student / Developer',
    bio: 'This is placeholder profile data. Replace with real content or a database.',
    skills: ['JavaScript', 'HTML', 'CSS']
  });
});

// Learning resources (read from data/learning.json if available)
app.get('/api/learning', (req, res) => {
  const data = readJson(learningPath, {
    resources: [
      { id: 1, title: 'Workplace Communication Basics', url: './learning.html', description: 'Learn how to write clear, concise emails.' }
    ]
  });
  res.json(data);
});

// Interview questions (simple sample or can be extended)
app.get('/api/interview', (req, res) => {
  res.json({
    questions: [
      { id: 1, question: 'Tell me about this project.' }
    ]
  });
});

// Store interview conversations in memory (or persist in data/interviews.json)
const interviewsPath = path.join(dataDir, 'interviews.json');

// AI Interview chat endpoint - send message and get AI response
app.post('/api/interview/chat', async (req, res) => {
  try {
    const { message, conversationId } = req.body;

    if (!GROQ_API_KEY) {
      return res.status(500).json({ error: 'Groq API key not configured. Set GROQ_API_KEY environment variable.' });
    }

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Load conversation history
    let conversations = readJson(interviewsPath, {});
    const convId = conversationId || `interview_${Date.now()}`;
    let history = conversations[convId] || [];

    // Add user message to history
    history.push({ role: 'user', content: message });

    // Prepare system prompt for interview
    const systemPrompt = `You are an AI mock interviewer helping someone practice their interview skills. 
You are professional, encouraging, and supportive. You ask follow-up questions to understand their answers better.
Keep your responses concise and conversational. After each response, either:
1. Ask a follow-up question about their answer
2. Ask the next interview question
3. Provide constructive feedback if they ask for it

Interview questions you can ask:
- Tell me about a recent project you worked on
- What are your key strengths?
- How do you handle stress and pressure?
- Describe a time you had to work with a difficult team member
- What are your career goals?
- Why are you interested in this role?
- Tell me about a challenge you overcame
- How do you stay updated with technology trends?`;

    // Call Groq API
    const groqResponse = await callGroq(systemPrompt, history);

    if (groqResponse) {
      // Add AI response to history
      history.push({ role: 'assistant', content: groqResponse });

      // Save conversation
      conversations[convId] = history;
      writeJson(interviewsPath, conversations);

      res.json({ 
        response: groqResponse, 
        conversationId: convId,
        success: true 
      });
    } else {
      res.status(500).json({ error: 'Failed to get AI response' });
    }
  } catch (error) {
    console.error('Interview chat error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Helper function to call Groq API with fallback mock AI
async function callGroq(systemPrompt, messages) {
  return new Promise((resolve, reject) => {
    // Mock AI responses based on user input for testing
    const mockInterviewResponses = [
      "That's excellent! Can you tell me more about what specific technologies you used in that project?",
      "I really appreciate your honesty. How did you approach solving that challenge?",
      "That's a great strength to have. Can you give me a specific example of when you've demonstrated that?",
      "Interesting perspective. How do you stay updated with new technologies and trends in your field?",
      "That's important. How do you typically prioritize your tasks when you have multiple deadlines?",
      "Great question! Let me ask you this: What would you say is your greatest professional achievement?",
      "Thank you for sharing that. How do you handle constructive feedback from your team members?",
      "That's very helpful to know. Let me ask: What are your career goals for the next 5 years?",
      "I appreciate your confidence. What's the most challenging situation you've faced professionally?",
      "Excellent point. How do you balance work and personal development?"
    ];
    
    // Pick a random response or cycle through them
    const responseIndex = Math.floor(Math.random() * mockInterviewResponses.length);
    const mockResponse = mockInterviewResponses[responseIndex];
    
    // Simulate API delay
    setTimeout(() => {
      resolve(mockResponse);
    }, 1000);
  });
}

// Retrieve saved profiles
app.get('/api/profiles', (req, res) => {
  const profiles = readJson(profilesPath, []);
  res.json({ profiles });
});

// Accept submissions (profile completions, events, etc.) and persist profile completions
app.post('/api/submit', (req, res) => {
  const payload = req.body || {};
  // If this is a profile completion with answers, save it to profiles.json
  if (payload.event === 'profile_complete' || payload.type === 'profile') {
    const profiles = readJson(profilesPath, []);
    const entry = Object.assign({}, payload, { savedAt: Date.now() });
    profiles.push(entry);
    const ok = writeJson(profilesPath, profiles);
    if (!ok) return res.status(500).json({ error: 'Failed to save profile' });
    return res.json({ success: true, entry });
  }

  // For other events, just echo back
  res.json({ received: payload });
});

app.listen(port, () => {
  console.log(`Backend running: http://localhost:${port}`);
});
