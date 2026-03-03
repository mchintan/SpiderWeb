const API = 'http://localhost:8000';

async function request(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  getPortfolios: () => request('/portfolios'),

  getPortfolio: (name) => request(`/portfolio/${name}`),

  propagate: (body) => request('/propagate', {
    method: 'POST',
    body: JSON.stringify(body),
  }),

  analyzeHeadline: (headline, portfolio) => request('/analyze-headline', {
    method: 'POST',
    body: JSON.stringify({ headline, portfolio }),
  }),

  headlineImpact: (body) => request('/headline-impact', {
    method: 'POST',
    body: JSON.stringify(body),
  }),

  backtest: (body) => request('/backtest', {
    method: 'POST',
    body: JSON.stringify(body),
  }),

  backtestAll: (body) => request('/backtest/all', {
    method: 'POST',
    body: JSON.stringify(body),
  }),

  connectTraining: (config) => {
    const ws = new WebSocket(`ws://localhost:8000/train`);
    ws.onopen = () => ws.send(JSON.stringify(config));
    return ws;
  },
};
