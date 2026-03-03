from fastapi import APIRouter, HTTPException
from configs import CONFIGS, get_config
from engine.graph import build_graph
from models.schemas import PortfolioSummary, GraphResponse

router = APIRouter()


@router.get("/portfolios", response_model=list[PortfolioSummary])
async def list_portfolios():
    result = []
    for name, config in CONFIGS.items():
        graph = build_graph(config)
        result.append(PortfolioSummary(
            name=config["name"],
            label=config["label"],
            holding_count=len(config["holdings"]),
            node_count=len(graph["nodes"]),
        ))
    return result


@router.get("/portfolio/{name}", response_model=GraphResponse)
async def get_portfolio(name: str):
    try:
        config = get_config(name)
    except ValueError:
        raise HTTPException(status_code=404, detail=f"Portfolio '{name}' not found")

    graph = build_graph(config)
    return GraphResponse(
        config=config,
        nodes=graph["nodes"],
        edges=graph["edges"],
        edge_params=graph["edge_params"],
    )
