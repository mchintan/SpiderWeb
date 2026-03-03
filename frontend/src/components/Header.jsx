import { useSpiderWeb } from '../context/SpiderWebContext';

const TABS = ['graph', 'train', 'weights', 'backtest', 'model'];

export default function Header() {
  const { portfolioName, switchPortfolio, activeTab, setActiveTab, trained } = useSpiderWeb();

  return (
    <div className="flex items-center justify-between px-4 py-2 border-b" style={{ borderColor: '#1e1e2e', background: '#0d0d14' }}>
      <div className="flex items-center gap-4">
        <span className="text-sm font-bold" style={{ color: '#E8A838' }}>⬡ SPIDERWEB</span>
        <select
          value={portfolioName}
          onChange={e => switchPortfolio(e.target.value)}
          className="px-2 py-1 rounded text-xs border"
          style={{ background: '#111118', borderColor: '#1e1e2e', color: '#e0e0e0' }}
        >
          <option value="COPP">COPP — Sprott Copper ETF</option>
          <option value="XLE">XLE — Energy Select SPDR</option>
        </select>
        <div className="flex gap-1">
          {TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className="px-3 py-1 text-xs rounded uppercase tracking-wider"
              style={{
                background: activeTab === tab ? '#1e1e2e' : 'transparent',
                color: activeTab === tab ? '#E8A838' : '#666680',
                border: activeTab === tab ? '1px solid #2a2a3e' : '1px solid transparent',
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span
          className="px-2 py-0.5 rounded text-[10px] uppercase tracking-wider"
          style={{
            background: trained ? '#22C55E20' : '#EF444420',
            color: trained ? '#22C55E' : '#EF4444',
            border: `1px solid ${trained ? '#22C55E40' : '#EF444440'}`,
          }}
        >
          {trained ? 'TRAINED' : 'UNTRAINED'}
        </span>
      </div>
    </div>
  );
}
