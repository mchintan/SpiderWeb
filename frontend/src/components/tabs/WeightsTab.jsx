import { useSpiderWeb } from '../../context/SpiderWebContext';

export default function WeightsTab() {
  const { trained, weightDrifts } = useSpiderWeb();

  return (
    <div className="flex flex-col gap-2">
      <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: '#666680' }}>
        Edge Weights — Drift from Prior
      </div>

      {!trained && (
        <div className="text-xs p-2 rounded" style={{ background: '#1e1e2e', color: '#666680' }}>
          Train the model first to see weight drift.
        </div>
      )}

      {weightDrifts.slice(0, 30).map(d => (
        <div key={d.id} className="p-1.5 rounded" style={{ background: '#111118', border: '1px solid #1e1e2e' }}>
          <div className="flex justify-between items-center text-[10px]">
            <span style={{ color: '#e0e0e0' }}>{d.id}</span>
            <span style={{
              color: Math.abs(d.drift) > 20 ? '#EF4444'
                : Math.abs(d.drift) > 10 ? '#E8A838' : '#22C55E'
            }}>
              {d.drift > 0 ? '+' : ''}{d.drift.toFixed(1)}%
            </span>
          </div>
          <div className="flex gap-1 mt-1 items-center">
            <div className="flex-1 h-2 rounded overflow-hidden" style={{ background: '#1e1e2e' }}>
              <div className="h-full rounded" style={{ width: `${Math.min(d.prior * 200, 100)}%`, background: '#666680' }} />
            </div>
            <div className="flex-1 h-2 rounded overflow-hidden" style={{ background: '#1e1e2e' }}>
              <div className="h-full rounded" style={{ width: `${Math.min(d.learned * 200, 100)}%`, background: '#E8A838' }} />
            </div>
          </div>
          <div className="flex justify-between text-[9px] mt-0.5" style={{ color: '#444' }}>
            <span>prior: {d.prior.toFixed(3)}</span>
            <span>learned: {d.learned.toFixed(3)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
