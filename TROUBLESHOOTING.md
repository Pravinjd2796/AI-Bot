# Troubleshooting Guide

## Pre-Run Checklist

Run the verification script first:

```bash
cd /Users/pravinjadhav/Desktop/freshpet/AI\ Bot
python verify.py
```

Fix any issues, then proceed.

## Common Issues & Solutions

### 1. "ModuleNotFoundError: No module named 'fastapi'"

**Problem:** Dependencies not installed

**Solution:**
```bash
cd backend
pip install -r requirements.txt
```

**Verify:**
```bash
pip list | grep fastapi
```

---

### 2. "ANTHROPIC_API_KEY not set" or "Authentication failed"

**Problem:** Missing or invalid API key

**Solution:**
1. Go to https://console.anthropic.com/api_keys
2. Create a new API key (copy the full key)
3. Edit `.env`:
   ```
   ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxx
   ```
4. Restart backend server

**Verify:**
```bash
grep ANTHROPIC_API_KEY .env
echo $ANTHROPIC_API_KEY  # Should show key
```

---

### 3. "Connection refused" on frontend

**Problem:** Backend not running or wrong port

**Solution:**
1. Check backend is running (Terminal 1 should show: "Application startup complete")
2. Verify port 8000 is not blocked:
   ```bash
   lsof -i :8000
   ```
3. If port is in use, kill it:
   ```bash
   kill -9 $(lsof -t -i:8000)
   ```

**Verify:**
```bash
curl http://localhost:8000/health
# Should return: {"status":"healthy","version":"1.0"}
```

---

### 4. Microphone not working

**Problem:** Browser permission or device issue

**Solution:**

1. **Check browser permission:**
   - Look for microphone icon in address bar
   - Click it and select "Allow"

2. **Check system microphone:**
   - System Preferences → Sound → Input
   - Make sure your mic is selected and not muted

3. **Test in browser console:**
   ```javascript
   navigator.mediaDevices.getUserMedia({audio: true})
     .then(stream => console.log("Mic works!"))
     .catch(err => console.log("Mic error:", err))
   ```

4. **Try typing instead:**
   - Use text input at bottom if voice doesn't work
   - All features work with text

---

### 5. No audio output from Buddy

**Problem:** TTS not working or audio not playing

**Solution:**

1. **Check volume:**
   - Is your Mac volume muted? (Check menu bar)
   - Is browser volume muted? (Check tab audio icon)

2. **Check browser audio:**
   - Open DevTools (F12)
   - Go to Console
   - Type: `new Audio('https://www.soundjay.com/button/beep-07.mp3').play()`
   - Should hear a beep

3. **Check TTS is running:**
   - Look at backend logs, should see "Synthesizing: ..."
   - Check browser Network tab for `agent_response` event with `audio_base64`

4. **Try refreshing:**
   - Refresh frontend page (Cmd+R)
   - Clear cache (Cmd+Shift+Delete)

---

### 6. Backend crashes on startup

**Problem:** Import or configuration error

**Solution:**

1. **Check Python version:**
   ```bash
   python --version  # Should be 3.11 or higher
   ```

2. **Check all dependencies:**
   ```bash
   pip install -r backend/requirements.txt
   ```

3. **Check working directory:**
   ```bash
   pwd  # Should be /Users/pravinjadhav/Desktop/freshpet/AI\ Bot/backend
   ```

4. **Check for syntax errors:**
   ```bash
   python -m py_compile main.py
   python -m py_compile agent/buddy_agent.py
   ```

5. **Run with verbose output:**
   ```bash
   python -m uvicorn main:app --reload --port 8000 --log-level debug
   ```

---

### 7. "ChromaDB not persisting"

**Problem:** Vector database not saving between restarts

**Solution:**

1. **Check directory exists:**
   ```bash
   ls -la data/chroma_db/
   # Should show files like index, collections, etc.
   ```

2. **Check permissions:**
   ```bash
   chmod 755 data/chroma_db
   ```

3. **Check CHROMA_PERSIST_DIR in .env:**
   ```bash
   grep CHROMA_PERSIST_DIR .env
   ```

4. **Re-ingest products:**
   ```bash
   cd backend
   python -c "from rag.ingest import RAGPipeline; RAGPipeline().ingest_products()"
   ```

---

### 8. Frontend won't start

**Problem:** npm dependencies or Next.js issue

