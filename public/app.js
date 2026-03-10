/* ═══════════════════════════════════════════════════════════════
   InvestIQ — app.js
   Client-side logic for all 5 modules
   v2: Added Asset Allocation + Factor Investing
═══════════════════════════════════════════════════════════════ */

// ── State ──────────────────────────────────────────────────────
const state = {
  xp: parseInt(localStorage.getItem('iq_xp') || '0'),
  quizzesCompleted: parseInt(localStorage.getItem('iq_quizzes') || '0'),
  streak: parseInt(localStorage.getItem('iq_streak') || '0'),
  chatHistory: [],
  quizQuestions: [],
  quizIndex: 0,
  quizScore: 0,
  scenarioIndex: 0,
  scenarioStep: 0,
  scenarioCorrect: 0,
  scenarioSteps: [],
};

// ── Helpers ────────────────────────────────────────────────────
function saveState() {
  localStorage.setItem('iq_xp', state.xp);
  localStorage.setItem('iq_quizzes', state.quizzesCompleted);
  localStorage.setItem('iq_streak', state.streak);
}

function addXP(amount) {
  state.xp += amount;
  saveState();
  updateSidebarStats();
}

function updateSidebarStats() {
  document.getElementById('xp-count').textContent = state.xp;
  document.getElementById('stat-quizzes').textContent = state.quizzesCompleted;
  document.getElementById('stat-streak').textContent = state.streak;
  const pct = Math.min((state.xp % 200) / 200 * 100, 100);
  document.getElementById('xp-bar-fill').style.width = `${pct}%`;
}

async function callAI(messages, systemPrompt = '') {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, systemPrompt }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'AI request failed');
  }
  const data = await res.json();
  return data.reply;
}

// Convert markdown-ish text to safe HTML
function formatAIText(text) {
  return text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h3>$1</h3>')
    .replace(/^# (.+)$/gm, '<h3>$1</h3>')
    .replace(/^\- (.+)$/gm, '• $1')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>');
}

// ── Navigation ─────────────────────────────────────────────────
function navigate(section) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const target = document.getElementById(`section-${section}`);
  const navItem = document.getElementById(`nav-${section}`);
  if (target) target.classList.add('active');
  if (navItem) navItem.classList.add('active');

  if (section === 'dashboard') initDashboard();
  if (section === 'news' && typeof loadNews === 'function' && _allArticles.length === 0) loadNews();
}

// ── Nav click listeners ────────────────────────────────────────
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', () => navigate(item.dataset.section));
  item.addEventListener('keydown', e => { if (e.key === 'Enter') navigate(item.dataset.section); });
});

// Dashboard module cards
document.querySelectorAll('.module-card').forEach(card => {
  card.addEventListener('click', () => navigate(card.dataset.target));
  card.addEventListener('keydown', e => { if (e.key === 'Enter') navigate(card.dataset.target); });
});

// ═══════════════════════════════════════════════════════════════
// MODULE 1: DASHBOARD
// ═══════════════════════════════════════════════════════════════
const funFacts = [
  "If you invested $1 in the S&P 500 in 1928, you'd have over $600 today — just by doing nothing! 🚀",
  "Warren Buffett earned 99% of his wealth after his 50th birthday — thanks to compound interest! 🧓",
  "The New York Stock Exchange was founded in 1792 under a buttonwood tree on Wall Street. 🌳",
  "Apple became the first company to reach a $3 trillion market cap in 2023. 🍎",
  "If you saved just $5 a day starting at age 18 and invested it, you could have over $1 million by 65. 💰",
  "The term 'bull market' likely comes from how a bull attacks — thrusting its horns upward. 🐂",
  "Index funds often outperform 90% of actively managed funds over 15 years. 📊",
  "A 7% annual return doubles your money roughly every 10 years (Rule of 72). ✌️",
  "Coca-Cola has paid a dividend every year since 1893 — over 130 consecutive years! 🥤",
  "The stock market has historically recovered from every single crash in history. 💪",
  "Harry Markowitz won a Nobel Prize in 1990 for showing that combining assets reduces risk — this is Modern Portfolio Theory! 🏆",
  "The Value factor has outperformed the market by ~4% per year over decades, according to Nobel laureate Eugene Fama. 📉→📈",
  "Momentum — the idea that recent winners keep winning — is one of the most robust factors across 40+ countries and 200 years of data. ⚡",
  "A 60/40 stock-bond portfolio only lost money in 3 of the past 50 calendar years. 🛡️",
  "The Fama-French Three-Factor Model, published in 1992, revolutionized how we think about portfolio returns. 🧪",
  "Risk Parity funds like Bridgewater's All Weather allocate by risk contribution, not dollars — stocks contribute the most volatility! ⚖️",
];

function initDashboard() {
  showRandomFact();
}

function showRandomFact() {
  const el = document.getElementById('fun-fact-text');
  el.style.opacity = '0';
  setTimeout(() => {
    el.textContent = funFacts[Math.floor(Math.random() * funFacts.length)];
    el.style.transition = 'opacity 0.4s ease';
    el.style.opacity = '1';
  }, 200);
}

document.getElementById('btn-new-fact').addEventListener('click', showRandomFact);

// Quick concept chips → open overlay
document.querySelectorAll('.quick-concept-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    openConceptOverlay(chip.dataset.concept);
  });
});

// ═══════════════════════════════════════════════════════════════
// MODULE 2: AI TUTOR CHAT
// ═══════════════════════════════════════════════════════════════
const TUTOR_SYSTEM = `You are FinBot, a friendly and enthusiastic financial education tutor for high school and early college students. 
Your job is to explain investing concepts in a simple, engaging, and fun way.
Rules:
- Use simple language — avoid heavy jargon. If you use a technical term, define it immediately.
- Use analogies and real-world examples to make concepts click.
- Be encouraging and positive. Investing can be daunting — make it approachable!
- Keep responses concise but complete (2-4 paragraphs max unless asked for more).
- Use bullet points or numbered lists when listing things.
- Format important terms with **bold** for emphasis.
- Occasionally add a related tip or fun fact at the end.
- Never give personalized financial "advice" — instead say "students typically learn that..." or "many experts suggest..."`;

