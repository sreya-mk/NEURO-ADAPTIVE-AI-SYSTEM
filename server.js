const express = require('express');
const path = require('path');
const fs = require('fs');
const https = require('https');
const crypto = require('crypto');
const { promisify } = require('util');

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

// Redirect root to auth/login page first
app.get('/', (req, res) => {
  res.redirect('/auth.html');
});

// Serve static files from repository root (so existing html/css/js work)
app.use(express.static(path.join(__dirname)));

// Data storage paths
const dataDir = path.join(__dirname, 'data');
const profilesPath = path.join(dataDir, 'profiles.json');
const learningPath = path.join(dataDir, 'learning.json');
const usersPath = path.join(dataDir, 'users.json');
const sessionsPath = path.join(dataDir, 'sessions.json');
const scryptAsync = promisify(crypto.scrypt);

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

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = await scryptAsync(password, salt, 64);
  return `${salt}:${derivedKey.toString('hex')}`;
}

async function verifyPassword(password, storedHash) {
  const [salt, key] = String(storedHash).split(':');
  if (!salt || !key) return false;
  const derivedKey = await scryptAsync(password, salt, 64);
  const storedKey = Buffer.from(key, 'hex');
  return storedKey.length === derivedKey.length && crypto.timingSafeEqual(storedKey, derivedKey);
}

