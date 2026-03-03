import sys
import os

# Add backend dir to path for clean imports
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes.portfolio import router as portfolio_router
from routes.propagate import router as propagate_router
from routes.train import router as train_router
from routes.backtest import router as backtest_router
from routes.sentiment import router as sentiment_router

app = FastAPI(
    title="SpiderWeb API",
    description="Hybrid Graph Neural Network for portfolio impact analysis",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(portfolio_router)
app.include_router(propagate_router)
app.include_router(train_router)
app.include_router(backtest_router)
app.include_router(sentiment_router)


@app.get("/")
async def root():
    return {"status": "ok", "app": "SpiderWeb", "version": "0.1.0"}
