"""
InvestIQ - Flask Backend
Proxy server for Purdue GenAI API + Financial News aggregator
"""
import os
import time
import html as html_lib
from pathlib import Path
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from openai import OpenAI
from dotenv import load_dotenv

try:
    import feedparser
    HAS_FEEDPARSER = True
except ImportError:
    HAS_FEEDPARSER = False

# Load .env from parent of this file's directory
load_dotenv(Path(__file__).parent / '.env')

app = Flask(__name__, static_folder='public', static_url_path='')
CORS(app)

# Purdue GenAI API client (OpenAI-compatible)
client = OpenAI(
    api_key=os.getenv('Purdue_GenAI_API_Key'),
    base_url=os.getenv('PURDUE_API_BASE', 'https://genai.rcac.purdue.edu/api'),
)

MODEL = os.getenv('AI_MODEL', 'llama3.3:70b')
PORT = int(os.getenv('PORT', 3000))

# ── News feed sources ─────────────────────────────────────────────────────────
RSS_FEEDS = [
    ('Reuters Business',   'https://feeds.reuters.com/reuters/businessNews'),
    ('CNBC Markets',       'https://www.cnbc.com/id/15839069/device/rss/rss.html'),
    ('MarketWatch',        'https://feeds.content.dowjones.io/public/rss/mw_topstories'),
    ('Yahoo Finance',      'https://finance.yahoo.com/news/rssindex'),
    ('Investing.com',      'https://www.investing.com/rss/news.rss'),
]

# Simple 15-minute in-memory cache
_news_cache = {'ts': 0, 'data': []}
NEWS_CACHE_TTL = 900  # seconds


def _clean(text: str) -> str:
    """Strip HTML tags and decode HTML entities."""
    import re
    text = re.sub(r'<[^>]+>', '', text or '')
    return html_lib.unescape(text).strip()


def _fetch_news() -> list:
    now = time.time()
    if now - _news_cache['ts'] < NEWS_CACHE_TTL and _news_cache['data']:
        return _news_cache['data']

    if not HAS_FEEDPARSER:
        return []

    articles = []
    for source_name, url in RSS_FEEDS:
        try:
            feed = feedparser.parse(url)
            for entry in feed.entries[:5]:          # max 5 per source
                title   = _clean(entry.get('title', ''))
                summary = _clean(entry.get('summary', entry.get('description', '')))
                link    = entry.get('link', '')
                pub     = entry.get('published', entry.get('updated', ''))
                if title and link:
                    articles.append({
                        'title':   title,
                        'summary': summary[:300] + ('…' if len(summary) > 300 else ''),
                        'link':    link,
                        'source':  source_name,
                        'published': pub,
                    })
        except Exception as e:
            print(f'[WARN] RSS feed error ({source_name}): {e}')

    # Deduplicate by title and return newest first (up to 24 articles)
    seen, unique = set(), []
    for a in articles:
        key = a['title'][:60]
        if key not in seen:
            seen.add(key)
            unique.append(a)

    _news_cache['ts'] = now
    _news_cache['data'] = unique[:24]
    return _news_cache['data']


@app.route('/api/health')
def health():
    return jsonify({'status': 'ok', 'model': MODEL})


@app.route('/api/news')
def get_news():
    try:
        articles = _fetch_news()
        return jsonify({'articles': articles, 'count': len(articles)})
    except Exception as e:
        print(f'[ERROR] News fetch: {e}')
        return jsonify({'error': str(e), 'articles': []}), 500


@app.route('/api/chat', methods=['POST'])
def chat():
    data = request.get_json()
    messages = data.get('messages', [])
    system_prompt = data.get('systemPrompt', '')

    if not messages:
        return jsonify({'error': 'messages array is required'}), 400

    full_messages = []
    if system_prompt:
        full_messages.append({'role': 'system', 'content': system_prompt})
    full_messages.extend(messages)

    try:
        completion = client.chat.completions.create(
            model=MODEL,
            messages=full_messages,
            max_tokens=1200,
            temperature=0.75,
        )
        reply = completion.choices[0].message.content or ''
        return jsonify({'reply': reply})
    except Exception as e:
        print(f'[ERROR] Purdue GenAI API: {e}')
        return jsonify({'error': 'AI request failed', 'detail': str(e)}), 500


@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_frontend(path):
    if path and (Path(app.static_folder) / path).exists():
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, 'index.html')


if __name__ == '__main__':
    print(f'\n🚀 InvestIQ running at http://localhost:{PORT}')
    print(f'   Model : {MODEL}')
    print(f'   API   : {os.getenv("PURDUE_API_BASE")}\n')
    app.run(host='0.0.0.0', port=PORT, debug=False)

@app.route('/api/health')
def health():
    return jsonify({'status': 'ok', 'model': MODEL})


@app.route('/api/chat', methods=['POST'])
def chat():
    data = request.get_json()
    messages = data.get('messages', [])
    system_prompt = data.get('systemPrompt', '')

    if not messages:
        return jsonify({'error': 'messages array is required'}), 400

    full_messages = []
    if system_prompt:
        full_messages.append({'role': 'system', 'content': system_prompt})
    full_messages.extend(messages)

    try:
        completion = client.chat.completions.create(
            model=MODEL,
            messages=full_messages,
            max_tokens=1200,
            temperature=0.75,
        )
        reply = completion.choices[0].message.content or ''
        return jsonify({'reply': reply})
    except Exception as e:
        print(f'[ERROR] Purdue GenAI API: {e}')
        return jsonify({'error': 'AI request failed', 'detail': str(e)}), 500


@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_frontend(path):
    if path and (Path(app.static_folder) / path).exists():
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, 'index.html')


if __name__ == '__main__':
    print(f'\n🚀 InvestIQ running at http://localhost:{PORT}')
    print(f'   Model : {MODEL}')
    print(f'   API   : {os.getenv("PURDUE_API_BASE")}\n')
    app.run(host='0.0.0.0', port=PORT, debug=False)
