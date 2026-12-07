# NeuroAdaptAI

NeuroAdaptAI is a workplace-skills practice prototype. It brings together learning preferences, cognitive exercises, interview practice, a portfolio, and a progress dashboard in one accessible web app.

## Run locally

```powershell
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). The server redirects to the sign-in page. Use the demo account shown on that page or create an account.

AI-generated interview follow-ups are optional. Set `GROQ_API_KEY` before starting the server to enable them. Local practice prompts and the answer feedback rubric work without a key. See [SETUP.md](SETUP.md) for platform-specific commands.

## Product areas

- **Learning plan:** Select a focus area, weekly module target, and preferred study-block length. Course completion and recommendations update as the user works through the catalog. In-app lessons present one short step at a time with examples, practice prompts, progress, and read-aloud; global reading preferences apply to the lesson text.
- **Progress dashboard:** Summarizes completed modules, weekly activity, interview practice scores, and the saved cognitive profile.
- **Practice activities:** Choose among pattern, memory, Stroop, logic, and an untimed Focus Lab with visual search, category sorting, and sequence recall at adjustable round sizes. Focus Lab allows retries without scoring a first miss as a failure. Assessment progress can be resumed on the same device or explicitly discarded.
- **Interview practice:** Offers role-based prompts, saved practice history, and feedback on answer structure. Generated follow-ups require the optional Groq integration.
- **Portfolio:** Edit a profile, showcase projects and skills, and view assessment history.
- **Accessibility controls:** Adjust text size, contrast, dyslexia-friendly font, line and word spacing, motion, and read-aloud preferences. A movable reading guide, low-distraction focus view, and 15-minute focus/5-minute break timer provide optional reading and pacing support. Settings persist across pages; the menu supports keyboard navigation.

## Technology

- Node.js and Express serve the static web app and JSON API.
- HTML, CSS, and vanilla JavaScript power the interface.
- JSON files store account and application records; browser local storage holds learning preferences and practice progress for each account on that device.
- Chart.js visualizes profile and learning activity.

## Important scope notes

This is a learning and interview-practice prototype, not a clinical assessment, hiring tool, or validated employability predictor. Interview answer scores use a transparent deterministic rubric. The bundled training artifacts are not connected to live inference. Do not present the prototype scores as validated model output.

## Key files

- `server.js` - Express app and API routes
- `dashboard.html`, `learning.html`, `profile.html`, `puzzle.html`, `interview.html`, `portfolio.html` - user-facing areas
- `js/` - browser behavior
- `data/` - catalog and JSON application data
- `training/` - offline experiment scripts and notes