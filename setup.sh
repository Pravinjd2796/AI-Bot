#!/bin/bash
# Quick setup script for Freshpet Buddy

set -e

echo "🐕 Freshpet Buddy — Setup Script"
echo "=================================="

# Check Python version
python_version=$(python3 --version 2>&1 | awk '{print $2}')
echo "✓ Python version: $python_version"

if [[ ! -d "venv" ]]; then
    echo "📦 Creating virtual environment..."
    python3 -m venv venv
fi

source venv/bin/activate
echo "✓ Virtual environment activated"

# Check if .env exists
if [[ ! -f ".env" ]]; then
    echo "📝 Creating .env from .env.example..."
    cp .env.example .env
    echo "⚠️  Please edit .env with your ANTHROPIC_API_KEY"
fi

# Install backend dependencies
echo "📥 Installing backend dependencies..."
cd backend
pip install -r requirements.txt > /dev/null 2>&1
echo "✓ Backend dependencies installed"

# Create data directories
mkdir -p data/products
mkdir -p data/chroma_db
echo "✓ Data directories created"

# Run scraper
echo "🔄 Running product scraper..."
python -c "
import asyncio
from scraper.freshpet_scraper import scrape_freshpet_products, save_products

asyncio.run(scrape_freshpet_products())
asyncio.run(save_products(__import__('scraper.freshpet_scraper', fromlist=['MOCK_PRODUCTS']).MOCK_PRODUCTS))
" 2>/dev/null || echo "⚠️  Scraper encountered an issue (expected if no network)"
echo "✓ Products ready"

# Ingest into RAG
echo "🗂️  Ingesting products into ChromaDB..."
python -c "
import asyncio
from rag.ingest import RAGPipeline

pipeline = RAGPipeline()
pipeline.ingest_products()
print('✓ RAG pipeline ready')
" 2>/dev/null || echo "⚠️  RAG ingest needs to be run manually"

cd ..

# Install frontend dependencies
echo "📥 Installing frontend dependencies..."
cd frontend
npm install > /dev/null 2>&1
echo "✓ Frontend dependencies installed"

cd ..

echo ""
echo "=================================="
echo "✅ Setup Complete!"
echo ""
echo "Next steps:"
echo ""
echo "Terminal 1 (Backend):"
echo "  cd backend && python -m uvicorn main:app --reload --port 8000"
echo ""
echo "Terminal 2 (Frontend):"
echo "  cd frontend && npm run dev"
echo ""
echo "Then open: http://localhost:3000"
echo ""
echo "Don't forget to set ANTHROPIC_API_KEY in .env! 🔑"
echo ""
