# NeuroAdaptAI - Setup Guide

## Running the Application

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure OpenAI API Key (Required for AI Mock Interview)

Before running the application, you need to set your OpenAI API key as an environment variable.

#### On Windows (PowerShell):
```powershell
$env:OPENAI_API_KEY="your-api-key-here"
npm start
```

#### On Windows (Command Prompt):
```cmd
set OPENAI_API_KEY=your-api-key-here
npm start
```

#### On macOS/Linux:
```bash
export OPENAI_API_KEY="your-api-key-here"
npm start
```

### 3. Get Your OpenAI API Key

1. Go to https://platform.openai.com/api-keys
2. Sign in with your OpenAI account (create one if needed)
3. Click "Create new secret key"
4. Copy the key and use it in the steps above

### 4. Access the Application

Once the server is running, open your browser and go to:
```
http://localhost:3000
```

## Features

### AI Mock Interview
- Located at: `/interview.html`
- Real-time AI-powered interview simulation using GPT
- Conversational AI that asks follow-up questions
- Provides constructive feedback

### Learning Modules
- Located at: `/learning.html`
- Clickable course links to external platforms (Coursera, Udemy, LinkedIn Learning, etc.)
- Adaptive learning paths based on user profile
- Tracks completed modules

### User Profiling
- Located at: `/profile.html`
- Cognitive profile assessment
- Personalized recommendations

### Dashboard
- Located at: `/dashboard.html`
- Progress tracking
- Learning analytics

## Troubleshooting

### "OpenAI API key not configured" error
- Make sure you've set the `OPENAI_API_KEY` environment variable
- Restart the server after setting the API key
- Check that your API key is valid and has available credits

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
- `POST /api/interview/chat` - AI interview chat (requires OpenAI API key)
- `POST /api/submit` - Submit profile data