**Solution:**

1. **Check Node version:**
   ```bash
   node --version  # Should be 18 or higher
   ```

2. **Clean install:**
   ```bash
   cd frontend
   rm -rf node_modules package-lock.json .next
   npm install
   npm run dev
   ```

3. **Check for port conflict:**
   ```bash
   lsof -i :3000
   # Kill if needed: kill -9 <PID>
   ```

4. **Clear Next.js cache:**
   ```bash
   rm -rf frontend/.next
   npm run dev
   ```

---

### 9. Buddy not responding to questions

**Problem:** Agent not processing messages correctly

**Solution:**

1. **Check backend logs:** Look for errors in Terminal 1
2. **Check Socket.IO connection:** Frontend should show "🟢 Connected"
3. **Check message format:** Type simple message first (not special characters)
4. **Check API rate limits:** If sending many messages, might hit rate limit
   - Wait a moment and try again

---

### 10. Dog avatar not animating

**Problem:** SVG rendering or state issue

**Solution:**

1. **Check browser console:** F12 → Console, look for JS errors
2. **Verify avatar renders:** Should see golden dog face
3. **Test animation:**
   - Speak to trigger "listening" state
   - Should see avatar change
4. **Check CSS:** Tailwind animations might not load
   ```bash
   # In frontend, check tailwind is working:
   npm run dev
   # Check console for CSS errors
   ```

---

### 11. Products not showing up

**Problem:** RAG retrieval failing

**Solution:**

1. **Check products are in database:**
   ```bash
   cd backend
   python -c "
   from rag.retriever import ProductRetriever
   r = ProductRetriever()
   products = r.retrieve_products('chicken')
   print(f'Found {len(products)} products')
   "
   ```

2. **Check products directory:**
   ```bash
   ls -l backend/data/products/
   # Should have JSON files
   ```

3. **Re-ingest if needed:**
   ```bash
   cd backend
   python -c "from rag.ingest import RAGPipeline; RAGPipeline().ingest_products()"
   ```

---

### 12. "CORS error" or "blocked by browser"

**Problem:** Cross-origin request issue

**Solution:**

Make sure frontend and backend are on correct ports:
- Frontend: http://localhost:3000 ✓
- Backend: http://localhost:8000 ✓

Check backend CORS settings in `main.py`:
```python
# Should allow localhost:3000
allow_origins=["localhost", "localhost:3000", "127.0.0.1:3000"]
```

---

## Debug Mode

### Enable Detailed Logging

**Backend:**
```bash
python -m uvicorn main:app --reload --port 8000 --log-level debug
```

**Frontend:**
Open DevTools (F12) and check Console tab for errors

### Test API Manually

```bash
# Test health
curl http://localhost:8000/health

# Test search
curl "http://localhost:8000/api/products/search?q=chicken"

# Test chat
curl -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Hi"}'
```

### Test Socket.IO Connection

In browser console:
```javascript
const socket = io('http://localhost:8000');
socket.on('connect', () => console.log('Connected!'));
socket.emit('text_message', {text: 'Hello'});
socket.on('agent_response', (data) => console.log('Response:', data));
```

---

## Getting More Help

1. **Check logs:** Always look at terminal output first
2. **Read README.md:** Full documentation
3. **See CLAUDE.md:** API configuration help
4. **See QUICKSTART.md:** Quick reference guide
5. **Check browser console:** F12 → Console tab

---

## Performance Tips

- **Slow response?**
  - Claude API is cloud-based, expect 1-2s response time
  - Check internet connection
  - Check Anthropic API status: https://status.anthropic.com/

- **Slow STT?**
  - Faster-whisper is using CPU, not GPU
  - Speech on M2 should be <1s per 10s audio
  - Make sure `compute_type=int8` in config

- **Slow TTS?**
  - Edge-TTS streams audio
  - Normal: ~500ms for typical response
  - If slower, check internet connection

---

## Still Stuck?

1. Run `python verify.py` to check setup
2. Check all three sections:
   - Backend logs (Terminal 1)
   - Frontend console (F12)
   - System logs (`system_log show` in Terminal)
3. Try fresh start:
   ```bash
   # Stop all servers (Ctrl+C)
   # In project root:
   python verify.py
   # Fix any issues
   # Restart both terminals
   ```

Remember: The app is fully functional! Most issues are setup-related.
