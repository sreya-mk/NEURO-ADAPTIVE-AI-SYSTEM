# NeuroAdaptAI - Setup Guide

## Running the Application

### 1. Install Dependencies
```bash
npm install
```

### 2. Optional: Enable Groq-Powered Interview Follow-Ups

The interview practice screen works without an API key. Without one, it uses local role-based prompts and a transparent practice rubric. To enable generated follow-up questions, set a Groq API key before starting the server.

#### On Windows (PowerShell):
```powershell
$env:GROQ_API_KEY="your-api-key-here"
npm start
```

#### On Windows (Command Prompt):
```cmd
set GROQ_API_KEY=your-api-key-here
npm start
```

#### On macOS/Linux:
```bash
export GROQ_API_KEY="your-api-key-here"
npm start
```

### 3. Get a Groq API Key

1. Go to https://console.groq.com/keys
2. Sign in or create a Groq account.
3. Create a key and keep it private.
4. Set `GROQ_API_KEY` using one of the commands above.

### 4. Access the Application

Once the server is running, open your browser and go to:
```
http://localhost:3000
```

## Features

### AI Mock Interview
- Located at: `/interview.html`
- Role-based practice prompts and a local answer-structure rubric
- Optional generated follow-up questions when `GROQ_API_KEY` is configured
- Interview score is practice feedback, not a hiring or clinical assessment

### Learning Modules
- Located at: `/learning.html`
- Clickable course links to external platforms (Coursera, Udemy, LinkedIn Learning, etc.)
- User-controlled topic focus, weekly target, and study-block length
- Tracks completion and displays the next recommended module

### User Profiling
- Located at: `/profile.html`
- Cognitive profile assessment
- Personalized recommendations

### Dashboard
- Located at: `/dashboard.html`
- Learning completion, weekly activity, interview practice score, and cognitive profile
- Activity is stored in the browser for the current account on this device

### Prototype scope
- Cognitive profile scores are practice indicators, not clinical findings or employment predictions.
- The interview feedback rubric is deterministic and should not be represented as a validated AI score.
- The bundled training artifacts are not used by the live website.

## Troubleshooting

### AI follow-ups are unavailable
- Confirm that `GROQ_API_KEY` is set in the same terminal that starts the server.
- Restart the server after setting the API key
- Check that the key is valid and the provider account can make requests. Local interview practice still works without this key.

### Courses not opening
- Click "Start Course" button to open courses in a new tab
- All courses link to external platforms (Coursera, Udemy, etc.)

## File Structure
```
├── server.js           # Express backend with API endpoints
├── interview.html      # AI mock interview page
├── learning.html       # Learning modules page
├── profile.html        # User profiling page
├── dashboard.html      # Dashboard
├── index.html          # Home page
├── js/
│   └── main.js        # Frontend JavaScript
├── css/
│   └── style.css      # Styling
└── data/
    ├── learning.json   # Course data
    └── profiles.json   # User profile data
```

## API Endpoints

- `GET /api/profile` - Get user profile
- `GET /api/learning` - Get learning resources
- `GET /api/interview` - Get interview questions
- `POST /api/interview/chat` - optional generated interview follow-up (requires Groq API key)
- `POST /api/submit` - Submit profile data
