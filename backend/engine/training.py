import math
import torch
import torch.nn as nn
import numpy as np
from .graph import build_graph
from .propagation import softplus as py_softplus


def _make_positive_definite(corr):
    """Force correlation matrix to be positive-definite via eigenvalue clipping."""
    import warnings
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        n = corr.shape[0]
        corr = (corr + corr.T) / 2
        np.clip(corr, -0.99, 0.99, out=corr)
        np.fill_diagonal(corr, 1.0)
        eigvals, eigvecs = np.linalg.eigh(corr)
        eigvals = np.clip(eigvals, 0.01, None)
        result = eigvecs @ np.diag(eigvals) @ eigvecs.T
        d = np.sqrt(np.maximum(np.diag(result), 1e-10))
        result = result / np.outer(d, d)
        np.fill_diagonal(result, 1.0)
        # Clean any residual numerical artifacts
        result = np.nan_to_num(result, nan=0.0, posinf=1.0, neginf=-1.0)
        np.fill_diagonal(result, 1.0)
        return result


class TrainingEngine:
    """PyTorch-based training engine for graph edge weights."""

    def __init__(self, config: dict):
        self.config = config
        self.graph = build_graph(config)
        self.nodes = self.graph["nodes"]
        self.edges = self.graph["edges"]
        self.edge_params = self.graph["edge_params"]

        # Learnable parameters: log_weight for non-fixed edges
        self.learnable_edges = [
            e for e in self.edges if not self.edge_params[e["id"]].get("fixed", False)
        ]
        self.log_weights = {}
        self.priors = {}
        for e in self.learnable_edges:
            p = self.edge_params[e["id"]]
            self.log_weights[e["id"]] = torch.tensor(
                p["log_weight"], dtype=torch.float32, requires_grad=True
            )
            self.priors[e["id"]] = p["prior_weight"]

    def generate_synthetic_data(self, n_days: int = 200) -> tuple[np.ndarray, list[str]]:
        """Generate correlated returns via Cholesky decomposition."""
        config = self.config
        all_ids = (
            [config["commodity_node"]["id"]]
            + [h["id"] for h in config["holdings"]]
            + [n["id"] for n in config["macro_nodes"]]
        )
        n = len(all_ids)
        idx_map = {id_: i for i, id_ in enumerate(all_ids)}

        # Build correlation matrix with small off-diagonal defaults
        corr = np.eye(n, dtype=np.float64)
        for key, val in config.get("correlation_priors", {}).items():
            a, b = key.split(",")
            if a in idx_map and b in idx_map:
                corr[idx_map[a], idx_map[b]] = val
                corr[idx_map[b], idx_map[a]] = val

        # Force positive-definite and generate returns
        import warnings
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            corr = _make_positive_definite(corr)
            L = np.linalg.cholesky(corr + np.eye(n) * 1e-8)
            Z = np.random.randn(n_days, n)
            returns = (Z @ L.T) * 0.02  # daily vol ~ 2%
            returns = np.nan_to_num(returns, nan=0.0, posinf=0.05, neginf=-0.05)

        return returns, all_ids

    def _differentiable_propagate(self, source_idx: int, source_return: torch.Tensor,
                                   all_ids: list[str]) -> dict[str, torch.Tensor]:
        """Differentiable forward pass through graph for a single source."""
        impacts = {all_ids[source_idx]: source_return}
        visited = {all_ids[source_idx]}
        queue = [(all_ids[source_idx], 0)]
        alpha = 2.0

        adj = {}
        for e in self.edges:
            adj.setdefault(e["from"], []).append(e)

        while queue:
            node_id, depth = queue.pop(0)
            if depth >= 4:
                continue

            for edge in adj.get(node_id, []):
                p = self.edge_params[edge["id"]]
                if p.get("fixed", False):
                    beta = torch.tensor(p["prior_weight"], dtype=torch.float32)
                else:
                    beta = torch.nn.functional.softplus(self.log_weights[edge["id"]])

                raw = impacts[node_id] * beta * p["sign"]
                activated = torch.tanh(raw / alpha) * alpha
                decay_factor = p["conf"] * (1 - 0.5 * p["subst"])
                decayed = activated * decay_factor

                target = edge["to"]
                if target in impacts:
                    impacts[target] = impacts[target] + decayed
                else:
                    impacts[target] = decayed

                if target not in visited:
                    visited.add(target)
                    queue.append((target, depth + 1))

        return impacts

    def train(self, epochs: int = 100, prior_strength: float = 0.10,
              learning_rate: float = 0.005, on_progress=None) -> dict:
        """
        Train edge weights via SGD with PyTorch autograd.

        Returns dict with 'params' (updated edge_params) and 'losses' (per-epoch).
        """
        returns_data, all_ids = self.generate_synthetic_data(200)
        idx_map = {id_: i for i, id_ in enumerate(all_ids)}

        # Source nodes: macro, supply, demand
        source_ids = [
            n["id"] for n in (
                self.config["macro_nodes"]
                + self.config["supply_nodes"]
                + self.config["demand_nodes"]
            )
            if n["id"] in idx_map
        ]
        holding_ids = [h["id"] for h in self.config["holdings"]]

        params = list(self.log_weights.values())
        optimizer = torch.optim.SGD(params, lr=learning_rate)
        scheduler = torch.optim.lr_scheduler.StepLR(optimizer, step_size=30, gamma=0.8)

        losses = []
        returns_tensor = torch.tensor(returns_data, dtype=torch.float32)

        for epoch in range(epochs):
            optimizer.zero_grad()
            total_loss = torch.tensor(0.0)

            # Sample a batch of days for efficiency
            batch_size = min(50, len(returns_data))
            batch_indices = np.random.choice(len(returns_data), batch_size, replace=False)

            for day_idx in batch_indices:
                day_returns = returns_tensor[day_idx]

                for src_id in source_ids:
                    if src_id not in idx_map:
                        continue
                    src_return = day_returns[idx_map[src_id]]
                    if torch.abs(src_return) < 0.001:
                        continue

                    impacts = self._differentiable_propagate(
                        idx_map[src_id], src_return, all_ids
                    )

                    for h_id in holding_ids:
                        if h_id not in idx_map:
                            continue
                        predicted = impacts.get(h_id, torch.tensor(0.0))
                        actual = day_returns[idx_map[h_id]]
                        total_loss = total_loss + (predicted - actual) ** 2

            # Prior regularization
            for e in self.learnable_edges:
                learned = torch.nn.functional.softplus(self.log_weights[e["id"]])
                prior = torch.tensor(self.priors[e["id"]], dtype=torch.float32)
                total_loss = total_loss + prior_strength * (learned - prior) ** 2

            total_loss.backward()
            torch.nn.utils.clip_grad_norm_(params, 1.0)
            optimizer.step()
            scheduler.step()

            loss_val = total_loss.item() / max(batch_size * len(source_ids), 1)
            losses.append({"epoch": epoch + 1, "loss": loss_val})

            if on_progress:
                on_progress(epoch + 1, epochs, loss_val)

        # Extract trained params
        trained_params = {}
        for eid, p in self.edge_params.items():
            trained_params[eid] = {**p}
            if eid in self.log_weights:
                trained_params[eid]["log_weight"] = self.log_weights[eid].item()

        return {"params": trained_params, "losses": losses}
