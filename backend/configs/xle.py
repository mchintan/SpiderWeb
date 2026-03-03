XLE_CONFIG = {
    "name": "XLE",
    "label": "Energy Select SPDR",
    "etf": {"id": "XLE", "type": "etf", "label": "XLE ETF"},
    "commodity_node": {"id": "WTI", "type": "macro", "label": "WTI Crude Oil"},
    "holdings": [
        {"id": "XOM", "label": "ExxonMobil",    "weight": 0.22, "beta": 1.05},
        {"id": "CVX", "label": "Chevron",        "weight": 0.18, "beta": 1.10},
        {"id": "COP", "label": "ConocoPhillips", "weight": 0.08, "beta": 1.25},
        {"id": "SLB", "label": "Schlumberger",   "weight": 0.05, "beta": 1.45},
        {"id": "EOG", "label": "EOG Resources",  "weight": 0.05, "beta": 1.30},
    ],
    "macro_nodes": [
        {"id": "NATGAS", "type": "macro", "label": "Natural Gas"},
        {"id": "DXY_E",  "type": "macro", "label": "US Dollar Index"},
        {"id": "FED_E",  "type": "macro", "label": "Fed Funds Rate"},
    ],
    "supply_nodes": [
        {"id": "OPEC",     "type": "supply", "label": "OPEC Policy",       "cost_pct": 0.30, "half_life": 30, "subst": 0.10},
        {"id": "SHALE",    "type": "supply", "label": "Shale Production",  "cost_pct": 0.25, "half_life": 14, "subst": 0.20},
        {"id": "REFINING", "type": "supply", "label": "Refining Capacity", "cost_pct": 0.15, "half_life": 60, "subst": 0.15},
        {"id": "DRILLING", "type": "supply", "label": "Rig Count",         "cost_pct": 0.15, "half_life": 21, "subst": 0.25},
        {"id": "PIPELINE", "type": "supply", "label": "Pipeline Capacity", "cost_pct": 0.15, "half_life": 90, "subst": 0.10},
    ],
    "demand_nodes": [
        {"id": "TRANSPORT", "type": "demand", "label": "Transportation", "share": 0.45, "half_life": 30, "lead": 45},
        {"id": "IND_OIL",   "type": "demand", "label": "Industrial",     "share": 0.25, "half_life": 45, "lead": 60},
        {"id": "HEATING",   "type": "demand", "label": "Heating",        "share": 0.15, "half_life": 60, "lead": 30},
        {"id": "PETROCHEM", "type": "demand", "label": "Petrochemicals", "share": 0.15, "half_life": 30, "lead": 45},
    ],
    "macro_edges": [
        {"from": "DXY_E",  "to": "WTI",   "weight": 0.45, "sign": -1, "half_life": 7,  "conf": 0.80, "subst": 0},
        {"from": "FED_E",  "to": "DXY_E", "weight": 0.40, "sign":  1, "half_life": 30, "conf": 0.70, "subst": 0},
        {"from": "FED_E",  "to": "WTI",   "weight": 0.20, "sign": -1, "half_life": 30, "conf": 0.60, "subst": 0},
        {"from": "NATGAS", "to": "WTI",   "weight": 0.30, "sign":  1, "half_life": 14, "conf": 0.55, "subst": 0},
    ],
    "supply_overrides": {},
    "correlation_priors": {
        "WTI,DXY_E": -0.55, "WTI,XOM": 0.75, "WTI,CVX": 0.72,
        "WTI,COP": 0.70, "WTI,SLB": 0.65, "WTI,EOG": 0.68,
        "XOM,CVX": 0.80, "NATGAS,WTI": 0.40,
    },
    "backtest_events": [
        {"date": "2024-04-01", "title": "OPEC surprise cut",       "node": "OPEC",      "sentiment": -0.8, "expected": {"WTI": 0.08, "XOM": 0.10, "XLE": 0.09}},
        {"date": "2024-07-15", "title": "China demand slump",      "node": "IND_OIL",   "sentiment": -0.6, "expected": {"WTI": -0.05, "XOM": -0.04, "XLE": -0.04}},
        {"date": "2025-01-10", "title": "Permian record output",   "node": "SHALE",     "sentiment": 0.7,  "expected": {"WTI": -0.06, "XOM": -0.03, "XLE": -0.04}},
        {"date": "2025-05-20", "title": "EV adoption accelerates", "node": "TRANSPORT", "sentiment": -0.5, "expected": {"WTI": -0.04, "XLE": -0.03}},
    ],
}
