import { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useSpiderWeb } from '../../context/SpiderWebContext';

export default function TrainTab() {
  const { train, training, trainProgress, lossCurve, trained } = useSpiderWeb();
  const [epochs, setEpochs] = useState(100);
  const [priorStrength, setPriorStrength] = useState(0.10);

  return (
    <div className="flex flex-col gap-3">
      <div className="text-[10px] uppercase tracking-wider" style={{ color: '#666680' }}>Training Configuration</div>

      <div>
        <div className="flex justify-between text-[10px] mb-1">
          <span style={{ color: '#666680' }}>Epochs</span>
          <span style={{ color: '#e0e0e0' }}>{epochs}</span>
        </div>
        <input type="range" min="50" max="500" step="10" value={epochs}
          onChange={e => setEpochs(parseInt(e.target.value))} className="w-full" />
      </div>

      <div>
        <div className="flex justify-between text-[10px] mb-1">
          <span style={{ color: '#666680' }}>Prior Strength (λ)</span>
          <span style={{ color: '#e0e0e0' }}>{priorStrength.toFixed(2)}</span>
        </div>
        <input type="range" min="0.01" max="0.50" step="0.01" value={priorStrength}
          onChange={e => setPriorStrength(parseFloat(e.target.value))} className="w-full" />
        <div className="flex justify-between text-[10px]" style={{ color: '#444' }}>
          <span>trust data</span><span>trust priors</span>
        </div>
      </div>

      <button
        onClick={() => train(epochs, priorStrength)}
        disabled={training}
        className="w-full py-2 rounded text-xs font-bold uppercase tracking-wider"
        style={{
          background: training ? '#1e1e2e' : '#E8A838',
          color: training ? '#666680' : '#0a0a0f',
        }}
      >
        {training ? `Training... ${trainProgress}%` : 'Train Model'}
      </button>

      {training && (
        <div className="w-full h-1.5 rounded overflow-hidden" style={{ background: '#1e1e2e' }}>
          <div className="h-full rounded transition-all duration-300" style={{ width: `${trainProgress}%`, background: '#E8A838' }} />
        </div>
      )}

      {/* Loss Curve */}
      {lossCurve.length > 0 && (
        <div className="pt-2 border-t" style={{ borderColor: '#1e1e2e' }}>
          <div className="text-[10px] uppercase tracking-wider mb-2" style={{ color: '#666680' }}>Loss Curve</div>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={lossCurve}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e1e2e" />
              <XAxis dataKey="epoch" tick={{ fontSize: 9, fill: '#666680' }} stroke="#1e1e2e" />
              <YAxis tick={{ fontSize: 9, fill: '#666680' }} stroke="#1e1e2e" />
              <Tooltip contentStyle={{ background: '#111118', border: '1px solid #1e1e2e', fontSize: 10, color: '#e0e0e0' }} />
              <Line type="monotone" dataKey="loss" stroke="#E8A838" dot={false} strokeWidth={1.5} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {trained && !training && (
        <div className="text-[10px] p-2 rounded" style={{ background: '#22C55E10', color: '#22C55E', border: '1px solid #22C55E30' }}>
          Model trained. Switch to Weights tab to see drift from priors.
        </div>
      )}
    </div>
  );
}
