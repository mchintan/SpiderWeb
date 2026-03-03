import numpy as np
import logging

logger = logging.getLogger(__name__)


class MarketDataService:
    """Market data service with mock and real data adapters."""

    async def get_returns(self, symbols: list[str], lookback: int = 252,
                          source: str = "mock") -> dict:
        """
        Get historical returns for symbols.

        Returns: {symbol: {"returns": [...], "prices": [...]}}
        """
        if source == "mock":
            return self._generate_mock(symbols, lookback)
        elif source == "yahoo":
            return await self._fetch_yahoo(symbols, lookback)
        else:
            raise ValueError(f"Unknown source: {source}")

    def _generate_mock(self, symbols: list[str], lookback: int) -> dict:
        """Generate realistic mock return data."""
        result = {}
        for symbol in symbols:
            # Different vol profiles by type
            vol = 0.02  # default 2% daily
            drift = 0.0003  # slight positive drift

            returns = np.random.normal(drift, vol, lookback)
            prices = 100 * np.exp(np.cumsum(returns))

            result[symbol] = {
                "returns": returns.tolist(),
                "prices": prices.tolist(),
            }
        return result

    async def _fetch_yahoo(self, symbols: list[str], lookback: int) -> dict:
        """Fetch real data from yfinance. Requires yfinance package."""
        try:
            import yfinance as yf
        except ImportError:
            logger.warning("yfinance not installed, falling back to mock data")
            return self._generate_mock(symbols, lookback)

        result = {}
        for symbol in symbols:
            try:
                ticker = yf.Ticker(symbol)
                hist = ticker.history(period=f"{lookback}d")
                if len(hist) > 1:
                    prices = hist["Close"].values
                    returns = np.diff(np.log(prices))
                    result[symbol] = {
                        "returns": returns.tolist(),
                        "prices": prices.tolist(),
                    }
                else:
                    result[symbol] = self._generate_mock([symbol], lookback)[symbol]
            except Exception as e:
                logger.warning(f"Failed to fetch {symbol}: {e}")
                result[symbol] = self._generate_mock([symbol], lookback)[symbol]

        return result
