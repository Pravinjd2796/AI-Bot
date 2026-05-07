import logging
from typing import List, Dict, Any, Optional
import chromadb

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class ProductRetriever:
    def __init__(self, persist_dir: str = "./data/chroma_db"):
        """Initialize the product retriever."""
        self.persist_dir = persist_dir
        
        # Initialize Chroma client with new API
        self.client = chromadb.PersistentClient(path=persist_dir)
        
        # Get collections
        try:
            self.products_collection = self.client.get_collection("freshpet_products")
            self.knowledge_collection = self.client.get_collection("freshpet_knowledge")
        except Exception as e:
            logger.warning(f"Collections not found: {e}")
            self.products_collection = None
            self.knowledge_collection = None

    def retrieve_products(
        self,
        query: str,
        dog_size: Optional[str] = None,
        dog_age: Optional[str] = None,
        food_preferences: Optional[List[str]] = None,
        top_k: int = 5
    ) -> List[Dict[str, Any]]:
        """
        Retrieve relevant products with optional metadata filters.
        
        Args:
            query: Search query
            dog_size: Filter by dog size (small, medium, large, all)
            dog_age: Filter by dog age (puppy, adult, senior, all)
            top_k: Number of results to return
        
        Returns:
            List of products with metadata and similarity scores
        """
        if not self.products_collection:
            logger.warning("Products collection not initialized")
            return []
        
        try:
            # Build where filters
            where_filters = []
            if dog_size and dog_size != "all":
                where_filters.append({"suitable_dog_size": {"$in": [dog_size, "all"]}})
            if dog_age and dog_age != "all":
                where_filters.append({"suitable_dog_age": {"$in": [dog_age, "all"]}})
            if food_preferences:
                protein_prefs = [fp for fp in food_preferences if fp != "treats"]
                has_treats = "treats" in food_preferences
                food_conditions = []
                if protein_prefs:
                    food_conditions.append({"protein_source": {"$in": protein_prefs}})
                if has_treats:
                    food_conditions.append({"category": {"$eq": "treats"}})
                if food_conditions:
                    if len(food_conditions) == 1:
                        where_filters.append(food_conditions[0])
                    else:
                        where_filters.append({"$or": food_conditions})
            
            # Build where clause
            where = None
            if where_filters:
                where = {"$and": where_filters} if len(where_filters) > 1 else where_filters[0]
            
            # Query with filters
            results = self.products_collection.query(
                query_texts=[query],
                n_results=top_k,
                where=where,
            )
            
            # Format results
            products = []
            if results["ids"] and len(results["ids"]) > 0:
                for i, id_ in enumerate(results["ids"][0]):
                    products.append({
                        "id": id_,
                        "content": results["documents"][0][i],
                        "metadata": results["metadatas"][0][i],
                        "score": results["distances"][0][i],
                    })
            
            return products
        except Exception as e:
            logger.error(f"Error retrieving products: {e}")
            return []

    def retrieve_knowledge(self, query: str, top_k: int = 3) -> List[Dict[str, Any]]:
        """Retrieve relevant knowledge base documents."""
        if not self.knowledge_collection:
            logger.warning("Knowledge collection not initialized")
            return []
        
        try:
            results = self.knowledge_collection.query(
                query_texts=[query],
                n_results=top_k,
            )
            
            knowledge = []
            if results["ids"] and len(results["ids"]) > 0:
                for i, id_ in enumerate(results["ids"][0]):
                    knowledge.append({
                        "id": id_,
                        "content": results["documents"][0][i],
                        "metadata": results["metadatas"][0][i],
                        "score": results["distances"][0][i],
                    })
            
            return knowledge
        except Exception as e:
            logger.error(f"Error retrieving knowledge: {e}")
            return []
