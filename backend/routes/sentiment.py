from fastapi import APIRouter, HTTPException
from configs import get_config
from engine.graph import build_graph
from engine.propagation import propagate_impact
from services.sentiment import SentimentService
from models.schemas import (
    HeadlineRequest, HeadlineAnalysis,
    HeadlineImpactRequest, HeadlineImpactResponse,
)
from routes.propagate import trained_params_store

router = APIRouter()
sentiment_service = SentimentService()


@router.post("/analyze-headline", response_model=HeadlineAnalysis)
async def analyze_headline(req: HeadlineRequest):
    try:
        config = get_config(req.portfolio)
    except ValueError:
        raise HTTPException(status_code=404, detail=f"Portfolio '{req.portfolio}' not found")

    result = await sentiment_service.analyze(req.headline, config)
    return HeadlineAnalysis(**result)


@router.post("/headline-impact", response_model=HeadlineImpactResponse)
async def headline_impact(req: HeadlineImpactRequest):
    """Combined: analyze headline + auto-propagate impact."""
    try:
        config = get_config(req.portfolio)
    except ValueError:
        raise HTTPException(status_code=404, detail=f"Portfolio '{req.portfolio}' not found")

    # Step 1: Analyze headline with LLM
    analysis = await sentiment_service.analyze(req.headline, config)

    # Step 2: Apply overrides if provided
    source_node = req.override_node or analysis["suggested_node"]
    sentiment = req.override_sentiment if req.override_sentiment is not None else analysis["sentiment"]

    # Step 3: Build graph and propagate
    graph = build_graph(config)

    if source_node not in graph["nodes"]:
        raise HTTPException(status_code=400, detail=f"Node '{source_node}' not found")

    params = graph["edge_params"]
    if req.use_trained and req.portfolio in trained_params_store:
        params = trained_params_store[req.portfolio]

    impacts = propagate_impact(
        graph["nodes"], graph["edges"], params,
        source_node, sentiment, req.days_since,
    )

    etf_id = config["etf"]["id"]

    return HeadlineImpactResponse(
        analysis=HeadlineAnalysis(**analysis),
        impacts=impacts,
        portfolio_impact=impacts.get(etf_id, 0.0),
        impacted_count=sum(1 for v in impacts.values() if abs(v) > 0.001),
    )
