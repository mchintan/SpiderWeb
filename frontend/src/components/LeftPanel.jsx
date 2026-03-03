import { useSpiderWeb } from '../context/SpiderWebContext';
import GraphTab from './tabs/GraphTab';
import TrainTab from './tabs/TrainTab';
import WeightsTab from './tabs/WeightsTab';
import BacktestTab from './tabs/BacktestTab';
import ModelTab from './tabs/ModelTab';

export default function LeftPanel() {
  const { activeTab } = useSpiderWeb();

  return (
    <div className="flex-shrink-0 overflow-y-auto border-r" style={{ width: 280, borderColor: '#1e1e2e', background: '#0d0d14' }}>
      <div className="p-3">
        {activeTab === 'graph' && <GraphTab />}
        {activeTab === 'train' && <TrainTab />}
        {activeTab === 'weights' && <WeightsTab />}
        {activeTab === 'backtest' && <BacktestTab />}
        {activeTab === 'model' && <ModelTab />}
      </div>
    </div>
  );
}
