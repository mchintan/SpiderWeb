import math
from fastapi import APIRouter, HTTPException
from configs import get_config
from engine.graph import build_graph
from engine.propagation import propagate_impact
from models.schemas import (
    BacktestRequest, BacktestEventResult, BacktestAllResponse,
)
from routes.propagate import trained_params_store

router = APIRouter()


def _run_backtest_event(config, graph, params, event, days_since=0):
    """Run a single backtest event and compute accuracy."""
    impacts = propagate_impact(
        graph["nodes"], graph["edges"], params,
        event["node"], event["sentiment"], days_since,
    )

    predictions = {}
    expected = event["expected"]
    sign_matches = 0
    total = 0
    total_ae = 0

    for node_id, expected_val in expected.items():
        pred_val = impacts.get(node_id, 0.0)
        predictions[node_id] = pred_val
        total += 1
        if math.copysign(1, pred_val) == math.copysign(1, expected_val) and abs(pred_val) > 0.001:
            sign_matches += 1
        total_ae += abs(pred_val - expected_val)

    return BacktestEventResult(
        event_title=event["title"],
        date=event["date"],
        predictions=predictions,
        expected=expected,
        directional_accuracy=sign_matches / max(total, 1),
        mae=total_ae / max(total, 1),
    )


@router.post("/backtest", response_model=BacktestEventResult)
async def backtest_single(req: BacktestRequest):
    try:
        config = get_config(req.portfolio)
    except ValueError:
        raise HTTPException(status_code=404, detail=f"Portfolio '{req.portfolio}' not found")

    events = config.get("backtest_events", [])
    if req.event_index is None or req.event_index >= len(events):
        raise HTTPException(status_code=400, detail="Invalid event index")

    graph = build_graph(config)
    params = graph["edge_params"]
    if req.use_trained and req.portfolio in trained_params_store:
        params = trained_params_store[req.portfolio]

    event = events[req.event_index]
    return _run_backtest_event(config, graph, params, event, req.days_since)


@router.post("/backtest/all", response_model=BacktestAllResponse)
async def backtest_all(req: BacktestRequest):
    try:
        config = get_config(req.portfolio)
    except ValueError:
        raise HTTPException(status_code=404, detail=f"Portfolio '{req.portfolio}' not found")

    graph = build_graph(config)
    params = graph["edge_params"]
    if req.use_trained and req.portfolio in trained_params_store:
        params = trained_params_store[req.portfolio]

    results = []
    total_accuracy = 0
    total_mae = 0

    for event in config.get("backtest_events", []):
        result = _run_backtest_event(config, graph, params, event, req.days_since)
        results.append(result)
        total_accuracy += result.directional_accuracy
        total_mae += result.mae

    n = max(len(results), 1)
    return BacktestAllResponse(
        results=results,
        overall_accuracy=total_accuracy / n,
        overall_mae=total_mae / n,
    )