function getAuthUser(req) {
  const header = req.get('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const sessions = readJson(sessionsPath, {});
  const userId = token && sessions[token];
  if (!userId) return null;
  const users = readJson(usersPath, {});
  return users[userId] || null;
}

function requireAuth(req, res, next) {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Login required' });
  req.user = user;
  next();
}

app.post('/api/auth/register', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const name = String(req.body?.name || '').trim();
    if (!name || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8) {
      return res.status(400).json({ error: 'Name, valid email, and password of at least 8 characters are required' });
    }
    const users = readJson(usersPath, {});
    if (Object.values(users).some(user => user.email === email)) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    const id = `user_${crypto.randomUUID()}`;
    const initialCognitiveStats = {
      workingMemory: 70,
      patternRecognition: 75,
      processingSpeed: 72,
      focusAttention: 80,
      problemSolving: 74
    };
    users[id] = {
      id,
      name,
      email,
      passwordHash: await hashPassword(password),
      createdAt: Date.now(),
      cognitiveStats: initialCognitiveStats,
      portfolio: {
        headline: 'NeuroAdaptAI Member & Learner',
        about: 'Passionate about continuous learning, cognitive growth, and developing real-world skills.',
        location: '',
        website: '',
        github: '',
        linkedin: '',
        skills: [
          { name: 'Problem Solving', level: 'Intermediate' },
          { name: 'Pattern Recognition', level: 'Advanced' },
          { name: 'Communication', level: 'Intermediate' }
        ],
        projects: [
          {
            title: 'Cognitive Growth Journey',
            description: 'Participated in real-time neuro-adaptive cognitive assessments and interactive puzzle solving.',
            url: '',
            github: '',
            tags: ['Cognitive Analysis', 'NeuroAdaptAI', 'Problem Solving']
          }
        ],
        badges: ['Early Explorer', 'Puzzle Solver']
      },
      puzzleResults: []
    };
    if (!writeJson(usersPath, users)) return res.status(500).json({ error: 'Could not create account' });
    res.status(201).json({ success: true, user: { id, name, email } });
  } catch (error) {
    res.status(500).json({ error: 'Could not create account' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const users = readJson(usersPath, {});
    const user = Object.values(users).find(candidate => candidate.email === email);
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Email or password is incorrect' });
    }
    const token = crypto.randomBytes(32).toString('hex');
    const sessions = readJson(sessionsPath, {});
    sessions[token] = user.id;
    writeJson(sessionsPath, sessions);
    res.json({ 
      success: true, 
      token, 
      user: { 
        id: user.id, 
        name: user.name, 
        email: user.email,
        headline: user.portfolio?.headline || '',
        cognitiveStats: user.cognitiveStats || {}
      } 
    });
  } catch (error) {
    res.status(500).json({ error: 'Could not log in' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  const token = (req.get('Authorization') || '').replace(/^Bearer\s+/, '');
  const sessions = readJson(sessionsPath, {});
  delete sessions[token];
  writeJson(sessionsPath, sessions);
  res.json({ success: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ 
    user: { 
      id: req.user.id, 
      name: req.user.name, 
      email: req.user.email,
      createdAt: req.user.createdAt,
      cognitiveStats: req.user.cognitiveStats || {
        workingMemory: 70,
        patternRecognition: 75,
        processingSpeed: 72,
        focusAttention: 80,
        problemSolving: 74
      },
      portfolio: req.user.portfolio || {},
      puzzleResults: req.user.puzzleResults || []
    } 
  });
});

// List all registered users (public community directory)
app.get('/api/users', (req, res) => {
  const users = readJson(usersPath, {});
  const userList = Object.values(users).map(u => ({
    id: u.id,
    name: u.name,
    headline: u.portfolio?.headline || 'NeuroAdaptAI Member',
    about: u.portfolio?.about || '',
    skills: u.portfolio?.skills || [],
    badges: u.portfolio?.badges || [],
    cognitiveStats: u.cognitiveStats || {},
    puzzleCount: (u.puzzleResults || []).length,
    joinedAt: u.createdAt
  }));
  res.json({ users: userList });
});

// Get portfolio (current user or by ID)
app.get('/api/portfolio/:id?', (req, res) => {
  const targetId = req.params.id;
  const users = readJson(usersPath, {});
  
  if (targetId) {
    const user = users[targetId];
    if (!user) return res.status(404).json({ error: 'User portfolio not found' });
    return res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        joinedAt: user.createdAt
      },
      portfolio: user.portfolio || {},
      cognitiveStats: user.cognitiveStats || {},
      puzzleResults: (user.puzzleResults || []).slice(-10),
      isOwner: false
    });
  }

  // If no ID specified, require auth to view own portfolio
  const authUser = getAuthUser(req);
  if (!authUser) return res.status(401).json({ error: 'Login required or provide user ID' });

  res.json({
    user: {
      id: authUser.id,
      name: authUser.name,
      email: authUser.email,
      joinedAt: authUser.createdAt
    },
    portfolio: authUser.portfolio || {},
    cognitiveStats: authUser.cognitiveStats || {
      workingMemory: 70,
      patternRecognition: 75,
      processingSpeed: 72,
      focusAttention: 80,
      problemSolving: 74
    },
    puzzleResults: authUser.puzzleResults || [],
    isOwner: true
  });
});

// Update portfolio
app.put('/api/portfolio', requireAuth, (req, res) => {
  const users = readJson(usersPath, {});
  const p = req.body?.portfolio || {};
  const current = users[req.user.id].portfolio || {};

  users[req.user.id].portfolio = {
    headline: typeof p.headline === 'string' ? p.headline.slice(0, 150) : current.headline || '',
    about: typeof p.about === 'string' ? p.about.slice(0, 2000) : current.about || '',
    location: typeof p.location === 'string' ? p.location.slice(0, 100) : current.location || '',
    website: typeof p.website === 'string' ? p.website.slice(0, 250) : current.website || '',
    github: typeof p.github === 'string' ? p.github.slice(0, 250) : current.github || '',
    linkedin: typeof p.linkedin === 'string' ? p.linkedin.slice(0, 250) : current.linkedin || '',
    skills: Array.isArray(p.skills) ? p.skills.slice(0, 30) : (current.skills || []),
    projects: Array.isArray(p.projects) ? p.projects.slice(0, 20) : (current.projects || []),
    badges: Array.isArray(p.badges) ? p.badges : (current.badges || ['Explorer'])
  };

  if (!writeJson(usersPath, users)) return res.status(500).json({ error: 'Could not save portfolio' });
  res.json({ success: true, portfolio: users[req.user.id].portfolio });
});

