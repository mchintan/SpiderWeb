import json
import asyncio
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from configs import get_config
from engine.training import TrainingEngine
from engine.propagation import softplus
from routes.propagate import trained_params_store

router = APIRouter()


@router.websocket("/train")
async def train_websocket(websocket: WebSocket):
    await websocket.accept()

    try:
        # Receive training config
        data = await websocket.receive_json()
        portfolio = data.get("portfolio", "COPP")
        epochs = min(max(data.get("epochs", 100), 50), 500)
        prior_strength = min(max(data.get("prior_strength", 0.10), 0.01), 0.50)
        learning_rate = data.get("learning_rate", 0.005)

        config = get_config(portfolio)
        engine = TrainingEngine(config)

        progress_queue = asyncio.Queue()

        def on_progress(epoch, total, loss):
            # Can't await in callback, use thread-safe approach
            progress_queue.put_nowait({
                "epoch": epoch,
                "total_epochs": total,
                "loss": loss,
                "done": False,
            })

        # Run training in executor to not block event loop
        loop = asyncio.get_event_loop()
        result = await loop.run_in_executor(
            None,
            lambda: engine.train(epochs, prior_strength, learning_rate, on_progress),
        )

        # Drain and send all progress messages
        while not progress_queue.empty():
            msg = progress_queue.get_nowait()
            await websocket.send_json(msg)

        # Store trained params
        trained_params_store[portfolio] = result["params"]

        # Compute weight drifts
        drifts = []
        for eid, p in result["params"].items():
            if not p.get("fixed", False):
                learned = softplus(p["log_weight"])
                prior = p["prior_weight"]
                drift_pct = ((learned - prior) / max(abs(prior), 0.001)) * 100
                drifts.append({
                    "id": eid,
                    "prior": prior,
                    "learned": learned,
                    "drift": round(drift_pct, 1),
                })
        drifts.sort(key=lambda x: abs(x["drift"]), reverse=True)

        # Send final result
        await websocket.send_json({
            "epoch": epochs,
            "total_epochs": epochs,
            "loss": result["losses"][-1]["loss"] if result["losses"] else 0,
            "done": True,
            "losses": result["losses"],
            "weight_drifts": drifts[:50],
        })

    except WebSocketDisconnect:
        pass
    except Exception as e:
        try:
            await websocket.send_json({"error": str(e)})
        except Exception:
            pass