const chatMessages = document.getElementById('chat-messages');
const chatInput = document.getElementById('chat-input');
const btnSend = document.getElementById('btn-send');

function addMessage(role, content, isTyping = false) {
  const wrap = document.createElement('div');
  wrap.classList.add('chat-bubble', role === 'user' ? 'user-bubble' : 'bot-bubble');

  const avatar = document.createElement('div');
  avatar.classList.add('bubble-avatar');
  avatar.textContent = role === 'user' ? '👤' : '🤖';

  const bubble = document.createElement('div');
  bubble.classList.add('bubble-content');

  if (isTyping) {
    bubble.innerHTML = '<div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div>';
    wrap.id = 'typing-bubble';
  } else {
    bubble.innerHTML = `<p>${formatAIText(content)}</p>`;
  }

  wrap.appendChild(avatar);
  wrap.appendChild(bubble);
  chatMessages.appendChild(wrap);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return wrap;
}

async function sendChatMessage(text) {
  if (!text.trim()) return;

  chatInput.value = '';
  btnSend.disabled = true;

  // Hide prompt chips after first use
  document.getElementById('chat-prompts').style.display = 'none';

  addMessage('user', text);
  state.chatHistory.push({ role: 'user', content: text });

  const typingBubble = addMessage('bot', '', true);

  try {
    const reply = await callAI(state.chatHistory, TUTOR_SYSTEM);
    typingBubble.remove();
    addMessage('bot', reply);
    state.chatHistory.push({ role: 'assistant', content: reply });
    addXP(5);
  } catch (e) {
    typingBubble.remove();
    addMessage('bot', `Sorry, I had trouble connecting! Please check your internet connection and try again. (Error: ${e.message})`);
  }

  btnSend.disabled = false;
  chatInput.focus();
}

btnSend.addEventListener('click', () => sendChatMessage(chatInput.value));
chatInput.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendChatMessage(chatInput.value);
  }
});

document.querySelectorAll('.prompt-chip').forEach(chip => {
  chip.addEventListener('click', () => sendChatMessage(chip.dataset.prompt));
});