// Puzzle Challenges Bank
app.get('/api/puzzle/challenges', (req, res) => {
  const challenges = {
    patterns: [
      {
        id: 'pat-1',
        title: 'Number & Shape Matrix',
        category: 'Pattern Recognition',
        instruction: 'Identify the next symbol or number in the sequence.',
        sequence: ['2', '4', '8', '16', '?'],
        options: ['24', '30', '32', '64'],
        correctIndex: 2,
        explanation: 'Each number doubles the previous number (2 * 2 = 4, 4 * 2 = 8, 8 * 2 = 16, 16 * 2 = 32).'
      },
      {
        id: 'pat-2',
        title: 'Geometric Transformation',
        category: 'Pattern Recognition',
        instruction: 'Find the missing geometric progression.',
        sequence: ['▲ (3 sides)', '■ (4 sides)', '⬟ (5 sides)', '?'],
        options: ['⬢ (6 sides)', '● (0 sides)', '◆ (4 sides)', '★ (10 sides)'],
        correctIndex: 0,
        explanation: 'The number of polygon vertices increments by +1 in each step (Triangle -> Square -> Pentagon -> Hexagon).'
      },
      {
        id: 'pat-3',
        title: 'Fibonacci Alternate',
        category: 'Pattern Recognition',
        instruction: 'Determine the missing element.',
        sequence: ['1', '1', '2', '3', '5', '8', '?'],
        options: ['11', '12', '13', '15'],
        correctIndex: 2,
        explanation: 'Fibonacci sequence: each number is the sum of the two preceding numbers (5 + 8 = 13).'
      }
    ],
    stroop: [
      { word: 'RED', color: '#3b82f6', colorName: 'BLUE', match: false },
      { word: 'GREEN', color: '#10b981', colorName: 'GREEN', match: true },
      { word: 'YELLOW', color: '#ef4444', colorName: 'RED', match: false },
      { word: 'PURPLE', color: '#8b5cf6', colorName: 'PURPLE', match: true },
      { word: 'BLUE', color: '#f59e0b', colorName: 'YELLOW', match: false },
      { word: 'ORANGE', color: '#f97316', colorName: 'ORANGE', match: true }
    ],
    logic: [
      {
        id: 'log-1',
        title: 'Logic Flow & Circuit Gate',
        question: 'If (A AND B) is TRUE, and (NOT C) is TRUE, what must be the state of C?',
        options: ['TRUE', 'FALSE', 'Indeterminate', 'Same as A'],
        correctIndex: 1,
        explanation: 'If NOT C is TRUE, then C must be FALSE.'
      },
      {
        id: 'log-2',
        title: 'Algorithmic Optimization',
        question: 'If a worker sorts 10 packages in 5 minutes, how many workers are needed to sort 60 packages in 10 minutes?',
        options: ['2', '3', '4', '6'],
        correctIndex: 1,
        explanation: '1 worker sorts 2 packages/min. In 10 min, 1 worker sorts 20 packages. To sort 60 packages in 10 min: 60 / 20 = 3 workers.'
      }
    ]
  };
  res.json({ challenges });
});

