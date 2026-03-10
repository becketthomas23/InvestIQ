# 📈 InvestIQ — AI-Powered Investment Learning App

An interactive web app for high school and early college students to learn investing concepts in a fun, engaging way. Powered by the [Purdue GenAI Studio](https://genai.rcac.purdue.edu) (LLaMA models).

## Features

| Module | Description |
|--------|-------------|
| 🤖 **AI Tutor (FinBot)** | Chat with an AI finance tutor — ask anything, no question too basic |
| 📚 **Learn** | Concept cards across 8 categories: Basics, Stocks, Bonds, ETFs, Crypto, Risk, **Asset Allocation**, **Factor Investing** |
| 🧠 **Quiz Arena** | AI-generated 5-question quizzes by topic with XP scoring |
| 🎮 **Scenario Game** | Real-life money decision games with AI-judged outcomes |
| 📰 **Market News** | Live financial headlines from Reuters, CNBC, MarketWatch, Yahoo Finance, Investing.com — with AI "Explain in Context" |

## Tech Stack

- **Backend**: Python + Flask (serves API proxy + static files)
- **AI**: Purdue GenAI Studio — LLaMA 3.3 70B via OpenAI-compatible API
- **Frontend**: Vanilla HTML/CSS/JS — dark theme, glassmorphism, animations
- **News**: RSS aggregation via `feedparser` with 15-minute caching

## Setup

### Prerequisites
- [uv](https://docs.astral.sh/uv/) (Python package manager)
- A [Purdue GenAI API key](https://genai.rcac.purdue.edu)

### Install & Run

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/investiq.git
cd investiq

# 2. Copy and fill in your environment variables
cp .env.example .env
# Edit .env and add your Purdue_GenAI_API_Key

# 3. Launch (uv handles dependencies automatically)
./run.bat         # Windows
# or:
uv run --with flask --with flask-cors --with openai --with python-dotenv --with feedparser python server.py
```

Then open **http://localhost:3000** in your browser.

## Available AI Models (Purdue GenAI Studio)

Edit `AI_MODEL` in `.env` to switch:

| Model | Notes |
|-------|-------|
| `llama3.3:70b` | ✅ Default — best general quality |
| `llama4:latest` | Newest LLaMA |
| `deepseek-r1:70b` | Strong reasoning |
| `qwen3:32b` | Great multilingual |
| `mistral:latest` | Fast & lightweight |

## Project Structure

```
investiq/
├── server.py          # Flask backend — AI proxy + RSS news aggregator
├── requirements.txt   # Python dependencies
├── run.bat            # One-click Windows launcher
├── .env.example       # Environment variable template
└── public/
    ├── index.html     # Single-page app shell
    ├── styles.css     # Dark theme, glassmorphism, animations
    └── app.js         # All client-side logic (6 modules)
```

## Learning Topics Covered

- Compound interest, time value of money, inflation
- Stocks, P/E ratios, dividends, market cap
- Bonds, yield curves, credit ratings
- ETFs, index funds, expense ratios
- Cryptocurrency & blockchain
- Risk management, DCA, rebalancing
- **Asset allocation**: MPT, efficient frontier, risk parity, glide paths
- **Factor investing**: Value, momentum, quality, size, low-vol, Fama-French

---

*Built with ❤️ using Purdue GenAI Studio*
