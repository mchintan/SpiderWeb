import { useMemo, useRef } from 'react';
import { useSpiderWeb } from '../context/SpiderWebContext';
import { computeLayout, TYPE_COLORS } from '../utils/layout';

const SVG_W = 700, SVG_H = 600;

export default function GraphView() {
  const {
    config, nodes, edges, impacts,
    selectedNode, setSelectedNode, setActiveTab,
    hoveredNode, setHoveredNode, hoveredEdge, setHoveredEdge,
  } = useSpiderWeb();

  const svgRef = useRef(null);
  const edgeParams = useMemo(() => {
    // We don't have edge_params on frontend directly, so derive sign from edge structure
    const params = {};
    (edges || []).forEach(e => {
      // Infer sign: supply->holding is negative, others positive
      const fromNode = nodes[e.from];
      const toNode = nodes[e.to];
      const isSupplyToHolding = fromNode?.type === 'supply' && toNode?.type === 'holding';
      params[e.id] = { sign: isSupplyToHolding ? -1 : (e.sign || 1) };
    });
    return params;
  }, [edges, nodes]);

  const positions = useMemo(() => {
    if (!config) return {};
    return computeLayout(nodes, config, SVG_W, SVG_H);
  }, [config, nodes]);

  if (!config) return <div className="flex-1 flex items-center justify-center" style={{ color: '#666680' }}>Loading...</div>;

  return (
    <div className="flex-1 overflow-hidden relative">
      <svg ref={svgRef} width="100%" height="100%" viewBox={`0 0 ${SVG_W} ${SVG_H}`} style={{ background: '#0a0a0f' }}>
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="4" result="coloredBlur" />
            <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="glow-strong">
            <feGaussianBlur stdDeviation="8" result="coloredBlur" />
            <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <marker id="arrowhead" markerWidth="6" markerHeight="4" refX="6" refY="2" orient="auto">
            <polygon points="0 0, 6 2, 0 4" fill="#333" />
          </marker>
          <marker id="arrowhead-active" markerWidth="6" markerHeight="4" refX="6" refY="2" orient="auto">
            <polygon points="0 0, 6 2, 0 4" fill="#E8A838" />
          </marker>
        </defs>

        {/* Edges */}
        {(edges || []).map(edge => {
          const fromPos = positions[edge.from];
          const toPos = positions[edge.to];
          if (!fromPos || !toPos) return null;

          const p = edgeParams[edge.id] || {};
          const isHovered = hoveredEdge === edge.id;
          const isActive = impacts && impacts[edge.from] !== undefined && impacts[edge.to] !== undefined;
          const isSupplyToHolding = nodes[edge.from]?.type === 'supply' && nodes[edge.to]?.type === 'holding';

          // Hide dense supply->holding edges unless relevant
          if (isSupplyToHolding && !isHovered && hoveredNode !== edge.from && hoveredNode !== edge.to && selectedNode !== edge.from && selectedNode !== edge.to) {
            return null;
          }

          const strokeColor = isActive ? (p.sign === -1 ? '#EF444466' : '#22C55E66') : '#222233';
          const strokeWidth = isHovered ? 2 : isActive ? 1.2 : 0.5;

          return (
            <line
              key={edge.id}
              x1={fromPos.x} y1={fromPos.y}
              x2={toPos.x} y2={toPos.y}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeDasharray={p.sign === -1 ? '4,2' : undefined}
              markerEnd={isActive ? 'url(#arrowhead-active)' : 'url(#arrowhead)'}
              onMouseEnter={() => setHoveredEdge(edge.id)}
              onMouseLeave={() => setHoveredEdge(null)}
              style={{ cursor: 'pointer', transition: 'stroke 0.2s' }}
            />
          );
        })}

        {/* Nodes */}
        {Object.entries(nodes).map(([id, node]) => {
          const pos = positions[id];
          if (!pos) return null;

          const baseColor = TYPE_COLORS[node.type] || '#666';
          const impactVal = impacts ? impacts[id] : null;
          const hasImpact = impactVal != null && Math.abs(impactVal) > 0.001;
          const fillColor = hasImpact ? (impactVal > 0 ? '#22C55E' : '#EF4444') : baseColor;
          const isSelected = selectedNode === id;
          const isHover = hoveredNode === id;

          const baseR = node.type === 'etf' ? 18 : node.type === 'holding' ? (8 + (node.weight || 0) * 40) : 7;
          const r = isSelected ? baseR + 3 : isHover ? baseR + 2 : baseR;

          return (
            <g key={id}>
              {hasImpact && (
                <circle cx={pos.x} cy={pos.y} r={r + 6} fill={fillColor} opacity={0.15} filter="url(#glow-strong)" />
              )}
              <circle
                cx={pos.x} cy={pos.y} r={r}
                fill={`${fillColor}20`}
                stroke={fillColor}
                strokeWidth={isSelected ? 2.5 : isHover ? 2 : 1}
                filter={hasImpact || isSelected ? 'url(#glow)' : undefined}
                onMouseEnter={() => setHoveredNode(id)}
                onMouseLeave={() => setHoveredNode(null)}
                onClick={() => { setSelectedNode(id); setActiveTab('graph'); }}
                style={{ cursor: 'pointer', transition: 'all 0.2s' }}
              />
              <text
                x={pos.x} y={pos.y + r + 12}
                textAnchor="middle"
                fill={hasImpact ? fillColor : '#888'}
                fontSize={node.type === 'etf' ? 11 : 9}
                fontWeight={node.type === 'etf' ? 'bold' : 'normal'}
                fontFamily="monospace"
                style={{ pointerEvents: 'none' }}
              >
                {id}
              </text>
              {hasImpact && (
                <text
                  x={pos.x} y={pos.y - r - 4}
                  textAnchor="middle"
                  fill={impactVal > 0 ? '#22C55E' : '#EF4444'}
                  fontSize={8}
                  fontFamily="monospace"
                  fontWeight="bold"
                  style={{ pointerEvents: 'none' }}
                >
                  {impactVal > 0 ? '+' : ''}{(impactVal * 100).toFixed(1)}%
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
