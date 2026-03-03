import { useState } from 'react';
import { useSpiderWeb } from '../../context/SpiderWebContext';
import { TYPE_COLORS } from '../../utils/layout';

export default function GraphTab() {
  const {
    headline, setHeadline, analyzeAndPropagate, analyzing,
    selectedNode, setSelectedNode, sentiment, setSentiment,
    daysSince, setDaysSince, decayPct, propagate,
    allNodes, nodes, impacts, edges, analysisResult, error,
    hoveredNode,
  } = useSpiderWeb();

  const [overrideMode, setOverrideMode] = useState(false);

  const handleAnalyze = () => {
    if (overrideMode && selectedNode) {
      analyzeAndPropagate(headline, selectedNode, sentiment);
    } else {
      analyzeAndPropagate(headline);
    }
  };

  const handleManualPropagate = () => {
    if (selectedNode) propagate(selectedNode, sentiment, daysSince);
  };

  const activeNode = selectedNode || hoveredNode;

  return (
    <div className="flex flex-col gap-3">
      {/* Headline Input */}
      <div>
        <label className="text-[10px] uppercase tracking-wider block mb-1" style={{ color: '#666680' }}>
          News Headline
        </label>
        <textarea
          value={headline}
          onChange={e => setHeadline(e.target.value)}
          placeholder="Paste headline... LLM will auto-classify node + sentiment"
          className="w-full px-2 py-1.5 rounded text-xs border resize-none"
          rows={2}
          style={{ background: '#111118', borderColor: '#1e1e2e', color: '#e0e0e0' }}
        />
      </div>

      <button
        onClick={handleAnalyze}
        disabled={!headline.trim() || analyzing}
        className="w-full py-2 rounded text-xs font-bold uppercase tracking-wider"
        style={{
          background: headline.trim() && !analyzing ? '#9B59B6' : '#1e1e2e',
          color: headline.trim() && !analyzing ? '#fff' : '#444',
        }}
      >
        {analyzing ? 'Analyzing...' : 'Analyze & Propagate'}
      </button>

      {/* LLM Analysis Result */}
      {analysisResult && (
        <div className="p-2 rounded" style={{ background: '#111118', border: '1px solid #2a2a3e' }}>
          <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: '#9B59B6' }}>LLM Analysis</div>
          <div className="text-xs space-y-0.5">
            <div>
              <span style={{ color: '#888' }}>Node: </span>
              <span style={{ color: '#e0e0e0' }}>{analysisResult.suggested_node}</span>
            </div>
            <div>
              <span style={{ color: '#888' }}>Sentiment: </span>
              <span style={{ color: analysisResult.sentiment > 0 ? '#22C55E' : '#EF4444' }}>
                {analysisResult.sentiment > 0 ? '+' : ''}{analysisResult.sentiment.toFixed(2)}
              </span>
            </div>
            <div>
              <span style={{ color: '#888' }}>Confidence: </span>
              <span style={{ color: '#e0e0e0' }}>{(analysisResult.confidence * 100).toFixed(0)}%</span>
            </div>
            <div className="text-[10px] mt-1" style={{ color: '#666680' }}>{analysisResult.reasoning}</div>
          </div>
        </div>
      )}

      {/* Manual Override */}
      <div className="border-t pt-2" style={{ borderColor: '#1e1e2e' }}>
        <button
          onClick={() => setOverrideMode(!overrideMode)}
          className="text-[10px] uppercase tracking-wider"
          style={{ color: overrideMode ? '#E8A838' : '#666680' }}
        >
          {overrideMode ? '▾ Manual Override' : '▸ Manual Override'}
        </button>

        {overrideMode && (
          <div className="mt-2 space-y-2">
            <div>
              <label className="text-[10px] uppercase tracking-wider block mb-1" style={{ color: '#666680' }}>Source Node</label>
              <select
                value={selectedNode}
                onChange={e => setSelectedNode(e.target.value)}
                className="w-full px-2 py-1.5 rounded text-xs border"
                style={{ background: '#111118', borderColor: '#1e1e2e', color: '#e0e0e0' }}
              >
                <option value="">Select node...</option>
                {allNodes.map(n => (
                  <option key={n.id} value={n.id}>[{n.type.toUpperCase().slice(0, 3)}] {n.id}</option>
                ))}
              </select>
            </div>
            <div>
              <div className="flex justify-between text-[10px] mb-1">
                <span style={{ color: '#666680' }}>Sentiment</span>
                <span style={{ color: sentiment > 0 ? '#22C55E' : sentiment < 0 ? '#EF4444' : '#666680' }}>
                  {sentiment > 0 ? '+' : ''}{sentiment.toFixed(2)}
                </span>
              </div>
              <input type="range" min="-1" max="1" step="0.05" value={sentiment}
                onChange={e => setSentiment(parseFloat(e.target.value))} className="w-full" />
              <div className="flex justify-between text-[10px]" style={{ color: '#444' }}>
                <span>−1 bearish</span><span>+1 bullish</span>
              </div>
            </div>
            <button
              onClick={handleManualPropagate}
              disabled={!selectedNode}
              className="w-full py-1.5 rounded text-xs uppercase tracking-wider"
              style={{
                background: selectedNode ? '#E8A838' : '#1e1e2e',
                color: selectedNode ? '#0a0a0f' : '#444',
              }}
            >
              Manual Propagate
            </button>
          </div>
        )}
      </div>

      {/* Days Since */}
      <div>
        <div className="flex justify-between text-[10px] mb-1">
          <span style={{ color: '#666680' }}>Days Since Event</span>
          <span style={{ color: '#666680' }}>{daysSince}d ({decayPct.toFixed(0)}%)</span>
        </div>
        <input type="range" min="0" max="90" step="1" value={daysSince}
          onChange={e => setDaysSince(parseInt(e.target.value))} className="w-full" />
      </div>

      {/* Legend */}
      <div className="pt-2 border-t" style={{ borderColor: '#1e1e2e' }}>
        <div className="text-[10px] uppercase tracking-wider mb-2" style={{ color: '#666680' }}>Legend</div>
        <div className="grid grid-cols-2 gap-1">
          {Object.entries(TYPE_COLORS).map(([type, color]) => (
            <div key={type} className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
              <span className="text-[10px]" style={{ color: '#888' }}>{type}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Node Detail */}
      {activeNode && nodes[activeNode] && (
        <div className="pt-2 border-t" style={{ borderColor: '#1e1e2e' }}>
          <div className="text-[10px] uppercase tracking-wider mb-2" style={{ color: '#666680' }}>Node Detail</div>
          {(() => {
            const node = nodes[activeNode];
            const nodeEdges = edges.filter(e => e.from === activeNode || e.to === activeNode);
            const imp = impacts ? impacts[activeNode] : null;
            return (
              <div className="text-xs space-y-1">
                <div className="flex justify-between">
                  <span style={{ color: TYPE_COLORS[node.type] }}>{node.id}</span>
                  <span style={{ color: '#666680' }}>{node.type}</span>
                </div>
                <div style={{ color: '#888' }}>{node.label}</div>
                {node.weight && <div style={{ color: '#888' }}>Weight: {(node.weight * 100).toFixed(1)}%</div>}
                {node.beta && <div style={{ color: '#888' }}>β: {node.beta}</div>}
                {node.half_life && <div style={{ color: '#888' }}>t½: {node.half_life}d</div>}
                <div style={{ color: '#888' }}>Edges: {nodeEdges.length}</div>
                {imp !== null && imp !== undefined && (
                  <div style={{ color: imp >= 0 ? '#22C55E' : '#EF4444' }}>
                    Impact: {imp >= 0 ? '+' : ''}{(imp * 100).toFixed(2)}%
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {error && (
        <div className="p-2 rounded text-xs" style={{ background: '#EF444420', color: '#EF4444', border: '1px solid #EF444440' }}>
          {error}
        </div>
      )}
    </div>
  );
}
