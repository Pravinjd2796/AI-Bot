import logging
import re
from typing import Optional, List
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)

class DogProfile(BaseModel):
    """Pydantic model for dog information extracted from conversation."""
    name: Optional[str] = Field(None, description="Dog's name")
    breed: Optional[str] = Field(None, description="Dog breed")
    age: Optional[int] = Field(None, description="Dog age in years")
    size: Optional[str] = Field(None, description="Dog size: small, medium, large")
    weight: Optional[float] = Field(None, description="Dog weight in lbs")
    health_conditions: Optional[list] = Field(None, description="Known health issues")
    allergies: Optional[list] = Field(None, description="Known allergies or sensitivities")
    current_food: Optional[str] = Field(None, description="Current food brand")
    owner_goals: Optional[list] = Field(None, description="Owner goals (e.g., weight loss, shinier coat)")
    food_preference: Optional[List[str]] = Field(None, description="Preferred food types: chicken, beef, salmon, turkey, treats")

    def to_filters(self) -> dict:
        """Convert dog profile to RAG filter parameters."""
        filters = {}
        
        # Map age to age category
        if self.age:
            if self.age < 1:
                filters["dog_age"] = "puppy"
            elif self.age < 7:
                filters["dog_age"] = "adult"
            else:
                filters["dog_age"] = "senior"
        
        # Map weight/size to size category
        if self.size:
            filters["dog_size"] = self.size
        elif self.weight:
            if self.weight < 25:
                filters["dog_size"] = "small"
            elif self.weight < 60:
                filters["dog_size"] = "medium"
            else:
                filters["dog_size"] = "large"
        
        if self.food_preference:
            filters["food_preferences"] = self.food_preference

        return filters

    def to_context_string(self) -> str:
        """Convert profile to string for LLM context."""
        parts = []
        if self.name:
            parts.append(f"Name: {self.name}")
        if self.breed:
            parts.append(f"Breed: {self.breed}")
        if self.age:
            parts.append(f"Age: {self.age} years")
        if self.size:
            parts.append(f"Size: {self.size}")
        if self.health_conditions:
            parts.append(f"Health conditions: {', '.join(self.health_conditions)}")
        if self.allergies:
            parts.append(f"Allergies/sensitivities: {', '.join(self.allergies)}")
        if self.owner_goals:
            parts.append(f"Owner goals: {', '.join(self.owner_goals)}")
        if self.food_preference:
            parts.append(f"Food preferences: {', '.join(self.food_preference)}")

        return "\n".join(parts) if parts else "No profile information yet"

    def extract_from_message(self, message: str) -> None:
        """Extract dog information from user message."""
        message_lower = message.lower()
        
        # Age extraction (e.g., "he's 3 years old", "3 yo dog")
        age_match = re.search(r'(\d+)\s*(?:year|yo|years old)', message_lower)
        if age_match and not self.age:
            self.age = int(age_match.group(1))
        
        # Size keywords
        if any(word in message_lower for word in ["small", "tiny", "chihuahua", "yorkie", "shih tzu"]):
            if not self.size:
                self.size = "small"
        elif any(word in message_lower for word in ["large", "big", "german shepherd", "labrador", "golden"]):
            if not self.size:
                self.size = "large"
        elif any(word in message_lower for word in ["medium"]):
            if not self.size:
                self.size = "medium"
        
        # Health/allergy keywords
        health_keywords = {
            "sensitive stomach": "sensitive digestion",
            "sensitive tummy": "sensitive digestion",
            "allergies": "allergies",
            "allergy": "allergies",
            "digestive": "digestive issues",
            "itchy": "itchy skin",
            "grain free": "grain sensitivity",
        }
        
        for keyword, condition in health_keywords.items():
            if keyword in message_lower:
                if not self.health_conditions:
                    self.health_conditions = []
                if condition not in self.health_conditions:
                    self.health_conditions.append(condition)
        
        # Food preference from intake form line: "Food Preference: chicken, treats"
        fp_match = re.search(r'food preference:\s*(.+)', message_lower)
        if fp_match:
            raw = fp_match.group(1).strip()
            valid = {"chicken", "beef", "salmon", "turkey", "treats"}
            parsed = [t.strip() for t in raw.split(",") if t.strip() in valid]
            if parsed:
                self.food_preference = parsed

        # Goal keywords
        goal_keywords = {
            "weight": "weight management",
            "energy": "more energy",
            "coat": "shinier coat",
            "digestion": "better digestion",
            "teeth": "dental health",
        }
        
        for keyword, goal in goal_keywords.items():
            if keyword in message_lower:
                if not self.owner_goals:
                    self.owner_goals = []
                if goal not in self.owner_goals:
                    self.owner_goals.append(goal)
