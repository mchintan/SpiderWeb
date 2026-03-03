export default function ModelTab() {
  return (
    <div className="flex flex-col gap-3 text-xs">
      <div className="text-[10px] uppercase tracking-wider" style={{ color: '#666680' }}>Model Architecture</div>

      <div className="p-2 rounded" style={{ background: '#111118', border: '1px solid #1e1e2e' }}>
        <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: '#E8A838' }}>Propagation Formula</div>
        <div className="font-mono text-[10px] leading-relaxed" style={{ color: '#e0e0e0' }}>
          impact(B,t) = Σ tanh(impact(A)×β×sign / α) × α × conf × (1-0.5·subst) × 2^(-t/t½)
        </div>
      </div>

      <div className="p-2 rounded" style={{ background: '#111118', border: '1px solid #1e1e2e' }}>
        <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: '#E8A838' }}>Parameters</div>
        <table className="w-full text-[10px]">
          <tbody>
            {[
              ['β', 'Edge weight', 'Log-space, softplus'],
              ['sign', '+1 or −1', 'Fixed, never learned'],
              ['α', 'Activation scale', '2.0 (prevents blowup)'],
              ['conf', 'Confidence 0-1', 'Per-edge'],
              ['subst', 'Substitutability', '0-1 (discounts shock)'],
              ['t½', 'Half-life (days)', 'Learnable'],
              ['BFS depth', 'Max propagation', '4 levels'],
            ].map(([param, desc, note]) => (
              <tr key={param} className="border-b" style={{ borderColor: '#1e1e2e' }}>
                <td className="py-1 pr-2 font-bold" style={{ color: '#E8A838' }}>{param}</td>
                <td className="py-1 pr-2" style={{ color: '#e0e0e0' }}>{desc}</td>
                <td className="py-1" style={{ color: '#666680' }}>{note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="p-2 rounded" style={{ background: '#111118', border: '1px solid #1e1e2e' }}>
        <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: '#E8A838' }}>Training (PyTorch)</div>
        <div style={{ color: '#888' }}>
          <div>Loss: MSE + λ·Σ(β−β_prior)²</div>
          <div>PyTorch autograd (no finite diff)</div>
          <div>SGD, grad clip ±1, lr=0.005</div>
          <div>LR decay 0.8× every 30 epochs</div>
          <div>Synthetic data: Cholesky corr.</div>
        </div>
      </div>

      <div className="p-2 rounded" style={{ background: '#111118', border: '1px solid #1e1e2e' }}>
        <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: '#E8A838' }}>Headline Analysis</div>
        <div style={{ color: '#888' }}>
          <div>Primary: Ollama local LLM</div>
          <div>Fallback: keyword heuristic</div>
          <div>Output: node, sentiment, confidence</div>
          <div>Auto-propagates on analyze</div>
        </div>
      </div>

      <div className="p-2 rounded" style={{ background: '#111118', border: '1px solid #1e1e2e' }}>
        <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: '#E8A838' }}>Design Decisions</div>
        <ul className="list-disc list-inside space-y-0.5" style={{ color: '#888' }}>
          <li>Edge signs NEVER learned</li>
          <li>ETF weights NEVER learned</li>
          <li>Weights in log-space (softplus)</li>
          <li>tanh prevents linear blowup</li>
          <li>Prior reg. = key control knob</li>
          <li>Drift display = actionable output</li>
          <li>Config-driven, portfolio = config</li>
        </ul>
      </div>

      <div className="p-2 rounded" style={{ background: '#EF444410', border: '1px solid #EF444430' }}>
        <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: '#EF4444' }}>Limitations</div>
        <ul className="list-disc list-inside space-y-0.5" style={{ color: '#888' }}>
          <li>Graph structure is fixed</li>
          <li>No temporal dynamics / order book</li>
          <li>Synthetic training data by default</li>
          <li>No regime detection</li>
          <li>Linear-ish for small signals</li>
        </ul>
      </div>
    </div>
  );
}
