# Quick Start Guide

## Prerequisites Checklist

- [ ] Python 3.11+ installed
- [ ] Node.js 18+ installed
- [ ] Google API key ready (https://aistudio.google.com/app/apikey)
- [ ] Terminal access to `/Users/pravinjadhav/Desktop/freshpet/AI Bot`

## 5-Minute Setup

### Step 1: Environment Setup (1 min)

```bash
cd /Users/pravinjadhav/Desktop/freshpet/AI\ Bot

# Copy environment template
cp .env.example .env

# Edit .env with your API key
# (use your text editor to add: GOOGLE_API_KEY=AIza....)
```

### Step 2: Backend Setup (2 min)

```bash
# Activate virtual environment
source venv/bin/activate

# Install dependencies (if not done)
cd backend && pip install -r requirements.txt

# Create data (uses mock data, no network required)
python -c "from scraper.freshpet_scraper import MOCK_PRODUCTS; from rag.ingest import RAGPipeline; p = RAGPipeline(); p.ingest_products()" 2>/dev/null || echo "Setup in progress..."

# Return to root
cd ..
```

### Step 3: Frontend Setup (1 min)

```bash
cd frontend
npm install  # Usually already done
cd ..
```

## Running the App

### Terminal 1: Backend Server

```bash
cd /Users/pravinjadhav/Desktop/freshpet/AI\ Bot
source venv/bin/activate
cd backend
python -m uvicorn main:app --reload --port 8000
```

**Expected output:**
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete
```

✓ Backend ready at http://localhost:8000

### Terminal 2: Frontend Server

```bash
cd /Users/pravinjadhav/Desktop/freshpet/AI\ Bot/frontend
npm run dev
```

**Expected output:**
```
  ▲ Next.js 15.1.3
  - Local:        http://localhost:3000
```

✓ Frontend ready at http://localhost:3000

### Step 4: Open Browser

1. Go to **http://localhost:3000**
2. You should see:
   - Buddy the dog avatar at the top
   - Chat window in the middle
   - 🎤 Voice button at the bottom
   - Connection status: "🟢 Connected"

## First Interaction

1. **Type to Buddy:**
   - Type: "Hi Buddy! I have a 3-year-old golden retriever with a sensitive stomach"
   - Click "Send"
   - Buddy responds with voice + product recommendations

2. **Or use voice:**
   - Click/hold the 🎤 button
   - Speak naturally
   - Release to send
   - Buddy responds with voice + mouth animation

## What's Happening Behind the Scenes

```
You → Browser
  ↓
WebSocket (Socket.IO)
  ↓
Backend (FastAPI)
  ↓
STT (Faster-Whisper) — Converts speech to text
  ↓
Dog Profile Extractor — Learns about your dog
  ↓
RAG Search (ChromaDB) — Finds relevant products
  ↓
Claude API — Generates friendly response
  ↓
TTS (Edge-TTS) — Converts response to audio
  ↓
Browser → Plays audio + Animates Buddy's mouth
```

## Stopping the Servers

Press `Ctrl+C` in each terminal to stop the servers.

## Troubleshooting

### Backend won't start

```bash
# Check Python version (should be 3.11+)
python --version

# Check virtual environment is active (should have (venv) prefix)
which python

# Check dependencies are installed
pip list | grep fastapi
```

### Frontend won't start

```bash
# Check Node version (should be 18+)
node --version

# Clear cache and reinstall
cd frontend
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### Microphone not working

1. Allow browser permission (check address bar)
2. Test mic in System Preferences
3. Try typing instead of voice

### No audio output

1. Check volume is not muted
2. Check browser audio is enabled
3. Refresh the page (Cmd+R)

### "Connection refused" error

- Backend server running? (Terminal 1)
- Running on port 8000?
- Check: `lsof -i :8000`

## Next Steps

- Customize Buddy's personality in `backend/agent/prompts.py`
- Add more products in `backend/data/products/`
- Modify avatar in `frontend/src/components/DogAvatar.tsx`
- See full README.md for advanced features

## Key Files

| File | Purpose |
|------|---------|
| `.env` | API keys and config |
| `backend/main.py` | FastAPI server |
| `backend/agent/buddy_agent.py` | Buddy's conversation logic |
| `backend/rag/ingest.py` | Product database setup |
| `frontend/src/app/page.tsx` | Main UI |
| `frontend/src/components/DogAvatar.tsx` | Animated dog |

## Getting Help

1. **Check logs**: Look at terminal output for errors
2. **See README.md**: Full documentation
3. **See CLAUDE.md**: API configuration help
4. **Check .env**: Make sure `ANTHROPIC_API_KEY` is set

## Time Estimates

- Setup: ~5 minutes
- First run: ~30 seconds
- Conversation response: ~2-4 seconds
- Each interaction: ~3 seconds

Enjoy chatting with Buddy! 🐕💚