// Record Puzzle Result and recalculate cognitive traits
app.post('/api/puzzle/result', (req, res) => {
  const authUser = getAuthUser(req);
  const { category, puzzleId, correct, score, responseTimeMs, round } = req.body || {};

  const record = {
    category: category || 'Pattern Recognition',
    puzzleId: puzzleId || 'custom',
    correct: Boolean(correct),
    score: Number(score) || (correct ? 100 : 0),
    responseTimeMs: Math.max(0, Number(responseTimeMs) || 0),
    round: Number(round) || 1,
    completedAt: Date.now()
  };

  if (authUser) {
    const users = readJson(usersPath, {});
    const user = users[authUser.id];
    user.puzzleResults = user.puzzleResults || [];
    user.puzzleResults.push(record);
    if (user.puzzleResults.length > 50) user.puzzleResults = user.puzzleResults.slice(-50);

    // Dynamic Cognitive Stats update based on performance
    const stats = user.cognitiveStats || {
      workingMemory: 70,
      patternRecognition: 75,
      processingSpeed: 72,
      focusAttention: 80,
      problemSolving: 74
    };

    const delta = correct ? 2 : -1;
    if (category === 'Pattern Recognition' || category === 'patterns') {
      stats.patternRecognition = Math.min(99, Math.max(40, stats.patternRecognition + delta));
      stats.problemSolving = Math.min(99, Math.max(40, stats.problemSolving + (correct ? 1 : 0)));
    } else if (category === 'Memory Matrix' || category === 'memory') {
      stats.workingMemory = Math.min(99, Math.max(40, stats.workingMemory + (correct ? 3 : -1)));
    } else if (category === 'Stroop Focus' || category === 'stroop') {
      stats.focusAttention = Math.min(99, Math.max(40, stats.focusAttention + delta));
      if (responseTimeMs > 0 && responseTimeMs < 1200) {
        stats.processingSpeed = Math.min(99, stats.processingSpeed + 1);
      }
    } else if (category === 'Focus Practice') {
      stats.focusAttention = Math.min(99, Math.max(40, stats.focusAttention + delta));
    } else {
      stats.problemSolving = Math.min(99, Math.max(40, stats.problemSolving + delta));
    }

    user.cognitiveStats = stats;
    writeJson(usersPath, users);

    return res.json({ success: true, result: record, cognitiveStats: stats });
  }

  // If not logged in, return calculated mock stats for immediate feedback
  res.json({
    success: true,
    result: record,
    guest: true,
    message: 'Result computed. Log in or create an account to permanently track your cognitive progress!'
  });
});

