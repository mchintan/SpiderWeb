# SpiderWeb

Hybrid Graph Neural Network for portfolio impact analysis. Paste a news headline, the system auto-classifies which investment graph node is affected via local LLM (Ollama), then propagates the impact through a dependency graph to predict effects on every holding and the portfolio overall.

## Architecture

- **Backend:** FastAPI + PyTorch + Ollama (Python)
- **Frontend:** React 19 + Vite + Tailwind CSS v4 + Recharts
- **Communication:** REST API + WebSocket (training progress)

## Quick Start

```bash
# Backend
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## Portfolios

- **COPP** — Sprott Copper ETF (14 holdings, copper supply chain)
- **XLE** — Energy Select SPDR (5 holdings, oil/gas)

## How It Works

1. Paste a news headline
2. Ollama LLM classifies which node is impacted + sentiment (-1 to +1)
3. BFS propagation through dependency graph with learnable edge weights
4. Visualization shows predicted impact on every holding + portfolio

### Propagation Formula

```
impact(B,t) = Σ tanh(impact(A) × β × sign / α) × α × conf × (1 - 0.5·subst) × 2^(-t/t½)
```

Edge weights (β) are stored in log-space with softplus transform. Signs are fixed (never learned). Training uses PyTorch autograd SGD with prior regularization.

## API

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/portfolios` | GET | List available portfolios |
| `/portfolio/{name}` | GET | Full graph data |
| `/propagate` | POST | Manual impact propagation |
| `/headline-impact` | POST | LLM analyze + auto-propagate |
| `/train` | WS | Train edge weights (streams progress) |
| `/backtest` | POST | Run historical event validation |
| `/backtest/all` | POST | Run all backtest events |
