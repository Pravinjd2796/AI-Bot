#!/usr/bin/env python3
"""
Freshpet Buddy — Verification Script
Checks that all components are set up correctly before running.
"""

import os
import sys
from pathlib import Path

def check(name: str, condition: bool, fix: str = "") -> bool:
    """Check a condition and print result."""
    status = "✓" if condition else "✗"
    print(f"{status} {name}")
    if not condition and fix:
        print(f"  → Fix: {fix}")
    return condition

def main():
    print("🐕 Freshpet Buddy — Setup Verification\n")
    
    all_good = True
    
    # Python version
    py_version = sys.version_info
    all_good &= check(
        f"Python {py_version.major}.{py_version.minor} (need 3.11+)",
        py_version >= (3, 11),
        "pip install python3.11"
    )
    
    # Backend structure
    backend_files = [
        "backend/main.py",
        "backend/config.py",
        "backend/requirements.txt",
        "backend/agent/buddy_agent.py",
        "backend/agent/dog_profile.py",
        "backend/agent/prompts.py",
        "backend/rag/ingest.py",
        "backend/rag/retriever.py",
        "backend/voice/stt.py",
        "backend/voice/tts.py",
        "backend/scraper/freshpet_scraper.py",
    ]
    
    print("\nBackend Files:")
    for f in backend_files:
        all_good &= check(f"  {f}", Path(f).exists(), f"Run: python scripts/setup.py")
    
    # Frontend structure
    frontend_files = [
        "frontend/src/app/page.tsx",
        "frontend/src/components/DogAvatar.tsx",
        "frontend/src/components/ChatPanel.tsx",
        "frontend/src/components/VoiceButton.tsx",
        "frontend/src/components/ProductCard.tsx",
        "frontend/src/hooks/useSocket.ts",
        "frontend/src/hooks/useAudioPlayback.ts",
    ]
    
    print("\nFrontend Files:")
    for f in frontend_files:
        all_good &= check(f"  {f}", Path(f).exists(), f"Run: npm install in frontend/")
    
    # Environment
    print("\nEnvironment:")
    env_exists = Path(".env").exists()
    all_good &= check(".env file", env_exists, "Run: cp .env.example .env")
    
    if env_exists:
        with open(".env") as f:
            env_content = f.read()
            has_api_key = "GOOGLE_API_KEY" in env_content and "AIza" in env_content
            all_good &= check(
                "  GOOGLE_API_KEY set",
                has_api_key,
                "Edit .env and add your API key from aistudio.google.com/app/apikey"
            )
    
    # Dependencies (check common ones)
    print("\nPython Packages:")
    try:
        import fastapi
        check("  fastapi", True)
    except ImportError:
        check("  fastapi", False, "Run: pip install -r backend/requirements.txt")
        all_good = False
    
    try:
        import google.generativeai
        check("  google.generativeai", True)
    except ImportError:
        check("  google.generativeai", False, "Run: pip install -r backend/requirements.txt")
        all_good = False
    
    try:
        import chromadb
        check("  chromadb", True)
    except ImportError:
        check("  chromadb", False, "Run: pip install -r backend/requirements.txt")
        all_good = False
    
    # Data directories
    print("\nData Directories:")
    all_good &= check("  data/", Path("backend/data").exists(), "Run: mkdir -p backend/data")
    all_good &= check("  data/products/", Path("backend/data/products").exists(), "Run: mkdir -p backend/data/products")
    
    # Node modules
    print("\nFrontend Packages:")
    all_good &= check(
        "  node_modules/",
        Path("frontend/node_modules").exists(),
        "Run: cd frontend && npm install"
    )
    
    # Summary
    print("\n" + "="*50)
    if all_good:
        print("✅ All checks passed! You're ready to run:")
        print("\nTerminal 1:")
        print("  cd backend && python -m uvicorn main:app --reload --port 8000")
        print("\nTerminal 2:")
        print("  cd frontend && npm run dev")
        print("\nThen open: http://localhost:3000")
    else:
        print("⚠️  Some checks failed. See above for fixes.")
        print("\nCommon issues:")
        print("  1. Run: pip install -r backend/requirements.txt")
        print("  2. Run: cd frontend && npm install")
        print("  3. Edit .env and add ANTHROPIC_API_KEY")
        sys.exit(1)

if __name__ == "__main__":
    main()