// ═══════════════════════════════════════════════════════════════
// MODULE 3: LEARN — Concept Cards
// ═══════════════════════════════════════════════════════════════
const CONCEPTS = {
  allocation: [
    { icon: '🗂️', title: 'What is Asset Allocation?', body: 'Asset allocation is how you divide your portfolio among different asset classes: stocks, bonds, real estate, commodities, and cash. It\'s the single biggest driver of your long-term returns and risk — more impactful than any individual stock pick.' },
    { icon: '📐', title: 'Modern Portfolio Theory (MPT)', body: 'Harry Markowitz\'s 1952 Nobel-winning theory showed that by combining assets that don\'t move together, you can reduce risk without sacrificing returns. The magic: **diversification is a free lunch**.' },
    { icon: '🌀', title: 'The Efficient Frontier', body: 'The efficient frontier is the set of optimal portfolios offering the highest expected return for each level of risk. Portfolios below the frontier are suboptimal — you\'re taking on unnecessary risk. Your goal: be on the frontier.' },
    { icon: '🔗', title: 'Correlation Matters', body: 'Correlation measures how two assets move together (−1 to +1). Assets with low or negative correlation reduce portfolio volatility. That\'s why stocks + bonds combo works — bonds often rise when stocks fall.' },
    { icon: '🎯', title: 'Strategic vs. Tactical Allocation', body: '**Strategic**: Set a long-term target (e.g. 70% stocks / 30% bonds) and stick to it. **Tactical**: Actively shift weights based on market conditions. Research shows tactical tilts rarely beat a disciplined strategic plan for most investors.' },
    { icon: '⚖️', title: 'Risk Parity', body: 'Instead of allocating equal dollars, risk parity allocates equal **risk** to each asset. Since bonds are less volatile than stocks, you hold more bonds (sometimes with leverage). Ray Dalio\'s All Weather Portfolio uses this approach.' },
    { icon: '🔄', title: 'Rebalancing Strategies', body: 'Over time, winning assets grow to dominate your portfolio — increasing your risk. Rebalancing: sell some winners, buy laggards to restore targets. Calendar rebalancing (quarterly/annually) or threshold rebalancing (when off by 5%+) both work.' },
    { icon: '🏠', title: 'Real Assets & Alternatives', body: 'Beyond stocks and bonds: real estate (REITs), commodities (gold, oil), infrastructure, and private equity. These add diversification since they often have low correlation to public markets.' },
    { icon: '🌍', title: 'Geographic Diversification', body: 'US stocks are ~60% of the global market. International developed and emerging market stocks offer diversification and sometimes higher growth. Home-country bias (over-weighting your own market) is a common investor mistake.' },
    { icon: '📅', title: 'Glide Path & Life Cycle', body: 'Target-date funds automatically shift from high-stock (aggressive growth) when young, to high-bond (preservation) near retirement. This "glide path" is why a 25-year-old and a 60-year-old should have very different allocations.' },
  ],
  factors: [
    { icon: '🔬', title: 'What is Factor Investing?', body: 'Factor investing identifies specific, academically-proven characteristics ("factors") that explain why some stocks persistently outperform. Instead of picking stocks randomly, you tilt your portfolio toward these characteristics systematically.' },
    { icon: '💲', title: 'Value Factor', body: 'Buy cheap stocks (low P/B, P/E, P/CF ratios) relative to their fundamentals. Academic research (Fama & French, 1992) shows value stocks have outperformed growth stocks by ~4% annually over long periods — though with painful multi-year stretches of underperformance.' },
    { icon: '🚀', title: 'Momentum Factor', body: 'Stocks that performed best over the past 6–12 months tend to keep outperforming over the next 3–12 months. Momentum is one of the most robust factors across 40+ years of research and 40+ countries. Jegadeesh & Titman (1993) documented it first.' },
    { icon: '⭐', title: 'Quality Factor', body: 'High-quality companies — those with strong profitability, stable earnings, low debt, and consistent growth — tend to outperform. Metrics include ROE, gross margins, and earnings stability. Quality helps especially in bear markets.' },
    { icon: '📦', title: 'Size Factor (Small Cap)', body: 'Fama & French showed that small-cap stocks historically outperform large-cap stocks over long horizons — the "size premium." The tradeoff: higher volatility and liquidity risk. Small-cap value is the intersection of two strong factors.' },
    { icon: '🛡️', title: 'Low Volatility Factor', body: 'Counter-intuitively, lower-risk stocks (measured by beta or volatility) have historically delivered **better risk-adjusted returns** than high-beta stocks. This "low-vol anomaly" contradicts classic finance theory — and remains one of the most exploited factors.' },
    { icon: '🎛️', title: 'Multi-Factor Portfolios', body: 'Single factors go through long underperformance cycles (value struggled 2007–2020). Multi-factor funds combine value + momentum + quality + low vol to smooth out returns. Diversification across factors reduces timing risk.' },
    { icon: '🏭', title: 'The Fama-French Models', body: 'Eugene Fama and Kenneth French extended CAPM: **3-Factor** (market, value, size) → **5-Factor** (adds profitability, investment). These models explain ~95% of portfolio return differences. Fama won the Nobel Prize in Economics in 2013.' },
    { icon: '📊', title: 'Factor ETFs (Smart Beta)', body: 'You can access factors cheaply via ETFs: MTUM (momentum), VLUE (value), QUAL (quality), USMV (low volatility), IWM (small cap). These "smart beta" products sit between passive indexing and active management.' },
    { icon: '⚠️', title: 'Factor Timing & Risks', body: 'Warning: factors go through brutal multi-year drawdowns. Value underperformed for over a decade (2007–2020). Do NOT try to time factors. The academic evidence is for **long-term, disciplined exposure** — not trading in and out.' },
  ],
  basics: [
    { icon: '🌱', title: 'What is Investing?', body: 'Investing means putting your money to work so it can grow over time. Instead of just saving, you buy assets like stocks or bonds that can increase in value.' },
    { icon: '⚗️', title: 'Risk vs. Reward', body: 'Higher potential returns usually come with higher risk. A savings account is safe but grows slowly. Stocks can grow fast but can also fall. Understanding this trade-off is key.' },
    { icon: '🌊', title: 'Compound Interest', body: 'Earning interest on your interest. If you earn 10% on $100, you get $110. Next year you earn 10% on $110 — not just $100. Over decades, this snowball effect is enormous.' },
    { icon: '⏳', title: 'Time Value of Money', body: '$1,000 today is worth more than $1,000 ten years from now — because today\'s money can be invested and grow. This is why starting early matters so much.' },
    { icon: '📉', title: 'Inflation', body: 'Inflation is when prices rise over time, making each dollar worth less. If inflation is 3% per year, you need investments that grow faster than 3% just to keep your purchasing power.' },
    { icon: '📅', title: 'Long-Term Thinking', body: 'The stock market crashes regularly — but always recovers. Investors who panic and sell lose money. Those who stay patient and invested almost always come out ahead.' },
  ],
  stocks: [
    { icon: '📊', title: 'What is a Stock?', body: 'A stock (or share) is a tiny piece of ownership in a company. If Apple has 1 billion shares and you own 1, you own 1 billionth of Apple — and share in its profits and growth.' },
    { icon: '🏛️', title: 'How Stock Markets Work', body: 'Stock exchanges like the NYSE and NASDAQ are like eBay for company shares. Buyers and sellers agree on a price in real-time throughout the trading day (9:30am–4pm ET).' },
    { icon: '🐂🐻', title: 'Bull vs. Bear Markets', body: 'A bull market is when prices are rising and investors are optimistic. A bear market is when prices fall 20%+ from a peak. Both are completely normal parts of market cycles.' },
    { icon: '💰', title: 'Dividends', body: 'Some companies share their profits directly with shareholders as cash payments called dividends. If you own 100 shares and they pay $1/share, you get $100 — like a bonus just for owning the stock.' },
    { icon: '📐', title: 'P/E Ratio', body: 'Price-to-Earnings ratio shows how much investors pay for each dollar of profit. A P/E of 20 means you pay $20 for every $1 of earnings. Higher P/E = higher growth expectations.' },
    { icon: '📣', title: 'Market Cap', body: 'Market capitalization = stock price × total shares. Apple at $200/share × 15 billion shares = $3 trillion market cap. This tells you the total market value of a company.' },
  ],
  bonds: [
    { icon: '🏛️', title: 'What is a Bond?', body: 'A bond is a loan you give to a government or company. They promise to pay you back with interest after a set time. Much safer than stocks, but lower returns.' },
    { icon: '📈', title: 'Yields and Interest Rates', body: 'When interest rates rise, bond prices fall (and vice versa). This inverse relationship is one of the most important concepts in fixed income investing.' },
    { icon: '⭐', title: 'Credit Ratings', body: 'Agencies like Moody\'s and S&P rate bonds from AAA (safest) to D (default). Higher-rated bonds pay less interest — you sacrifice yield for safety.' },
    { icon: '🏦', title: 'Government Bonds', body: 'US Treasury bonds are backed by the US government — considered the safest investment on earth. The 10-year Treasury yield is watched closely as a benchmark for all other rates.' },
    { icon: '🏢', title: 'Corporate Bonds', body: 'Bonds issued by companies. They pay higher interest than government bonds but carry more risk since companies can go bankrupt. "Junk bonds" = high yield, high risk.' },
    { icon: '⚖️', title: 'Bonds in a Portfolio', body: 'Bonds tend to rise when stocks fall, making them a natural hedge. A classic 60/40 portfolio (60% stocks, 40% bonds) balances growth and stability.' },
  ],
  etfs: [
    { icon: '🧺', title: 'What is an ETF?', body: 'An Exchange-Traded Fund holds a basket of assets (stocks, bonds, etc.) and trades on an exchange like a stock. One ETF can give you exposure to hundreds of companies instantly.' },
    { icon: '🗂️', title: 'Index Funds', body: 'An index fund tracks a market index like the S&P 500 (top 500 US companies). When you buy one share, you own a tiny slice of all 500 companies. Simple and powerful.' },
    { icon: '🎯', title: 'Active vs. Passive', body: 'Active funds have managers who pick stocks (higher fees, often underperform). Passive index funds just follow the market (low fees, historically outperform most active funds).' },
    { icon: '💸', title: 'Expense Ratios', body: 'The annual fee charged by a fund as a % of assets. Vanguard\'s S&P 500 ETF (VOO) charges 0.03%/year. Some active funds charge 1-2% — which destroys returns over decades.' },
    { icon: '🌍', title: 'Diversification', body: 'Owning one stock is risky — it can go to zero. Owning 500 stocks (via an ETF) means no single company can ruin you. Diversification is the only "free lunch" in investing.' },
    { icon: '📦', title: 'Sector ETFs', body: 'Beyond total market ETFs, you can buy ETFs focused on technology (QQQ), healthcare, energy, and more. Lets you bet on industries without picking individual stocks.' },
  ],
  crypto: [
    { icon: '₿', title: 'What is Cryptocurrency?', body: 'Digital currency secured by cryptography. Unlike regular money, it\'s not controlled by any government or bank. Bitcoin was the first, created in 2009 by the mysterious "Satoshi Nakamoto."' },
    { icon: '⛓️', title: 'How Blockchain Works', body: 'Blockchain is a public ledger of all transactions, stored across thousands of computers. When you send Bitcoin, thousands of computers verify it — making fraud nearly impossible.' },
    { icon: '🎢', title: 'Extreme Volatility', body: 'Bitcoin has dropped 80%+ multiple times in its history. Unlike stocks, crypto markets are open 24/7, unregulated, and can swing wildly on a single tweet. High risk = high potential reward.' },
    { icon: '🔮', title: 'Ethereum & Smart Contracts', body: 'Ethereum is a blockchain that runs "smart contracts" — self-executing programs. This powers DeFi, NFTs, and thousands of decentralized apps (dApps).' },
    { icon: '📊', title: 'Crypto vs. Stocks', body: 'Stocks represent ownership in real businesses with earnings. Most cryptos don\'t produce cash flows — their value is driven purely by supply, demand, and belief. Much harder to value.' },
    { icon: '🛡️', title: 'Crypto Risk Management', body: 'Most financial planners suggest keeping crypto to under 5-10% of your portfolio. Never invest what you can\'t afford to lose completely. Keep it in reputable exchanges or hardware wallets.' },
  ],
  risk: [
    { icon: '📊', title: 'Dollar-Cost Averaging', body: 'Instead of investing a lump sum (risky timing), invest a fixed amount every month no matter what. You buy more shares when prices are low and fewer when high — averaging out over time.' },
    { icon: '🎯', title: 'Asset Allocation', body: 'Decide how to split your money between stocks, bonds, cash, and other assets. Young investors can afford more risk (more stocks). Older investors near retirement prefer safety (more bonds).' },
    { icon: '⚖️', title: 'Rebalancing', body: 'Your portfolio drifts over time as some assets grow faster. Rebalancing means selling some winners and buying more of the laggards to return to your target allocation.' },
    { icon: '🏦', title: 'Emergency Fund First', body: 'Before investing, have 3-6 months of expenses in a high-yield savings account. You never want to be forced to sell investments at a loss because you need cash urgently.' },
    { icon: '📉', title: 'Sequence of Returns Risk', body: 'If markets crash right when you retire and start withdrawing money, it can devastate a portfolio. This is why shifting to safer assets as you approach retirement is important.' },
    { icon: '🚫', title: 'Common Mistakes', body: 'Panic selling during crashes. Chasing "hot" stocks. Checking your portfolio daily. Timing the market. These mistakes cost the average investor 1-2% per year. Avoid them!' },
  ],
};

