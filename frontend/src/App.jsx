import { SpiderWebProvider } from './context/SpiderWebContext';
import Header from './components/Header';
import ImpactBanner from './components/ImpactBanner';
import LeftPanel from './components/LeftPanel';
import GraphView from './components/GraphView';
import WaterfallPanel from './components/WaterfallPanel';

export default function App() {
  return (
    <SpiderWebProvider>
      <div className="flex flex-col h-screen overflow-hidden" style={{ background: '#0a0a0f' }}>
        <Header />
        <ImpactBanner />
        <div className="flex flex-1 overflow-hidden">
          <LeftPanel />
          <GraphView />
          <WaterfallPanel />
        </div>
      </div>
    </SpiderWebProvider>
  );
}