// Current user's profile summary
app.get('/api/profile', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Login required' });
  res.json({
    name: user.name,
    title: user.portfolio?.headline || 'NeuroAdaptAI Member & Learner',
    bio: user.portfolio?.about || '',
    skills: (user.portfolio?.skills || []).map(skill => typeof skill === 'string' ? skill : skill.name).filter(Boolean)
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
app.post('/api/interview/chat', requireAuth, async (req, res) => {
  try {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const { conversationId } = req.body;
    const roleLabels = {
      'software-engineer': 'Software Engineer',
      'product-manager': 'Product Manager',
      'data-analyst': 'Data Analyst',
      'ux-designer': 'UX Designer',
      'customer-success': 'Customer Success',
      teacher: 'Teacher / Educator',
      tutor: 'Tutor / Learning Support',
      librarian: 'Library Assistant',
      'admin-coordinator': 'Administrative Coordinator',
      'writer-editor': 'Writer / Editor',
      'research-assistant': 'Research Assistant',
      'qa-tester': 'Quality Assurance Tester'
    };
    const role = roleLabels[req.body?.role] || 'general';
    const openingPrompt = typeof req.body?.openingPrompt === 'string'
      ? req.body.openingPrompt.trim().slice(0, 500)
      : '';

    if (!GROQ_API_KEY) {
      return res.status(500).json({ error: 'Groq API key not configured. Set GROQ_API_KEY environment variable.' });
    }

    if (!message || message.length > 4000) {
      return res.status(400).json({ error: 'Message is required and must be 4000 characters or fewer' });
    }

    // Load conversation history
    let conversations = readJson(interviewsPath, {});
    const convId = String(conversationId || crypto.randomUUID()).slice(0, 100);
    const storageKey = `${req.user.id}:${convId}`;
    let history = Array.isArray(conversations[storageKey]) ? conversations[storageKey] : [];
    const latestQuestion = [...history].reverse().find(entry => entry.role === 'assistant')?.content
      || openingPrompt
      || 'Tell me about your experience and approach.';

    if (history.length === 0 && openingPrompt) {
      history.push({ role: 'assistant', content: openingPrompt });
    }

    // Add user message to history
    history.push({ role: 'user', content: message });

    // Prepare system prompt for interview
    const systemPrompt = `You are a supportive mock interviewer and interview coach for a ${role} role.
Respond to the candidate's latest answer, not with a generic interview script or a new unrelated question. The latest candidate message includes the exact question they were answering and their answer. In your first sentence, refer to one specific fact or detail from that answer so it is clear you heard them. Give one useful observation grounded in that answer, then ask at most one follow-up that explores a detail they mentioned or fills a gap in that answer.
Never invent experience, results, or skills for the candidate. If the answer is vague, ask for a concrete example. If it has an example but no result, ask about the impact of that specific example. If the candidate asks you a direct question, answer it directly before returning to practice. If they request a sample answer, provide a clearly labeled example they can adapt rather than presenting it as their own experience.
Keep each reply to 2-4 conversational sentences. Be encouraging and constructive, not evaluative or judgmental.`;

    // Call Groq API
    const modelHistory = history.map(entry => ({ ...entry }));
    modelHistory[modelHistory.length - 1].content = `Interview question: ${latestQuestion}\nCandidate's answer: ${message}`;
    const groqResponse = await callGroq(systemPrompt, modelHistory);

    if (groqResponse) {
      // Add AI response to history
      history.push({ role: 'assistant', content: groqResponse });

      // Save conversation
      conversations[storageKey] = history;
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

// Call Groq's OpenAI-compatible chat completions endpoint.
async function callGroq(systemPrompt, messages) {
  return new Promise((resolve, reject) => {
    const requestBody = JSON.stringify({
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.slice(-12)
      ],
      temperature: 0.6,
      max_tokens: 300
    });
    const request = https.request({
      hostname: 'api.groq.com',
      path: '/openai/v1/chat/completions',
      method: 'POST',
      headers: {
        Authorization: `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(requestBody)
      }
    }, response => {
      let responseBody = '';
      response.setEncoding('utf8');
      response.on('data', chunk => { responseBody += chunk; });
      response.on('end', () => {
        if (response.statusCode < 200 || response.statusCode >= 300) {
          return reject(new Error(`Groq request failed with status ${response.statusCode}`));
        }
        try {
          const payload = JSON.parse(responseBody);
          const content = payload.choices?.[0]?.message?.content;
          if (typeof content !== 'string' || !content.trim()) {
            return reject(new Error('Groq returned an empty response'));
          }
          resolve(content.trim());
        } catch (error) {
          reject(new Error('Groq returned an invalid response'));
        }
      });
    });
    request.setTimeout(20000, () => request.destroy(new Error('Groq request timed out')));
    request.on('error', reject);
    request.end(requestBody);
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
  // Profile answers belong to the signed-in account, not a shared profile log.
  if (payload.event === 'profile_complete' || payload.type === 'profile') {
    const user = getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Sign in to save your assessment' });
    const users = readJson(usersPath, {});
    const account = users[user.id];
    if (!account) return res.status(401).json({ error: 'Account not found' });
    account.profileAssessments = account.profileAssessments || [];
    const entry = { ...payload, savedAt: Date.now() };
    account.profileAssessments.push(entry);
    account.profileAssessments = account.profileAssessments.slice(-20);
    if (!writeJson(usersPath, users)) return res.status(500).json({ error: 'Failed to save assessment' });
    return res.json({ success: true, entry });
  }

  // For other events, just echo back
  res.json({ received: payload });
});

app.listen(port, () => {
  console.log(`Backend running: http://localhost:${port}`);
});
