import { useSpiderWeb } from '../context/SpiderWebContext';
import { TYPE_COLORS } from '../utils/layout';

export default function WaterfallPanel() {
  const { impacts, impactList, backtestResults, trained, nodes } = useSpiderWeb();

  if (!impacts) return null;

  return (
    <div className="flex-shrink-0 overflow-y-auto border-l" style={{ width: 240, borderColor: '#1e1e2e', background: '#0d0d14' }}>
      <div className="p-3">
        <div className="text-[10px] uppercase tracking-wider mb-2" style={{ color: '#666680' }}>Impact Waterfall</div>
        <div className="space-y-1">
          {impactList.slice(0, 25).map(({ id, impact, node }) => {
            const pct = impact * 100;
            const maxBar = Math.max(...impactList.map(x => Math.abs(x.impact))) * 100;
            const barWidth = maxBar > 0 ? (Math.abs(pct) / maxBar) * 100 : 0;
            return (
              <div key={id} className="flex items-center gap-1.5">
                <div className="w-10 text-right text-[10px] flex-shrink-0" style={{ color: TYPE_COLORS[node?.type] || '#888' }}>
                  {id}
                </div>
                <div className="flex-1 h-3 rounded overflow-hidden relative" style={{ background: '#111118' }}>
                  <div
                    className="h-full rounded"
                    style={{
                      width: `${Math.min(barWidth, 100)}%`,
                      background: impact >= 0 ? '#22C55E' : '#EF4444',
                      opacity: 0.6,
                    }}
                  />
                </div>
                <div className="w-14 text-right text-[10px] flex-shrink-0" style={{ color: impact >= 0 ? '#22C55E' : '#EF4444' }}>
                  {pct >= 0 ? '+' : ''}{pct.toFixed(2)}%
                </div>
              </div>
            );
          })}
        </div>

        {/* Backtest comparison */}
        {backtestResults && (
          <div className="mt-4 pt-3 border-t" style={{ borderColor: '#1e1e2e' }}>
            <div className="text-[10px] uppercase tracking-wider mb-2" style={{ color: '#666680' }}>Expected vs Predicted</div>
            <div className="space-y-1.5">
              {Object.entries(backtestResults.expected || {}).map(([nodeId, expected]) => {
                const predicted = backtestResults.predictions?.[nodeId] || 0;
                const signMatch = Math.sign(predicted) === Math.sign(expected);
                return (
                  <div key={nodeId} className="text-[10px]">
                    <div className="flex justify-between">
                      <span style={{ color: '#e0e0e0' }}>{nodeId}</span>
                      <span style={{ color: signMatch ? '#22C55E' : '#EF4444' }}>
                        {signMatch ? '✓' : '✗'}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <span style={{ color: '#666680' }}>exp: {(expected * 100).toFixed(1)}%</span>
                      <span style={{ color: '#888' }}>pred: {(predicted * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-2 p-1.5 rounded text-[10px]" style={{ background: '#111118', border: '1px solid #1e1e2e' }}>
              <div>Dir. Accuracy: <span style={{ color: backtestResults.directional_accuracy >= 0.7 ? '#22C55E' : '#EF4444' }}>{(backtestResults.directional_accuracy * 100).toFixed(0)}%</span></div>
              <div>MAE: <span style={{ color: '#e0e0e0' }}>{(backtestResults.mae * 100).toFixed(2)}%</span></div>
              <div style={{ color: '#666680' }}>{trained ? 'Trained model' : 'Prior weights'}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