let currentCategory = 'basics';

function renderConceptCards(category) {
  const grid = document.getElementById('concept-grid');
  grid.innerHTML = '';
  const cards = CONCEPTS[category] || [];
  cards.forEach((c, i) => {
    const card = document.createElement('div');
    card.className = 'concept-card';
    card.style.animationDelay = `${i * 0.06}s`;
    card.innerHTML = `
      <div class="concept-card-icon">${c.icon}</div>
      <div class="concept-card-title">${c.title}</div>
      <div class="concept-card-body">${c.body}</div>
      <button class="btn-explain" data-concept="${c.title}">Explain More ✨</button>
    `;
    card.querySelector('.btn-explain').addEventListener('click', () => {
      openConceptOverlay(c.title);
    });
    grid.appendChild(card);
  });
}

document.querySelectorAll('.learn-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.learn-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentCategory = tab.dataset.category;
    renderConceptCards(currentCategory);
  });
});

// ── Concept Overlay ─────────────────────────────────────────────
const conceptOverlay = document.getElementById('concept-overlay');
const overlayClose = document.getElementById('overlay-close');
const overlayTitle = document.getElementById('overlay-title');
const overlayBody = document.getElementById('overlay-body');
const overlayLoading = document.getElementById('overlay-loading');
const overlayContent = document.getElementById('overlay-content');

