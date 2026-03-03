import { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import { api } from '../api/client';

const SpiderWebContext = createContext(null);

export function SpiderWebProvider({ children }) {
  // Portfolio state
  const [portfolioName, setPortfolioName] = useState('COPP');
  const [portfolioData, setPortfolioData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Tab state
  const [activeTab, setActiveTab] = useState('graph');

  // Training state
  const [trained, setTrained] = useState(false);
  const [training, setTraining] = useState(false);
  const [lossCurve, setLossCurve] = useState([]);
  const [weightDrifts, setWeightDrifts] = useState([]);
  const [trainProgress, setTrainProgress] = useState(0);

  // Impact state
  const [impacts, setImpacts] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  // Interaction state
  const [selectedNode, setSelectedNode] = useState('');
  const [hoveredNode, setHoveredNode] = useState(null);
  const [hoveredEdge, setHoveredEdge] = useState(null);
  const [sentiment, setSentiment] = useState(0);
  const [daysSince, setDaysSince] = useState(0);
  const [headline, setHeadline] = useState('');

  // Backtest state
  const [backtestResults, setBacktestResults] = useState(null);
  const [backtestDecay, setBacktestDecay] = useState(0);

  // Load portfolio data
  useEffect(() => {
    setLoading(true);
    setError(null);
    api.getPortfolio(portfolioName)
      .then(data => {
        setPortfolioData(data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [portfolioName]);

  const config = portfolioData?.config;
  const nodes = portfolioData?.nodes || {};
  const edges = portfolioData?.edges || [];

  // Switch portfolio
  const switchPortfolio = useCallback((name) => {
    setPortfolioName(name);
    setTrained(false);
    setImpacts(null);
    setAnalysisResult(null);
    setBacktestResults(null);
    setSelectedNode('');
    setSentiment(0);
    setDaysSince(0);
    setHeadline('');
    setLossCurve([]);
    setWeightDrifts([]);
  }, []);

  // Headline impact (LLM + auto-propagate)
  const analyzeAndPropagate = useCallback(async (headlineText, overrideNode, overrideSentiment) => {
    if (!headlineText?.trim()) return;
    setAnalyzing(true);
    setError(null);
    try {
      const result = await api.headlineImpact({
        portfolio: portfolioName,
        headline: headlineText,
        days_since: daysSince,
        use_trained: trained,
        override_node: overrideNode || undefined,
        override_sentiment: overrideSentiment !== undefined ? overrideSentiment : undefined,
      });
      setAnalysisResult(result.analysis);
      setImpacts(result.impacts);
      setSelectedNode(result.analysis.suggested_node);
      setSentiment(result.analysis.sentiment);
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  }, [portfolioName, daysSince, trained]);

  // Manual propagate
  const propagate = useCallback(async (nodeId, sentimentVal, days) => {
    try {
      const result = await api.propagate({
        portfolio: portfolioName,
        source_node: nodeId || selectedNode,
        sentiment: sentimentVal ?? sentiment,
        days_since: days ?? daysSince,
        use_trained: trained,
      });
      setImpacts(result.impacts);
    } catch (err) {
      setError(err.message);
    }
  }, [portfolioName, selectedNode, sentiment, daysSince, trained]);

  const clearImpacts = useCallback(() => {
    setImpacts(null);
    setAnalysisResult(null);
    setBacktestResults(null);
  }, []);

  // Training via WebSocket
  const train = useCallback((epochs = 100, priorStrength = 0.10) => {
    setTraining(true);
    setLossCurve([]);
    setTrainProgress(0);

    const ws = api.connectTraining({
      portfolio: portfolioName,
      epochs,
      prior_strength: priorStrength,
    });

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.error) {
        setError(data.error);
        setTraining(false);
        ws.close();
        return;
      }

      setTrainProgress(Math.round((data.epoch / data.total_epochs) * 100));

      if (data.done) {
        setLossCurve(data.losses || []);
        setWeightDrifts(data.weight_drifts || []);
        setTrained(true);
        setTraining(false);
        // Reload portfolio to get updated params
        api.getPortfolio(portfolioName).then(setPortfolioData).catch(() => {});
        ws.close();
      }
    };

    ws.onerror = () => {
      setError('Training connection failed');
      setTraining(false);
    };

    ws.onclose = () => {
      setTraining(false);
    };
  }, [portfolioName]);

  // Backtest
  const runBacktest = useCallback(async (eventIndex, decay) => {
    try {
      const result = await api.backtest({
        portfolio: portfolioName,
        event_index: eventIndex,
        days_since: decay ?? backtestDecay,
        use_trained: trained,
      });
      setBacktestResults(result);
      // Also set impacts for graph visualization
      setImpacts(result.predictions);
    } catch (err) {
      setError(err.message);
    }
  }, [portfolioName, backtestDecay, trained]);

  const runBacktestAll = useCallback(async () => {
    try {
      return await api.backtestAll({
        portfolio: portfolioName,
        days_since: backtestDecay,
        use_trained: trained,
      });
    } catch (err) {
      setError(err.message);
      return null;
    }
  }, [portfolioName, backtestDecay, trained]);

  // Computed values
  const portfolioImpact = impacts ? (impacts[config?.etf?.id] || 0) : 0;
  const impactedCount = impacts ? Object.keys(impacts).filter(k => Math.abs(impacts[k]) > 0.001).length : 0;
  const decayPct = daysSince > 0 ? Math.pow(2, -daysSince / 14) * 100 : 100;

  const allNodes = useMemo(() => {
    const order = { macro: 0, supply: 1, demand: 2, holding: 3, etf: 4 };
    return Object.values(nodes).sort((a, b) => (order[a.type] || 5) - (order[b.type] || 5));
  }, [nodes]);

  const impactList = useMemo(() => {
    if (!impacts) return [];
    return Object.entries(impacts)
      .map(([id, val]) => ({ id, impact: val, node: nodes[id] }))
      .filter(x => x.node)
      .sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));
  }, [impacts, nodes]);

  const value = {
    // Portfolio
    portfolioName, config, nodes, edges, loading, error,
    switchPortfolio,
    // Tabs
    activeTab, setActiveTab,
    // Training
    trained, training, lossCurve, weightDrifts, trainProgress, train,
    // Impacts
    impacts, analysisResult, analyzing,
    analyzeAndPropagate, propagate, clearImpacts,
    // Interaction
    selectedNode, setSelectedNode,
    hoveredNode, setHoveredNode,
    hoveredEdge, setHoveredEdge,
    sentiment, setSentiment,
    daysSince, setDaysSince,
    headline, setHeadline,
    // Backtest
    backtestResults, backtestDecay, setBacktestDecay,
    runBacktest, runBacktestAll,
    // Computed
    portfolioImpact, impactedCount, decayPct, allNodes, impactList,
  };

  return (
    <SpiderWebContext.Provider value={value}>
      {children}
    </SpiderWebContext.Provider>
  );
}

export function useSpiderWeb() {
  const ctx = useContext(SpiderWebContext);
  if (!ctx) throw new Error('useSpiderWeb must be inside SpiderWebProvider');
  return ctx;
}
