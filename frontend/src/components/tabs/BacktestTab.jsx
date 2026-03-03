import { useState } from 'react';
import { useSpiderWeb } from '../../context/SpiderWebContext';

export default function BacktestTab() {
  const {
    config, backtestResults, backtestDecay, setBacktestDecay,
    runBacktest, runBacktestAll, trained,
  } = useSpiderWeb();

  const [allResults, setAllResults] = useState(null);
  const [activeEventIdx, setActiveEventIdx] = useState(null);

  const events = config?.backtest_events || [];

  const handleRunAll = async () => {
    const result = await runBacktestAll();
    if (result) setAllResults(result);
  };

  const handleRunSingle = (idx) => {
    setActiveEventIdx(idx);
    runBacktest(idx, backtestDecay);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="text-[10px] uppercase tracking-wider" style={{ color: '#666680' }}>Historical Events</div>

      <div>
        <div className="flex justify-between text-[10px] mb-1">
          <span style={{ color: '#666680' }}>Decay (days)</span>
          <span style={{ color: '#e0e0e0' }}>{backtestDecay}d</span>
        </div>
        <input type="range" min="0" max="30" step="1" value={backtestDecay}
          onChange={e => setBacktestDecay(parseInt(e.target.value))} className="w-full" />
      </div>

      <button
        onClick={handleRunAll}
        className="w-full py-1.5 rounded text-xs uppercase tracking-wider"
        style={{ background: '#1e1e2e', color: '#E8A838', border: '1px solid #2a2a3e' }}
      >
        Run All Events
      </button>

      {/* Aggregate results */}
      {allResults && (
        <div className="p-2 rounded" style={{ background: '#111118', border: '1px solid #1e1e2e' }}>
          <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: '#666680' }}>Aggregate</div>
          <div className="flex gap-3 text-xs">
            <div>
              <span style={{ color: '#888' }}>Dir. Acc: </span>
              <span style={{ color: allResults.overall_accuracy >= 0.7 ? '#22C55E' : '#EF4444' }}>
                {(allResults.overall_accuracy * 100).toFixed(0)}%
              </span>
            </div>
            <div>
              <span style={{ color: '#888' }}>MAE: </span>
              <span style={{ color: '#e0e0e0' }}>{(allResults.overall_mae * 100).toFixed(2)}%</span>
            </div>
            <div style={{ color: '#666680' }}>{trained ? 'trained' : 'prior'}</div>
          </div>
        </div>
      )}

      {/* Single event result */}
      {backtestResults && (
        <div className="p-2 rounded" style={{ background: '#111118', border: '1px solid #1e1e2e' }}>
          <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: '#666680' }}>
            {backtestResults.event_title}
          </div>
          <div className="flex gap-3 text-xs">
            <div>
              <span style={{ color: '#888' }}>Dir. Acc: </span>
              <span style={{ color: backtestResults.directional_accuracy >= 0.7 ? '#22C55E' : '#EF4444' }}>
                {(backtestResults.directional_accuracy * 100).toFixed(0)}%
              </span>
            </div>
            <div>
              <span style={{ color: '#888' }}>MAE: </span>
              <span style={{ color: '#e0e0e0' }}>{(backtestResults.mae * 100).toFixed(2)}%</span>
            </div>
          </div>
        </div>
      )}

      {/* Event list */}
      {events.map((ev, i) => (
        <button
          key={i}
          onClick={() => handleRunSingle(i)}
          className="w-full text-left p-2 rounded"
          style={{
            background: activeEventIdx === i ? '#1e1e2e' : '#111118',
            border: `1px solid ${activeEventIdx === i ? '#E8A838' : '#1e1e2e'}`,
          }}
        >
          <div className="flex justify-between text-[10px]">
            <span style={{ color: '#666680' }}>{ev.date}</span>
            <span style={{ color: ev.sentiment > 0 ? '#22C55E' : '#EF4444' }}>
              {ev.sentiment > 0 ? '+' : ''}{ev.sentiment}
            </span>
          </div>
          <div className="text-xs mt-0.5" style={{ color: '#e0e0e0' }}>{ev.title}</div>
          <div className="text-[10px] mt-0.5" style={{ color: '#888' }}>
            Node: {ev.node} | Expected: {Object.entries(ev.expected).map(([k, v]) =>
              `${k}:${v > 0 ? '+' : ''}${(v * 100).toFixed(0)}%`
            ).join(' ')}
          </div>
        </button>
      ))}
    </div>
  );
}
