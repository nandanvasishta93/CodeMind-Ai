# CodeMind AI

> An AI-assisted coding workspace that combines debugging, simulation, code review, mentoring, behavioral insight, and deployment guidance in one application.

CodeMind AI is a React + Vite frontend with a Node.js + Express backend. It is designed to feel like an AI-first developer workspace rather than a simple chat tool or autocomplete utility.

## What Is In The App Right Now

### Core workspace
- Monaco-based code editor
- AI chat panel with streaming responses
- voice input and voice conversation support
- screenshot-to-code extraction workflow
- section-based workspace modes: `Debug`, `Simulate`, `Quality`, `Intelligence`

### Debug features
- AI code analysis
- execution timeline panel
- bug heatmap panel
- intent gap detection
- bug prediction before analysis
- famous bug comparison
- bug obituary generation
- contradiction detection for comments vs code

### Quality and review features
- refactor suggestions
- adversarial test generation
- code mirror for beginner, intermediate, and expert versions
- manual and generated test cases
- adversarial code battle
- multi-agent debate panel
- shadow developer panel with expert comparison
- algorithm analyzer
- code carbon footprint analysis

### Simulation and deploy features
- simulation panel for what-if execution scenarios
- pre-deployment oracle panel
- deploy score dashboard
- rollout guidance
- monitoring checklist
- rollback planning guidance

### Intelligence and mentoring features
- analytics dashboard
- bug DNA and developer profile view
- skill tree and XP system
- interview coach mode
- idea optimizer
- manager summary mode
- emotion / developer mood panel
- galaxy visualization panel

## Main Panels In The UI

The current application exposes these panels directly in the workspace:

### Debug
- Timeline
- Bug Map

### Simulate
- Simulation
- Oracle

### Quality
- Quality
- Mirror
- Testing
- Battle
- Debate
- Shadow
- Algorithm

### Intelligence
- Intelligence
- Skill Tree
- Analytics
- Manager
- Emotion
- Interview
- Idea Optimizer
- Galaxy

## Backend API Features

The backend currently provides these routes:

- `/api/health`
- `/api/analyze`
- `/api/chat`
- `/api/simulate`
- `/api/refactor`
- `/api/mirror`
- `/api/adversarial`
- `/api/test`
- `/api/personas`
- `/api/obituary`
- `/api/famous`
- `/api/contradict`
- `/api/predict`
- `/api/manager`
- `/api/emotion`
- `/api/battle`
- `/api/carbon`
- `/api/interview`
- `/api/translate`
- `/api/algorithm`
- `/api/screenshot`
- `/api/idea`
- `/api/debate`
- `/api/shadow`
- `/api/oracle`

## Current Standout Features

### 1. Multi-agent Debate
Three perspectives can review the same code through different priorities such as security, performance, and maintainability.

### 2. Shadow Developer
The app can generate an expert version of your solution, compare it against yours, and explain the differences.

### 3. Deploy Oracle
Before shipping, the app can estimate deploy risk, score reliability/security/observability, and suggest monitoring and rollback strategies.

### 4. Behavioral Insight
The app tracks debugging history, bug patterns, and skill-oriented progress across sessions in the frontend state and persistence layer.

### 5. Manager Translation
Technical bugs can be translated into plain business language for non-technical stakeholders.

### 6. Idea Optimizer
A rough concept can be expanded into a more complete product plan with uniqueness, feasibility, and implementation guidance.

## Tech Stack

### Frontend
- React
- Vite
- Monaco Editor
- Zustand
- Axios
- Recharts
- Web Speech API
- Web Audio API

### Backend
- Node.js
- Express
- OpenAI-compatible AI client layer
- CORS
- dotenv
- express-rate-limit

## Project Structure
    
```text
CodeMind AI/
|-- backend/
|   |-- package.json
|   |-- src/
|   |   |-- server.js
|   |   |-- middleware/
|   |   |-- routes/
|   |   `-- services/
|-- frontend/
|   |-- package.json
|   |-- vite.config.js
|   `-- src/
|       |-- App.jsx
|       |-- main.jsx
|       |-- index.css
|       |-- components/
|       |-- services/
|       `-- store/
`-- README.md
```

## Running Locally

### Backend

```bash
cd backend
npm install
npm run start
```

Default backend URL:
- `http://localhost:3001`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Default frontend API target:
- `http://localhost:3001/api`

## Environment Variables

```env
AI_PROVIDER=openai
OPENAI_API_KEY=your_openai_key_here
OPENAI_MODEL=gpt-4o
NVIDIA_API_KEY=your_nvidia_key_here
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_TEXT_MODEL=qwen/qwen3-coder-480b-a35b-instruct
PORT=3001
CORS_ORIGINS=http://localhost:5173,http://localhost:5174,http://localhost:3000
```

If no valid API key is present, many features still work in demo-oriented mode.

Important note:
- `whisper-large-v3` is a speech-to-text model, not the text-generation model used for analysis/chat/refactor routes.
- For a full NVIDIA-backed setup, keep a separate NVIDIA text model configured for the main AI features.

## Current Status

The application currently compiles successfully and the major backend feature routes respond correctly in smoke tests. The project already behaves like an AI-powered coding workspace, though some advanced experiences can still be expanded further.
