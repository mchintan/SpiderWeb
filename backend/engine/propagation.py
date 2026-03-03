import math
from collections import deque


def softplus(x: float) -> float:
    """Softplus activation: log(1 + exp(x)), clamped for numerical stability."""
    return math.log(1 + math.exp(min(x, 20)))


def propagate_impact(
    nodes: dict,
    edges: list,
    edge_params: dict,
    source_id: str,
    sentiment: float,
    days_since: int = 0,
    max_depth: int = 4,
    alpha: float = 2.0,
) -> dict[str, float]:
    """
    BFS impact propagation through graph.

    Formula per edge:
        raw = impact(A) * beta * sign
        activated = tanh(raw / alpha) * alpha
        decayed = activated * conf * (1 - 0.5*subst) * 2^(-days_since / half_life)

    Args:
        nodes: Node lookup dict
        edges: List of edge dicts with 'from', 'to', 'id'
        edge_params: Edge parameter lookup by edge id
        source_id: Starting node for propagation
        sentiment: Initial impact value (-1 to +1)
        days_since: Days since event for decay
        max_depth: Maximum BFS depth
        alpha: Activation scale parameter

    Returns:
        Dict mapping node_id -> impact value
    """
    if source_id not in nodes:
        return {}

    impacts = {source_id: sentiment}
    visited = {source_id}
    queue = deque([(source_id, 0)])

    # Build adjacency: from -> list of edges
    adj = {}
    for e in edges:
        adj.setdefault(e["from"], []).append(e)

    while queue:
        node_id, depth = queue.popleft()
        if depth >= max_depth:
            continue

        for edge in adj.get(node_id, []):
            p = edge_params[edge["id"]]
            beta = p["prior_weight"] if p["fixed"] else softplus(p["log_weight"])

            raw = impacts[node_id] * beta * p["sign"]
            activated = math.tanh(raw / alpha) * alpha
            decay = math.pow(2, -days_since / max(p["half_life"], 0.01))
            decayed = activated * p["conf"] * (1 - 0.5 * p["subst"]) * decay

            target = edge["to"]
            impacts[target] = impacts.get(target, 0) + decayed

            if target not in visited:
                visited.add(target)
                queue.append((target, depth + 1))

    return impacts