const EXPLAIN_SYSTEM = `You are FinBot, a fun investing tutor for high school and early college students.
Explain the given investment concept in an engaging, detailed but accessible way.
Structure your response with:
1. A punchy one-sentence definition
2. A real-world analogy a teenager would understand
3. Why it matters for their financial future
4. A quick example with real numbers
5. One pro tip

Use **bold** for key terms. Keep it upbeat and encouraging. Under 350 words.`;

async function openConceptOverlay(concept) {
  overlayLoading.classList.remove('hidden');
  overlayContent.classList.add('hidden');
  conceptOverlay.classList.remove('hidden');

  try {
    const reply = await callAI(
      [{ role: 'user', content: `Explain this investing concept: ${concept}` }],
      EXPLAIN_SYSTEM
    );
    overlayTitle.textContent = concept;
    overlayBody.innerHTML = `<p>${formatAIText(reply)}</p>`;
    overlayLoading.classList.add('hidden');
    overlayContent.classList.remove('hidden');
    addXP(10);
  } catch (e) {
    overlayLoading.innerHTML = `<p style="color:var(--red)">Error: ${e.message}</p>`;
  }
}

overlayClose.addEventListener('click', () => conceptOverlay.classList.add('hidden'));
conceptOverlay.addEventListener('click', e => {
  if (e.target === conceptOverlay) conceptOverlay.classList.add('hidden');
});

// ═══════════════════════════════════════════════════════════════
// MODULE 4: QUIZ ARENA
// ═══════════════════════════════════════════════════════════════
const QUIZ_SYSTEM = `You are a quiz generator for a high school investing education app.
Generate exactly 5 multiple-choice questions about the given topic.
Return ONLY a valid JSON object with this exact structure (no additional text, no markdown code blocks):
{
  "questions": [
    {
      "question": "Question text here?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correct": 0,
      "explanation": "Why this answer is correct, explained simply."
    }
  ]
}
Rules:
- "correct" is the 0-based index of the correct option
- Questions should range from easy to medium difficulty
- Explanations should be educational and friendly
- Focus on concepts a high school student would find useful`;

document.querySelectorAll('.topic-card').forEach(card => {
  card.addEventListener('click', () => startQuiz(card.dataset.topic));
});

async function startQuiz(topic) {
  document.getElementById('quiz-select').classList.add('hidden');
  document.getElementById('quiz-loading').classList.remove('hidden');

  try {
    const reply = await callAI(
      [{ role: 'user', content: `Generate 5 quiz questions about: ${topic}` }],
      QUIZ_SYSTEM
    );

    // Strip any accidental markdown code fences
    const cleaned = reply.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);

    state.quizQuestions = parsed.questions;
    state.quizIndex = 0;
    state.quizScore = 0;

    document.getElementById('quiz-loading').classList.add('hidden');
    document.getElementById('quiz-question-view').classList.remove('hidden');
    renderQuestion();
  } catch (e) {
    document.getElementById('quiz-loading').innerHTML =
      `<p style="color:var(--red)">Failed to generate quiz: ${e.message}</p>
       <button class="btn-primary" onclick="resetQuiz()">Try Again</button>`;
  }
}

function renderQuestion() {
  const q = state.quizQuestions[state.quizIndex];
  const total = state.quizQuestions.length;
  const idx = state.quizIndex;

  document.getElementById('quiz-q-label').textContent = `Question ${idx + 1} / ${total}`;
  document.getElementById('quiz-progress-bar').style.width = `${(idx / total) * 100}%`;
  document.getElementById('quiz-score-live').textContent = `Score: ${state.quizScore}`;
  document.getElementById('question-text').textContent = q.question;
  document.getElementById('explanation-box').classList.add('hidden');
  document.getElementById('btn-next-q').classList.add('hidden');

  const letters = ['A', 'B', 'C', 'D'];
  const optionsList = document.getElementById('options-list');
  optionsList.innerHTML = '';

  q.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.id = `option-${i}`;
    btn.innerHTML = `<span class="option-letter">${letters[i]}</span>${opt}`;
    btn.addEventListener('click', () => handleAnswer(i));
    optionsList.appendChild(btn);
  });
}

function handleAnswer(selected) {
  const q = state.quizQuestions[state.quizIndex];
  const correct = q.correct;
  const allBtns = document.querySelectorAll('.option-btn');

  allBtns.forEach(btn => btn.disabled = true);

  if (selected === correct) {
    allBtns[selected].classList.add('correct');
    state.quizScore++;
  } else {
    allBtns[selected].classList.add('wrong');
    allBtns[correct].classList.add('correct');
  }

  // Show explanation
  const expBox = document.getElementById('explanation-box');
  document.getElementById('explanation-text').textContent = q.explanation;
  expBox.classList.remove('hidden');

  document.getElementById('btn-next-q').classList.remove('hidden');
}

document.getElementById('btn-next-q').addEventListener('click', () => {
  state.quizIndex++;
  if (state.quizIndex >= state.quizQuestions.length) {
    showQuizResults();
  } else {
    renderQuestion();
  }
});

function showQuizResults() {
  document.getElementById('quiz-question-view').classList.add('hidden');
  document.getElementById('quiz-results').classList.remove('hidden');

  const score = state.quizScore;
  const total = state.quizQuestions.length;
  const pct = score / total;

  let emoji, msg;
  if (pct === 1)       { emoji = '🏆'; msg = 'Perfect score! You\'re an investing genius!'; }
  else if (pct >= 0.8) { emoji = '🌟'; msg = 'Almost perfect! Keep it up!'; }
  else if (pct >= 0.6) { emoji = '💪'; msg = 'Solid effort! Review the ones you missed.'; }
  else if (pct >= 0.4) { emoji = '📚'; msg = 'Room to grow! Hit the Learn section first.'; }
  else                  { emoji = '🌱'; msg = 'Just getting started — that\'s totally okay!'; }

  document.getElementById('results-emoji').textContent = emoji;
  document.getElementById('results-score-big').textContent = `${score} / ${total}`;
  document.getElementById('results-msg').textContent = msg;

  const xpEarned = score * 15;
  document.getElementById('results-xp-earned').textContent = `+${xpEarned} XP`;
  addXP(xpEarned);
  state.quizzesCompleted++;
  state.streak++;
  saveState();
  updateSidebarStats();
}

