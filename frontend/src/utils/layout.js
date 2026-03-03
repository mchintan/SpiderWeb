export const TYPE_COLORS = {
  etf: '#E8A838',
  holding: '#4A90D9',
  supply: '#D94A4A',
  demand: '#4AD97A',
  macro: '#9B59B6',
};

export function computeLayout(nodes, config, width, height) {
  const cx = width / 2;
  const cy = height / 2;
  const positions = {};
  const etfId = config.etf?.id || config.etf;

  positions[etfId] = { x: cx, y: cy };

  // Holdings: ring 1
  const holdingIds = (config.holdings || []).map(h => h.id);
  const r1 = Math.min(width, height) * 0.22;
  holdingIds.forEach((id, i) => {
    const angle = (2 * Math.PI * i) / holdingIds.length - Math.PI / 2;
    positions[id] = { x: cx + r1 * Math.cos(angle), y: cy + r1 * Math.sin(angle) };
  });

  // Commodity node
  const commodityId = config.commodity_node?.id;
  if (commodityId) {
    positions[commodityId] = { x: cx, y: cy + r1 * 0.6 };
  }

  // Supply: left arc
  const supplyIds = (config.supply_nodes || []).map(n => n.id);
  const r2 = Math.min(width, height) * 0.40;
  supplyIds.forEach((id, i) => {
    const angle = Math.PI * 0.6 + (Math.PI * 0.6 * i) / Math.max(supplyIds.length - 1, 1);
    positions[id] = { x: cx + r2 * Math.cos(angle), y: cy + r2 * Math.sin(angle) };
  });

  // Demand: right arc
  const demandIds = (config.demand_nodes || []).map(n => n.id);
  demandIds.forEach((id, i) => {
    const angle = -Math.PI * 0.2 + (Math.PI * 0.6 * i) / Math.max(demandIds.length - 1, 1);
    positions[id] = { x: cx + r2 * Math.cos(angle), y: cy + r2 * Math.sin(angle) };
  });

  // Macro: bottom arc
  const macroIds = (config.macro_nodes || []).map(n => n.id);
  const r3 = Math.min(width, height) * 0.44;
  macroIds.forEach((id, i) => {
    const angle = Math.PI * 0.3 + (Math.PI * 0.4 * i) / Math.max(macroIds.length - 1, 1);
    positions[id] = { x: cx + r3 * Math.cos(angle), y: cy + r3 * Math.sin(angle) };
  });

  return positions;
}
