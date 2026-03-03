from pydantic import BaseModel, Field


class PropagateRequest(BaseModel):
    portfolio: str
    source_node: str
    sentiment: float = Field(ge=-1, le=1)
    days_since: int = Field(default=0, ge=0)
    use_trained: bool = True


class PropagateResponse(BaseModel):
    impacts: dict[str, float]
    portfolio_impact: float
    impacted_count: int


class TrainConfig(BaseModel):
    portfolio: str
    epochs: int = Field(default=100, ge=50, le=500)
    prior_strength: float = Field(default=0.10, ge=0.01, le=0.50)
    learning_rate: float = Field(default=0.005, gt=0)


class TrainProgress(BaseModel):
    epoch: int
    total_epochs: int
    loss: float
    done: bool = False


class TrainResult(BaseModel):
    losses: list[dict]
    weight_drifts: list[dict]


class BacktestRequest(BaseModel):
    portfolio: str
    event_index: int | None = None
    days_since: int = Field(default=0, ge=0)
    use_trained: bool = True


class BacktestEventResult(BaseModel):
    event_title: str
    date: str
    predictions: dict[str, float]
    expected: dict[str, float]
    directional_accuracy: float
    mae: float


class BacktestAllResponse(BaseModel):
    results: list[BacktestEventResult]
    overall_accuracy: float
    overall_mae: float


class HeadlineAnalysis(BaseModel):
    suggested_node: str
    sentiment: float = Field(ge=-1, le=1)
    confidence: float = Field(ge=0, le=1)
    reasoning: str


class HeadlineRequest(BaseModel):
    portfolio: str
    headline: str


class HeadlineImpactRequest(BaseModel):
    portfolio: str
    headline: str
    days_since: int = Field(default=0, ge=0)
    use_trained: bool = True
    override_node: str | None = None
    override_sentiment: float | None = Field(default=None, ge=-1, le=1)


class HeadlineImpactResponse(BaseModel):
    analysis: HeadlineAnalysis
    impacts: dict[str, float]
    portfolio_impact: float
    impacted_count: int


class PortfolioSummary(BaseModel):
    name: str
    label: str
    holding_count: int
    node_count: int


class GraphResponse(BaseModel):
    config: dict
    nodes: dict
    edges: list
    edge_params: dict
