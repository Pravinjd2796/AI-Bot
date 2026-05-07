#!/usr/bin/env python3
"""Standalone RAG ingest script."""
import asyncio
import sys
sys.path.insert(0, "..")

from backend.rag.ingest import RAGPipeline

async def main():
    pipeline = RAGPipeline()
    pipeline.ingest_products()
    
    # Sample knowledge
    sample_knowledge = """
    Freshpet is committed to providing fresh, never frozen dog food. Our recipes are gently cooked
    to preserve nutrients. We source high-quality proteins and vegetables. Each recipe is complete
    and balanced according to AAFCO standards. Fresh food can improve coat health, digestion, and
    overall energy levels in dogs. Our refrigerated meals stay fresh in your dog's refrigerator
    and are the perfect way to transition from kibble to fresh food.
    """
    pipeline.ingest_knowledge(sample_knowledge, "knowledge_base")
    print("RAG pipeline ingestion complete!")

if __name__ == "__main__":
    asyncio.run(main())
