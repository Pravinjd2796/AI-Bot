import json
import logging
from pathlib import Path
from typing import List, Dict, Any
import chromadb
from sentence_transformers import SentenceTransformer

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class RAGPipeline:
    def __init__(self, persist_dir: str = "./data/chroma_db"):
        """Initialize the RAG pipeline with ChromaDB."""
        self.persist_dir = persist_dir
        Path(persist_dir).mkdir(parents=True, exist_ok=True)
        
        # Initialize Chroma client with new API
        self.client = chromadb.PersistentClient(path=persist_dir)
        
        # Load embedding model
        logger.info("Loading sentence-transformers model...")
        self.embedder = SentenceTransformer("all-MiniLM-L6-v2")
        
        # Get or create collections
        self.products_collection = self.client.get_or_create_collection(
            name="freshpet_products",
            metadata={"hnsw:space": "cosine"}
        )
        self.knowledge_collection = self.client.get_or_create_collection(
            name="freshpet_knowledge",
            metadata={"hnsw:space": "cosine"}
        )

    def ingest_products(self, products_dir: str = "./data/products") -> None:
        """Ingest product JSONs into ChromaDB."""
        products_path = Path(products_dir)
        if not products_path.exists():
            logger.warning(f"Products directory {products_dir} not found")
            return
        
        documents = []
        metadatas = []
        ids = []
        
        for json_file in products_path.glob("*.json"):
            with open(json_file) as f:
                product = json.load(f)
            
            # Create text chunk
            text = f"{product['product_name']}. {product['description']}. Ingredients: {', '.join(product['ingredients'])}"
            
            # Prepare metadata
            metadata = {
                "product_name": product["product_name"],
                "category": product["category"],
                "protein_source": product["protein_source"],
                "suitable_dog_size": product.get("suitable_dog_size", "all"),
                "suitable_dog_age": product.get("suitable_dog_age", "all"),
                "product_url": product.get("product_url", ""),
            }
            
            documents.append(text)
            metadatas.append(metadata)
            ids.append(json_file.stem)
        
        if documents:
            logger.info(f"Ingesting {len(documents)} products...")
            self.products_collection.add(
                documents=documents,
                metadatas=metadatas,
                ids=ids,
            )
            logger.info("Products ingested successfully!")

    def ingest_knowledge(self, knowledge_text: str, source: str) -> None:
        """Ingest knowledge base (blog, FAQ) into ChromaDB."""
        # Split knowledge into chunks
        chunks = self._chunk_text(knowledge_text, chunk_size=500)
        
        documents = []
        metadatas = []
        ids = []
        
        for i, chunk in enumerate(chunks):
            documents.append(chunk)
            metadatas.append({"source": source})
            ids.append(f"{source}_chunk_{i}")
        
        if documents:
            logger.info(f"Ingesting {len(documents)} knowledge chunks from {source}...")
            self.knowledge_collection.add(
                documents=documents,
                metadatas=metadatas,
                ids=ids,
            )
            logger.info(f"Knowledge from {source} ingested successfully!")

    @staticmethod
    def _chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> List[str]:
        """Split text into overlapping chunks."""
        chunks = []
        for i in range(0, len(text), chunk_size - overlap):
            chunk = text[i : i + chunk_size]
            if chunk.strip():
                chunks.append(chunk)
        return chunks

async def main():
    """Ingest sample data."""
    pipeline = RAGPipeline()
    pipeline.ingest_products()
    
    # Sample knowledge base
    sample_knowledge = """
    Freshpet is committed to providing fresh, never frozen dog food. Our recipes are gently cooked
    to preserve nutrients. We source high-quality proteins and vegetables. Each recipe is complete
    and balanced according to AAFCO standards. Fresh food can improve coat health, digestion, and
    overall energy levels in dogs.
    """
    pipeline.ingest_knowledge(sample_knowledge, "faq")

if __name__ == "__main__":
    import asyncio
    asyncio.run(main())