function resetQuiz() {
  document.getElementById('quiz-select').classList.remove('hidden');
  document.getElementById('quiz-loading').classList.add('hidden');
  document.getElementById('quiz-loading').innerHTML = '<div class="spinner"></div><p>Generating your quiz...</p>';
  document.getElementById('quiz-question-view').classList.add('hidden');
  document.getElementById('quiz-results').classList.add('hidden');
}

document.getElementById('btn-quiz-again').addEventListener('click', resetQuiz);

// ═══════════════════════════════════════════════════════════════
// MODULE 5: SCENARIO GAME
// ═══════════════════════════════════════════════════════════════
const SCENARIOS = [
  {
    icon: '🎓',
    title: 'The First Paycheck',
    desc: 'You just got your first job. How will you handle the money?',
    steps: [
      {
        narrative: 'Congrats! You just landed your first part-time job at $15/hour, 20 hours a week. After a month, you\'ve saved $1,200. Your parents say to "be responsible with it." Your friends are going to a music festival for $400. You\'ve been eyeing a $600 PS5.',
        question: 'What\'s your first financial move?',
        options: [
          'Buy the PS5 and go to the festival — you work hard, you deserve it!',
          'Put all $1,200 into a savings account and spend nothing.',
          'Build a budget: $200 fun, $500 savings account, $500 invested in an index ETF.',
          'Lend it to a friend who promises to pay you back later.',
        ],
        correct: 2,
      },
      {
        narrative: 'Good thinking on the budget! Three months later you have $2,000 saved and invested. Your coworker says her cousin made 300% on a meme coin last week. She says you should put in $1,000.',
        question: 'How do you respond?',
        options: [
          'Go all in — 300% returns are life-changing!',
          'Put in $50 as "fun money" but keep the rest in your diversified plan.',
          'Ignore her completely. You don\'t believe in crypto at all.',
          'Put in $500 — FOMO is real and you don\'t want to miss out.',
        ],
        correct: 1,
      },
      {
        narrative: 'Smart risk management! Six months in, you have $3,500 saved/invested. Your car breaks down — the repair is $800. You don\'t have an emergency fund separate from your investments.',
        question: 'What should you do now?',
        options: [
          'Put the repair on a credit card at 24% interest.',
          'Sell some of your ETF shares to cover the repair.',
          'Take a $800 loan from your parents and repay ASAP.',
          'Withdraw from investments AND resolve to build a 3-month emergency cash fund separate from investments.',
        ],
        correct: 3,
      },
    ],
  },
  {
    icon: '📉',
    title: 'The Market Crash',
    desc: 'Markets drop 35%. What do you do with your $10,000 portfolio?',
    steps: [
      {
        narrative: 'It\'s March 2020. COVID-19 is spreading and the stock market has dropped 35% in 3 weeks. Your $10,000 portfolio is now worth $6,500. The news is terrifying. Friends are selling everything.',
        question: 'What do you do with your investments?',
        options: [
          'Sell everything immediately — you can\'t afford to lose more!',
          'Do nothing. Stay the course and keep your regular monthly investments.',
          'Buy MORE — market crashes are historically the best buying opportunities.',
          'Move everything to gold and bonds until things "calm down."',
        ],
        correct: 2,
      },
      {
        narrative: 'Excellent! You bought more at the bottom. By August 2020, just 5 months later, the market fully recovered. Your portfolio is now worth $13,200 — a 32% gain from the crash low. A friend says "I sold at the bottom and now I don\'t know when to get back in."',
        question: 'What do you tell your friend?',
        options: [
          '"Wait until things are really stable — maybe next year."',
          '"The market is too high now — I\'d wait for another dip."',
          '"Time IN the market beats TIMING the market. Get back in now with a consistent monthly plan."',
          '"Put it all in at once — make up for lost time."',
        ],
        correct: 2,
      },
      {
        narrative: 'Two years later, your friend finally got back in and is doing well. You\'re both discussing assets. Your $10,000 initial investment (plus consistent monthly additions) is now worth $28,000. You\'ve heard about a hot new tech IPO.',
        question: 'The hot IPO is up 50% on day 1. Do you buy?',
        options: [
          'Yes, buy as much as possible — momentum is real!',
          'No, IPOs are notoriously volatile. Stick to your index fund plan.',
          'Buy 2-5% of your portfolio worth as a small speculative bet.',
          'Short it — what goes up must come down.',
        ],
        correct: 2,
      },
    ],
  },
  {
    icon: '🏠',
    title: 'The College Decision',
    desc: 'Manage loans, investing, and your financial future.',
    steps: [
      {
        narrative: 'You\'ve accepted a college offer! Tuition is $25,000/year. You have three options: take out the full $100,000 in loans, go to a cheaper state school for $10,000/year, or get a job and attend community college for 2 years then transfer.',
        question: 'What\'s your strategy?',
        options: [
          'Take all the loans — the brand name school will pay off.',
          'State school + minimize loans. Graduate with minimal debt and start investing early.',
          'Community college + transfer. Spend 2 years debt-free, then transfer.',
          'Pick the school you love most — money shouldn\'t matter.',
        ],
        correct: 1,
      },
      {
        narrative: 'At the state school, you\'re eligible for a campus job paying $500/month. Your roommate says "don\'t work during college — enjoy the experience." But your student loan interest is already accruing.',
        question: 'What do you do?',
        options: [
          'Don\'t work. College is for experiences, not money.',
          'Work and use ALL $500 toward immediate loan repayment.',
          'Work, pay $300 toward loans, invest $200 in a Roth IRA — earned income lets you contribute.',
          'Work and spend the money on social experiences — networking is valuable.',
        ],
        correct: 2,
      },
      {
        narrative: 'Senior year! You got a job offer for $65,000. Your company offers a 401(k) match: they match 50% of contributions up to 6% of salary. Your monthly payment on loans will be $400.',
        question: 'How do you allocate your paycheck?',
        options: [
          'Pay off loans aggressively first — debt is always bad.',
          'Contribute 6% to 401k (to get full match) + pay loan minimums + build emergency fund.',
          'Max out 401k at $23,000/year before doing anything else.',
          'Enjoy yourself first — you just started earning real money!',
        ],
        correct: 1,
      },
    ],
  },
];

