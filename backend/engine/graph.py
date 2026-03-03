import math


def build_graph(config: dict) -> dict:
    """Build graph from portfolio config. Returns {nodes, edges, edge_params}."""
    nodes = {}
    edges = []
    edge_params = {}

    etf = config["etf"]
    commodity = config["commodity_node"]

    # ETF node
    nodes[etf["id"]] = {**etf, "weight": 1.0}

    # Commodity / central price node
    nodes[commodity["id"]] = {**commodity}

    # Holdings
    for h in config["holdings"]:
        nodes[h["id"]] = {"id": h["id"], "type": "holding", "label": h["label"],
                          "weight": h["weight"], "beta": h["beta"]}

        # holding -> ETF (fixed weight = portfolio weight * beta)
        eid = f"{h['id']}->{etf['id']}"
        edges.append({"id": eid, "from": h["id"], "to": etf["id"], "fixed": True})
        prior = h["weight"] * h["beta"]
        edge_params[eid] = {
            "log_weight": _inv_softplus(prior),
            "prior_weight": prior,
            "sign": 1, "half_life": 1, "conf": 1.0, "subst": 0, "fixed": True,
        }

        # commodity -> holding (via beta)
        eid2 = f"{commodity['id']}->{h['id']}"
        edges.append({"id": eid2, "from": commodity["id"], "to": h["id"]})
        w = h["beta"] * 0.1
        edge_params[eid2] = {
            "log_weight": _inv_softplus(w),
            "prior_weight": w,
            "sign": 1, "half_life": 7, "conf": 0.85, "subst": 0, "fixed": False,
        }

    # Macro nodes + edges
    for n in config["macro_nodes"]:
        nodes[n["id"]] = {**n}

    for e in config["macro_edges"]:
        eid = f"{e['from']}->{e['to']}"
        edges.append({"id": eid, "from": e["from"], "to": e["to"]})
        edge_params[eid] = {
            "log_weight": _inv_softplus(e["weight"]),
            "prior_weight": e["weight"],
            "sign": e["sign"], "half_life": e["half_life"],
            "conf": e["conf"], "subst": e.get("subst", 0), "fixed": False,
        }

    # Supply nodes -> all holdings
    for s in config["supply_nodes"]:
        nodes[s["id"]] = {**s}
        for h in config["holdings"]:
            override_key = f"{s['id']}->{h['id']}"
            w = config["supply_overrides"].get(override_key, s["cost_pct"] * 0.5)
            edges.append({"id": override_key, "from": s["id"], "to": h["id"]})
            edge_params[override_key] = {
                "log_weight": _inv_softplus(w),
                "prior_weight": w,
                "sign": -1, "half_life": s["half_life"],
                "conf": 0.70, "subst": s["subst"], "fixed": False,
            }

    # Demand nodes -> commodity
    for d in config["demand_nodes"]:
        nodes[d["id"]] = {**d}
        eid = f"{d['id']}->{commodity['id']}"
        edges.append({"id": eid, "from": d["id"], "to": commodity["id"]})
        edge_params[eid] = {
            "log_weight": _inv_softplus(d["share"]),
            "prior_weight": d["share"],
            "sign": 1, "half_life": d["half_life"],
            "conf": 0.75, "subst": 0, "fixed": False,
        }

    return {"nodes": nodes, "edges": edges, "edge_params": edge_params}


def _inv_softplus(y: float) -> float:
    """Inverse softplus: returns x such that softplus(x) = y."""
    if y <= 0:
        return -10.0
    return math.log(math.exp(y) - 1) if y < 20 else y
