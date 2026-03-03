import json
import logging

logger = logging.getLogger(__name__)

# Keyword heuristic fallback mapping
KEYWORD_MAP = {
    "copper": ("CU_SPOT", 1),
    "cu ": ("CU_SPOT", 1),
    "dollar": ("DXY", 1),
    "dxy": ("DXY", 1),
    "usd": ("DXY", 1),
    "china": ("CHINA_PMI", 1),
    "beijing": ("CHINA_PMI", 1),
    "fed": ("FED_RATE", 1),
    "rate": ("FED_RATE", 1),
    "inventory": ("INVENTORY", -1),
    "stockpile": ("INVENTORY", -1),
    "lme": ("INVENTORY", -1),
    "drought": ("WATER", -1),
    "water": ("WATER", -1),
    "diesel": ("DIESEL", -1),
    "fuel": ("DIESEL", -1),
    "electricity": ("ELECTRICITY", -1),
    "energy cost": ("ELECTRICITY", -1),
    "permit": ("PERMITS", -1),
    "regulation": ("PERMITS", -1),
    "panama": ("FM", -1),
    "first quantum": ("FM", -1),
    "grasberg": ("FCX", -1),
    "freeport": ("FCX", -1),
    "ev": ("EV_AUTO", 1),
    "electric vehicle": ("EV_AUTO", 1),
    "data center": ("AI_DC", 1),
    "ai": ("AI_DC", 1),
    "construction": ("CONSTRUCTION", 1),
    "infrastructure": ("CONSTRUCTION", 1),
    "grid": ("POWER_GRID", 1),
    "renewable": ("RENEWABLES", 1),
    "solar": ("RENEWABLES", 1),
    "wind": ("RENEWABLES", 1),
    "defense": ("DEFENSE", 1),
    "military": ("DEFENSE", 1),
    "tariff": ("CU_SPOT", 1),
    "oil": ("WTI", 1),
    "crude": ("WTI", 1),
    "wti": ("WTI", 1),
    "opec": ("OPEC", -1),
    "shale": ("SHALE", 1),
    "natural gas": ("NATGAS", 1),
    "transport": ("TRANSPORT", 1),
}

# Sentiment keywords
POSITIVE_WORDS = {"surge", "rally", "boom", "growth", "increase", "rise", "strong",
                  "bullish", "record", "high", "stimulus", "buildout", "expansion",
                  "demand", "shortage", "low stocks", "acceleration"}
NEGATIVE_WORDS = {"crash", "decline", "drop", "fall", "weak", "bearish", "low",
                  "closure", "shutdown", "drought", "spike", "crisis", "slump",
                  "cut", "tariff", "restriction", "mudslide", "disaster"}


class SentimentService:
    """Headline analysis using Ollama LLM with keyword heuristic fallback."""

    def __init__(self, model: str = "llama3.2"):
        self.model = model
        self._ollama_available = None

    async def _check_ollama(self) -> bool:
        if self._ollama_available is not None:
            return self._ollama_available
        try:
            import ollama
            ollama.list()
            self._ollama_available = True
        except Exception:
            self._ollama_available = False
            logger.warning("Ollama not available, falling back to keyword heuristic")
        return self._ollama_available

    async def analyze(self, headline: str, config: dict) -> dict:
        """Analyze headline and return {suggested_node, sentiment, confidence, reasoning}."""
        if await self._check_ollama():
            try:
                return await self._analyze_with_ollama(headline, config)
            except Exception as e:
                logger.warning(f"Ollama failed: {e}, falling back to keywords")

        return self._analyze_with_keywords(headline, config)

    async def _analyze_with_ollama(self, headline: str, config: dict) -> dict:
        import ollama

        # Build node list for the prompt
        all_nodes = []
        for n in config.get("macro_nodes", []):
            all_nodes.append(f"{n['id']} ({n['label']}, type: macro)")
        all_nodes.append(f"{config['commodity_node']['id']} ({config['commodity_node']['label']}, type: macro)")
        for n in config.get("supply_nodes", []):
            all_nodes.append(f"{n['id']} ({n['label']}, type: supply)")
        for n in config.get("demand_nodes", []):
            all_nodes.append(f"{n['id']} ({n['label']}, type: demand)")
        for h in config.get("holdings", []):
            all_nodes.append(f"{h['id']} ({h['label']}, type: holding)")

        node_list = "\n".join(f"  - {n}" for n in all_nodes)

        prompt = f"""You are a financial analyst. Given a news headline, determine which node in an investment graph it most directly impacts and the sentiment.

Portfolio: {config['name']} — {config['label']}

Available nodes:
{node_list}

Headline: "{headline}"

Respond in EXACTLY this JSON format, nothing else:
{{"node": "NODE_ID", "sentiment": 0.5, "confidence": 0.8, "reasoning": "Brief explanation"}}

Rules:
- node: The most directly impacted node ID from the list above
- sentiment: Float from -1.0 (very bearish) to +1.0 (very bullish) for that node
- confidence: Float from 0.0 to 1.0 indicating how certain you are
- reasoning: One sentence explaining why
- For supply nodes, positive sentiment means the supply input INCREASED IN COST (negative for companies)
- For macro nodes like DXY, positive sentiment means the index/value INCREASED"""

        response = ollama.chat(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
            format="json",
        )

        result = json.loads(response["message"]["content"])

        # Validate node exists
        valid_ids = set()
        valid_ids.add(config["commodity_node"]["id"])
        for group in ["macro_nodes", "supply_nodes", "demand_nodes"]:
            for n in config.get(group, []):
                valid_ids.add(n["id"])
        for h in config.get("holdings", []):
            valid_ids.add(h["id"])

        node = result.get("node", "")
        if node not in valid_ids:
            # Try keyword fallback
            return self._analyze_with_keywords(headline, config)

        return {
            "suggested_node": node,
            "sentiment": max(-1, min(1, float(result.get("sentiment", 0)))),
            "confidence": max(0, min(1, float(result.get("confidence", 0.5)))),
            "reasoning": result.get("reasoning", "LLM analysis"),
        }

    def _analyze_with_keywords(self, headline: str, config: dict) -> dict:
        """Simple keyword-based fallback analysis."""
        headline_lower = headline.lower()

        # Find matching node
        best_node = None
        best_sign = 1
        for keyword, (node_id, sign) in KEYWORD_MAP.items():
            if keyword in headline_lower:
                # Check node exists in this config
                valid_ids = {config["commodity_node"]["id"]}
                for group in ["macro_nodes", "supply_nodes", "demand_nodes"]:
                    for n in config.get(group, []):
                        valid_ids.add(n["id"])
                for h in config.get("holdings", []):
                    valid_ids.add(h["id"])

                if node_id in valid_ids:
                    best_node = node_id
                    best_sign = sign
                    break

        if not best_node:
            best_node = config["commodity_node"]["id"]
            best_sign = 1

        # Determine sentiment magnitude from keywords
        pos_count = sum(1 for w in POSITIVE_WORDS if w in headline_lower)
        neg_count = sum(1 for w in NEGATIVE_WORDS if w in headline_lower)

        if pos_count > neg_count:
            sentiment = min(0.3 + pos_count * 0.2, 0.9) * best_sign
        elif neg_count > pos_count:
            sentiment = -min(0.3 + neg_count * 0.2, 0.9) * best_sign
        else:
            sentiment = 0.3 * best_sign

        return {
            "suggested_node": best_node,
            "sentiment": round(max(-1, min(1, sentiment)), 2),
            "confidence": 0.4,
            "reasoning": f"Keyword match (Ollama unavailable)",
        }