const FEEDBACK_SYSTEM = `You are FinBot, a financial education tutor for students. 
A student just made a choice in a financial scenario game. 
Give a friendly, educational 2-3 sentence response explaining whether it was a great choice, a risky choice, or a poor choice — and WHY.
Be encouraging even when they make mistakes. Explain the financial principle behind the better choice.
Keep it under 80 words. Start with an emoji reaction.`;

function initScenario() {
  const grid = document.getElementById('scenario-choice-grid');
  grid.innerHTML = '';
  SCENARIOS.forEach((s, i) => {
    const btn = document.createElement('button');
    btn.className = 'scenario-card-btn';
    btn.innerHTML = `
      <span class="scenario-card-icon">${s.icon}</span>
      <span class="scenario-card-title">${s.title}</span>
      <span class="scenario-card-desc">${s.desc}</span>
    `;
    btn.addEventListener('click', () => loadScenario(i));
    grid.appendChild(btn);
  });
}

function loadScenario(idx) {
  state.scenarioIndex = idx;
  state.scenarioStep = 0;
  state.scenarioCorrect = 0;
  state.scenarioSteps = SCENARIOS[idx].steps;

  document.getElementById('scenario-select').classList.add('hidden');
  document.getElementById('scenario-play').classList.remove('hidden');
  document.getElementById('scenario-complete').classList.add('hidden');

  renderScenarioStep();
}

function renderScenarioStep() {
  const step = state.scenarioSteps[state.scenarioStep];

  document.getElementById('scenario-feedback').classList.add('hidden');
  document.getElementById('scenario-complete').classList.add('hidden');
  document.getElementById('scenario-narrative').textContent = step.narrative;
  document.getElementById('scenario-question').textContent = `💬  ${step.question}`;

  const opts = document.getElementById('scenario-options');
  opts.innerHTML = '';
  step.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'scenario-opt-btn';
    btn.textContent = `${['A', 'B', 'C', 'D'][i]}. ${opt}`;
    btn.addEventListener('click', () => handleScenarioChoice(i));
    opts.appendChild(btn);
  });
}

async function handleScenarioChoice(chosen) {
  const step = state.scenarioSteps[state.scenarioStep];
  const isCorrect = chosen === step.correct;

  if (isCorrect) state.scenarioCorrect++;

  // Disable all option buttons
  document.querySelectorAll('.scenario-opt-btn').forEach(b => b.disabled = true);

  const feedbackEl = document.getElementById('scenario-feedback');
  const feedbackContent = document.getElementById('feedback-content');
  const feedbackIcon = document.getElementById('feedback-icon');
  const feedbackTitle = document.getElementById('feedback-title');

  feedbackIcon.textContent = '⏳';
  feedbackTitle.textContent = 'Getting AI verdict...';
  feedbackContent.textContent = '';
  feedbackEl.classList.remove('hidden');

  try {
    const optionText = step.options[chosen];
    const correctText = step.options[step.correct];
    const prompt = `Scenario choice: "${optionText}". The better choice was: "${correctText}". Was the student's choice good?`;
    const reply = await callAI([{ role: 'user', content: prompt }], FEEDBACK_SYSTEM);

    feedbackIcon.textContent = isCorrect ? '✅' : '🔄';
    feedbackTitle.textContent = isCorrect ? 'Great Choice!' : 'Learn from This!';
    feedbackContent.textContent = reply;
  } catch {
    feedbackIcon.textContent = isCorrect ? '✅' : '🔄';
    feedbackTitle.textContent = isCorrect ? 'Great Choice!' : 'Better options existed!';
    feedbackContent.textContent = isCorrect
      ? `"${step.options[step.correct]}" — that's the sound financial move!`
      : `The smartest choice here was: "${step.options[step.correct]}"`;
  }

  addXP(isCorrect ? 20 : 8);
}

document.getElementById('btn-scenario-next').addEventListener('click', () => {
  state.scenarioStep++;
  if (state.scenarioStep >= state.scenarioSteps.length) {
    showScenarioComplete();
  } else {
    renderScenarioStep();
  }
});

function showScenarioComplete() {
  document.getElementById('scenario-feedback').classList.add('hidden');
  document.getElementById('scenario-narrative').innerHTML = '';
  document.getElementById('scenario-question').innerHTML = '';
  document.getElementById('scenario-options').innerHTML = '';

  const total = state.scenarioSteps.length;
  const right = state.scenarioCorrect;
  const xpEarned = right * 20;

  document.getElementById('scenario-right-choices').textContent = right;
  document.getElementById('scenario-total-choices').textContent = total;
  document.getElementById('scenario-xp').textContent = `+${xpEarned} XP`;
  document.getElementById('scenario-complete').classList.remove('hidden');

  addXP(xpEarned);
  state.streak++;
  saveState();
  updateSidebarStats();
}

document.getElementById('btn-scenario-restart').addEventListener('click', () => {
  document.getElementById('scenario-play').classList.add('hidden');
  document.getElementById('scenario-select').classList.remove('hidden');
  initScenario();
});

