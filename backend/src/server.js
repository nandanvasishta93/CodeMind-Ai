require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const rateLimit = require('express-rate-limit');
const analyzeRoute = require('./routes/analyze');
const chatRoute = require('./routes/chat');
const simulateRoute = require('./routes/simulate');
const refactorRoute = require('./routes/refactor');
const mirrorRoute = require('./routes/mirror');
const adversarialRoute = require('./routes/adversarial');
const testRoute = require('./routes/test');
const personasRoute = require('./routes/personas');
const obituaryRoute = require('./routes/obituary');
const famousRoute = require('./routes/famous');
const contradictRoute = require('./routes/contradict');
const predictRoute = require('./routes/predict');
const managerRoute = require('./routes/manager');
const emotionRoute = require('./routes/emotion');
const battleRoute = require('./routes/battle');
const carbonRoute = require('./routes/carbon');
const interviewRoute = require('./routes/interview');
const translateRoute = require('./routes/translate');
const algorithmRoute = require('./routes/algorithm');
const screenshotRoute = require('./routes/screenshot');
const ideaRoute = require('./routes/idea');
const debateRoute = require('./routes/debate');
const shadowRoute = require('./routes/shadow');
const oracleRoute = require('./routes/oracle');
const errorHandler = require('./middleware/errorHandler');
const { resolveProviderConfig, isDemo } = require('./services/openai');

const app = express();
const PORT = process.env.PORT || 3001;

const CORS_ORIGINS = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map((origin) => origin.trim())
  : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:3000'];

app.use(cors({ origin: CORS_ORIGINS, credentials: true }));
app.use(express.json({ limit: '2mb' }));

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please slow down.' }
});
app.use('/api', limiter);

app.use('/api/analyze', analyzeRoute);
app.use('/api/chat', chatRoute);
app.use('/api/simulate', simulateRoute);
app.use('/api/refactor', refactorRoute);
app.use('/api/mirror', mirrorRoute);
app.use('/api/adversarial', adversarialRoute);
app.use('/api/test', testRoute);
app.use('/api/personas', personasRoute);
app.use('/api/obituary', obituaryRoute);
app.use('/api/famous', famousRoute);
app.use('/api/contradict', contradictRoute);
app.use('/api/predict', predictRoute);
app.use('/api/manager', managerRoute);
app.use('/api/emotion', emotionRoute);
app.use('/api/battle', battleRoute);
app.use('/api/carbon', carbonRoute);
app.use('/api/interview', interviewRoute);
app.use('/api/translate', translateRoute);
app.use('/api/algorithm', algorithmRoute);
app.use('/api/screenshot', screenshotRoute);
app.use('/api/idea', ideaRoute);
app.use('/api/debate', debateRoute);
app.use('/api/shadow', shadowRoute);
app.use('/api/oracle', oracleRoute);

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

app.use(errorHandler);

function checkExistingServer(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/api/health`, (res) => {
      resolve(res.statusCode >= 200 && res.statusCode < 500);
      res.resume();
    });

    req.on('error', () => resolve(false));
    req.setTimeout(1500, () => {
      req.destroy();
      resolve(false);
    });
  });
}

const server = app.listen(PORT, () => {
  const aiConfig = resolveProviderConfig();
  console.log(`CodeMind AI Backend running on http://localhost:${PORT}`);
  console.log(`AI provider: ${aiConfig.provider} (${aiConfig.model})`);
  if (isDemo()) {
    console.log('No active AI provider key detected - running in DEMO mode');
  }
});

server.on('error', async (error) => {
  if (error.code !== 'EADDRINUSE') {
    throw error;
  }

  const alreadyRunning = await checkExistingServer(PORT);
  if (alreadyRunning) {
    console.log(`CodeMind AI Backend is already running on http://localhost:${PORT}`);
    process.exit(0);
  }

  console.error(`Port ${PORT} is already in use by another process.`);
  process.exit(1);
});
