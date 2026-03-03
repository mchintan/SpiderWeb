from .copp import COPP_CONFIG
from .xle import XLE_CONFIG

CONFIGS = {
    "COPP": COPP_CONFIG,
    "XLE": XLE_CONFIG,
}


def get_config(name: str) -> dict:
    if name not in CONFIGS:
        raise ValueError(f"Unknown portfolio: {name}. Available: {list(CONFIGS.keys())}")
    return CONFIGS[name]
