require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { OpenAI } = require('openai');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// OpenAI-compatible client pointed at Purdue GenAI Studio
const openai = new OpenAI({
  apiKey: process.env.Purdue_GenAI_API_Key,
  baseURL: process.env.PURDUE_API_BASE || 'https://genai.rcac.purdue.edu/api',
});

const MODEL = process.env.AI_MODEL || 'meta-llama/llama-3.1-70b-instruct';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ─── AI Chat Proxy ───────────────────────────────────────────────────────────
app.post('/api/chat', async (req, res) => {
  const { messages, systemPrompt } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'messages array is required' });
  }

  const fullMessages = systemPrompt
    ? [{ role: 'system', content: systemPrompt }, ...messages]
    : messages;

  try {
    const completion = await openai.chat.completions.create({
      model: MODEL,
      messages: fullMessages,
      max_tokens: 1200,
      temperature: 0.75,
    });

    const reply = completion.choices[0]?.message?.content || '';
    res.json({ reply });
  } catch (err) {
    console.error('Purdue GenAI API error:', err.message);
    res.status(500).json({
      error: 'AI request failed',
      detail: err.message,
    });
  }
});

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', model: MODEL });
});

// ─── Serve Frontend ───────────────────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n🚀 InvestIQ running at http://localhost:${PORT}`);
  console.log(`   Model: ${MODEL}`);
  console.log(`   API:   ${process.env.PURDUE_API_BASE}\n`);
});
