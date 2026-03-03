import { useSpiderWeb } from '../context/SpiderWebContext';

export default function ImpactBanner() {
  const { impacts, config, portfolioImpact, impactedCount, daysSince, decayPct, clearImpacts, analysisResult } = useSpiderWeb();

  if (!impacts) return null;
  const etfId = config?.etf?.id || '';

  return (
    <div className="flex items-center justify-between px-4 py-1.5 border-b" style={{ borderColor: '#1e1e2e', background: portfolioImpact >= 0 ? '#22C55E08' : '#EF444408' }}>
      <div className="flex items-center gap-4 text-xs">
        <span style={{ color: portfolioImpact >= 0 ? '#22C55E' : '#EF4444' }}>
          {etfId} Impact: {portfolioImpact >= 0 ? '▲' : '▼'} {(portfolioImpact * 100).toFixed(2)}%
        </span>
        <span style={{ color: '#666680' }}>{impactedCount} nodes affected</span>
        {daysSince > 0 && <span style={{ color: '#666680' }}>Decay: {decayPct.toFixed(0)}% at {daysSince}d</span>}
        {analysisResult && (
          <span style={{ color: '#9B59B6' }}>
            LLM: {analysisResult.suggested_node} ({analysisResult.confidence.toFixed(0)}% conf)
          </span>
        )}
      </div>
      <button
        onClick={clearImpacts}
        className="px-2 py-0.5 rounded text-[10px] uppercase"
        style={{ background: '#1e1e2e', color: '#666680', border: '1px solid #2a2a3e' }}
      >
        Clear
      </button>
    </div>
  );
}
