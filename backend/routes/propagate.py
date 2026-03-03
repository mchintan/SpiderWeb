from fastapi import APIRouter, HTTPException
from configs import get_config
from engine.graph import build_graph
from engine.propagation import propagate_impact
from models.schemas import PropagateRequest, PropagateResponse

router = APIRouter()

# In-memory store for trained params per portfolio
trained_params_store: dict[str, dict] = {}


@router.post("/propagate", response_model=PropagateResponse)
async def propagate(req: PropagateRequest):
    try:
        config = get_config(req.portfolio)
    except ValueError:
        raise HTTPException(status_code=404, detail=f"Portfolio '{req.portfolio}' not found")

    graph = build_graph(config)

    if req.source_node not in graph["nodes"]:
        raise HTTPException(status_code=400, detail=f"Node '{req.source_node}' not found in graph")

    # Use trained params if available and requested
    params = graph["edge_params"]
    if req.use_trained and req.portfolio in trained_params_store:
        params = trained_params_store[req.portfolio]

    impacts = propagate_impact(
        graph["nodes"], graph["edges"], params,
        req.source_node, req.sentiment, req.days_since,
    )

    etf_id = config["etf"]["id"]
    portfolio_impact = impacts.get(etf_id, 0.0)
    impacted_count = sum(1 for v in impacts.values() if abs(v) > 0.001)

    return PropagateResponse(
        impacts=impacts,
        portfolio_impact=portfolio_impact,
        impacted_count=impacted_count,
    )