// ═══════════════════════════════════════════════════════════════
// MODULE 6: MARKET NEWS
// ═══════════════════════════════════════════════════════════════
const NEWS_AI_SYSTEM = `You are FinBot, a friendly investing tutor for high school and early college students.
A student is reading a real financial news headline. Your job is to:
1. Summarise what's happening in 1-2 plain-English sentences (no jargon)
2. Explain what investing concept this connects to (e.g. interest rates → bond prices, earnings → stock valuation, inflation → purchasing power)
3. Explain what this might mean for investors in 1-2 sentences
4. Rate the importance for a young investor: LOW / MEDIUM / HIGH

Format exactly like this (keep it concise, under 180 words total):
📰 **What's happening:** [plain summary]
📚 **Investing concept:** [concept name + 1-sentence explanation]
💡 **What this means for you:** [investor implication]
⚡ **Importance for young investors:** [LOW/MEDIUM/HIGH — one sentence why]`;

let _allArticles = [];
let _activeFilter = 'all';

function sourceClass(source) {
  const s = (source || '').toLowerCase();
  if (s.includes('reuters'))     return 'source-reuters';
  if (s.includes('cnbc'))        return 'source-cnbc';
  if (s.includes('marketwatch')) return 'source-marketwatch';
  if (s.includes('yahoo'))       return 'source-yahoo';
  if (s.includes('investing'))   return 'source-investing';
  return 'source-default';
}

function formatPubDate(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d)) return '';
    const now = new Date();
    const diffH = Math.round((now - d) / 3600000);
    if (diffH < 1)  return 'Just now';
    if (diffH < 24) return `${diffH}h ago`;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch { return ''; }
}

function renderNewsCards(articles) {
  const grid = document.getElementById('news-grid');
  grid.innerHTML = '';

  const filtered = _activeFilter === 'all'
    ? articles
    : articles.filter(a => a.source === _activeFilter);

  if (filtered.length === 0) {
    grid.innerHTML = `<div style="color:var(--text-muted);padding:40px;grid-column:1/-1;text-align:center">
      No articles from this source right now. Try "All" or refresh.</div>`;
    return;
  }

  filtered.forEach((article, i) => {
    const card = document.createElement('div');
    card.className = 'news-card';
    card.style.animationDelay = `${i * 0.04}s`;

    const cls = sourceClass(article.source);
    const date = formatPubDate(article.published);

    card.innerHTML = `
      <div class="news-card-top">
        <span class="news-source-badge ${cls}">${article.source}</span>
        ${date ? `<span class="news-pub-date">${date}</span>` : ''}
      </div>
      <div class="news-card-title">
        <a href="${article.link}" target="_blank" rel="noopener">${article.title}</a>
      </div>
      ${article.summary ? `<div class="news-card-summary">${article.summary}</div>` : ''}
      <div class="news-card-footer">
        <button class="btn-ai-context" data-title="${article.title.replace(/"/g,'&quot;')}" data-summary="${(article.summary||'').replace(/"/g,'&quot;')}">
          🤖 Explain in Context
        </button>
        <a class="btn-read-more" href="${article.link}" target="_blank" rel="noopener">Read Full →</a>
      </div>
    `;

    card.querySelector('.btn-ai-context').addEventListener('click', function() {
      openNewsOverlay(this.dataset.title, this.dataset.summary);
    });

    grid.appendChild(card);
  });
}

async function openNewsOverlay(title, summary) {
  overlayTitle.textContent = title;
  overlayBody.innerHTML = '';
  overlayLoading.classList.remove('hidden');
  overlayContent.classList.add('hidden');
  conceptOverlay.classList.remove('hidden');

  try {
    const userMsg = `News headline: "${title}"\nBrief description: "${summary || 'No description available.'}"`;
    const reply = await callAI(
      [{ role: 'user', content: userMsg }],
      NEWS_AI_SYSTEM
    );
    overlayBody.innerHTML = `<p>${formatAIText(reply)}</p>`;
    overlayLoading.classList.add('hidden');
    overlayContent.classList.remove('hidden');
    addXP(5);
  } catch (e) {
    overlayLoading.innerHTML = `<p style="color:var(--red)">Error: ${e.message}</p>`;
  }
}

async function loadNews(forceRefresh = false) {
  const grid = document.getElementById('news-grid');
  const loadingEl = document.getElementById('news-loading');
  const errorEl  = document.getElementById('news-error');

  grid.innerHTML = '';
  loadingEl.classList.remove('hidden');
  errorEl.classList.add('hidden');

  try {
    const url = forceRefresh ? '/api/news?bust=' + Date.now() : '/api/news';
    const res = await fetch(url);
    const data = await res.json();

    loadingEl.classList.add('hidden');

    if (!data.articles || data.articles.length === 0) {
      errorEl.querySelector('#news-error-msg').textContent =
        'No articles loaded. One or more news feeds may be unavailable right now — try refreshing.';
      errorEl.classList.remove('hidden');
      return;
    }

    _allArticles = data.articles;
    renderNewsCards(_allArticles);
  } catch (e) {
    loadingEl.classList.add('hidden');
    document.getElementById('news-error-msg').textContent = `Failed to load news: ${e.message}`;
    errorEl.classList.remove('hidden');
  }
}

// Filter buttons
document.querySelectorAll('.news-filter').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.news-filter').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    _activeFilter = btn.dataset.filter;
    renderNewsCards(_allArticles);
  });
});

// Refresh button
document.getElementById('btn-refresh-news').addEventListener('click', () => {
  _allArticles = [];
  loadNews(true);
});


// ═══════════════════════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════════════════════
function init() {
  updateSidebarStats();
  initDashboard();
  renderConceptCards('basics');
  initScenario();

  // Check and update streak
  const today = new Date().toDateString();
  const lastVisit = localStorage.getItem('iq_last_visit');
  if (lastVisit !== today) {
    localStorage.setItem('iq_last_visit', today);
    if (lastVisit) {
      const yesterday = new Date(Date.now() - 86400000).toDateString();
      if (lastVisit !== yesterday) {
        state.streak = 0;
        saveState();
        updateSidebarStats();
      }
    }
  }
}

init();
