import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Eye,
  GitBranch,
  Layers,
  Maximize2,
  Sliders,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  DOMINO_STORIES,
  GRAPH_EDGES,
  GRAPH_NODES,
} from '../data/interconnectionGraph';
import {
  DOMINO_STORIES_NL,
  GRAPH_EDGES_NL,
  GRAPH_NODES_NL,
} from '../data/interconnectionGraph.nl';
import {
  EDGE_RELATION_LABELS,
  PILLAR_LABELS,
  UI_COPY,
} from '../i18n/translations';
import { Locale } from '../i18n/types';
import { AuditResult, EdgeRelationType, GraphEdge, GraphNode, PillarId } from '../types/audit';
import { EDGE_RELATION_META, PILLAR_META } from '../utils/styles';

interface InterconnectionMapProps {
  locale: Locale;
  auditResult: AuditResult;
  initialSelectedNodeId?: string | null;
  onJumpToStep: (stepId: number) => void;
}

const NODE_W = 216;
const NODE_H = 66;
const VIEW_W = 1220;
const VIEW_H = 885;

function buildEdgePath(source: GraphNode, target: GraphNode): {
  d: string;
  labelX: number;
  labelY: number;
} {
  const sameCol = Math.abs(source.x - target.x) < 40;
  if (sameCol) {
    const dir = target.y > source.y ? 1 : -1;
    const x1 = source.x + NODE_W / 2 - 12;
    const y1 = source.y + (dir > 0 ? NODE_H / 2 : -NODE_H / 2);
    const x2 = target.x + NODE_W / 2 - 12;
    const y2 = target.y + (dir > 0 ? -NODE_H / 2 : NODE_H / 2);
    const cx = x1 + 48;
    const cy = (y1 + y2) / 2;
    return {
      d: `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`,
      labelX: cx + 4,
      labelY: cy,
    };
  }

  const goingRight = target.x > source.x;
  const x1 = goingRight ? source.x + NODE_W / 2 : source.x - NODE_W / 2;
  const y1 = source.y;
  const x2 = goingRight ? target.x - NODE_W / 2 : target.x + NODE_W / 2;
  const y2 = target.y;
  const dx = Math.abs(x2 - x1);
  const c1x = goingRight ? x1 + dx * 0.45 : x1 - dx * 0.45;
  const c2x = goingRight ? x2 - dx * 0.45 : x2 + dx * 0.45;

  return {
    d: `M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}`,
    labelX: (x1 + x2) / 2,
    labelY: (y1 + y2) / 2 - 6,
  };
}

export const InterconnectionMap: React.FC<InterconnectionMapProps> = ({
  locale,
  auditResult,
  initialSelectedNodeId,
  onJumpToStep,
}) => {
  const copy = UI_COPY[locale];
  const pillarLabels = PILLAR_LABELS[locale];
  const edgeLabels = EDGE_RELATION_LABELS[locale];

  const nodes = locale === 'nl' ? GRAPH_NODES_NL : GRAPH_NODES;
  const edges = locale === 'nl' ? GRAPH_EDGES_NL : GRAPH_EDGES;
  const stories = locale === 'nl' ? DOMINO_STORIES_NL : DOMINO_STORIES;

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    initialSelectedNodeId ?? 'node_annex_iii_hr'
  );
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [overlayLiveWorkflow, setOverlayLiveWorkflow] = useState<boolean>(true);
  const [pillarFilter, setPillarFilter] = useState<PillarId | 'all'>('all');
  const [zoom, setZoom] = useState<number>(1);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const activeWorkflowNodes = useMemo(
    () => new Set(auditResult.activeGraphNodeIds),
    [auditResult.activeGraphNodeIds]
  );
  const activeWorkflowEdges = useMemo(
    () => new Set(auditResult.activeGraphEdgeIds),
    [auditResult.activeGraphEdgeIds]
  );
  const mitigatedWorkflowNodes = useMemo(
    () => new Set(auditResult.mitigatedGraphNodeIds),
    [auditResult.mitigatedGraphNodeIds]
  );

  const highlightState = useMemo(() => {
    if (activeStoryId) {
      const story = stories.find((s) => s.id === activeStoryId);
      if (story) {
        return {
          mode: 'story' as const,
          nodes: new Set(story.nodeIds),
          edges: new Set(story.edgeIds),
        };
      }
    }
    if (selectedEdgeId) {
      const edge = edges.find((e) => e.id === selectedEdgeId);
      if (edge) {
        return {
          mode: 'edge' as const,
          nodes: new Set([edge.source, edge.target]),
          edges: new Set([edge.id]),
        };
      }
    }
    if (selectedNodeId) {
      const nSet = new Set<string>([selectedNodeId]);
      const eSet = new Set<string>();

      for (const e of edges) {
        if (e.target === selectedNodeId) {
          nSet.add(e.source);
          eSet.add(e.id);
        }
      }
      const queue = [selectedNodeId];
      const visitedDown = new Set<string>([selectedNodeId]);
      while (queue.length > 0) {
        const curr = queue.shift()!;
        for (const e of edges) {
          if (e.source === curr) {
            eSet.add(e.id);
            nSet.add(e.target);
            if (!visitedDown.has(e.target)) {
              visitedDown.add(e.target);
              queue.push(e.target);
            }
          }
        }
      }
      return { mode: 'node' as const, nodes: nSet, edges: eSet };
    }
    return {
      mode: 'none' as const,
      nodes: new Set<string>(),
      edges: new Set<string>(),
    };
  }, [activeStoryId, selectedEdgeId, selectedNodeId, stories, edges]);

  const selectedNode = selectedNodeId ? nodeMap.get(selectedNodeId) ?? null : null;
  const selectedEdge = selectedEdgeId
    ? edges.find((e) => e.id === selectedEdgeId) ?? null
    : null;
  const activeStory = activeStoryId
    ? stories.find((s) => s.id === activeStoryId) ?? null
    : null;

  const incomingEdges = useMemo(
    () => (selectedNode ? edges.filter((e) => e.target === selectedNode.id) : []),
    [selectedNode, edges]
  );
  const outgoingEdges = useMemo(
    () => (selectedNode ? edges.filter((e) => e.source === selectedNode.id) : []),
    [selectedNode, edges]
  );

  const handleSelectNode = (id: string) => {
    setActiveStoryId(null);
    setSelectedEdgeId(null);
    setSelectedNodeId(id);
  };

  const handleSelectEdge = (edge: GraphEdge) => {
    setActiveStoryId(null);
    setSelectedNodeId(null);
    setSelectedEdgeId(edge.id);
  };

  const handleSelectStory = (storyId: string) => {
    if (activeStoryId === storyId) {
      setActiveStoryId(null);
      return;
    }
    setActiveStoryId(storyId);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Header & Domino Stories Strip */}
      <div className="rounded-2xl border border-[#E5E2DA] bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-700">
              <GitBranch className="h-3.5 w-3.5" />
              {copy.graphKicker}
            </div>
            <h2 className="mt-0.5 text-2xl font-bold tracking-tight text-[#141923]">
              {copy.graphTitle}
            </h2>
            <p className="mt-1 text-xs text-[#5A6475] max-w-2xl">
              {copy.graphSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOverlayLiveWorkflow((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                overlayLiveWorkflow
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                  : 'border-[#DDD9CE] bg-white text-[#465062] hover:bg-[#F4F2EC]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              {overlayLiveWorkflow
                ? copy.workflowOverlayOn(auditResult.activeGraphNodeIds.length)
                : copy.workflowOverlayOff}
            </button>
          </div>
        </div>

        {/* Guided Domino Stories */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5A6475]">
            <Compass className="h-3.5 w-3.5 text-indigo-600" />
            {copy.guidedCascades}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {stories.map((story) => {
              const isSelected = activeStoryId === story.id;
              return (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => handleSelectStory(story.id)}
                  className={`rounded-xl border p-2.5 text-left transition-all ${
                    isSelected
                      ? 'border-[#141923] bg-[#141923] text-white shadow-sm'
                      : 'border-[#E5E2DA] bg-[#FAF9F6] text-[#141923] hover:border-indigo-300 hover:bg-white'
                  }`}
                >
                  <div className="text-xs font-bold leading-snug">
                    {story.title}
                  </div>
                  <div
                    className={`mt-1 text-[10px] leading-snug ${
                      isSelected ? 'text-slate-300' : 'text-[#5A6475]'
                    }`}
                  >
                    {story.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Split: Interactive Canvas (8 cols) + Inspector Drawer (4 cols) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
        <div className="xl:col-span-8 rounded-2xl border border-[#E5E2DA] bg-white shadow-xs overflow-hidden">
          {/* Canvas Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE9E0] bg-[#FAF9F6] px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPillarFilter('all')}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                  pillarFilter === 'all'
                    ? 'bg-[#141923] text-white'
                    : 'text-[#5A6475] hover:bg-white'
                }`}
              >
                {copy.allPillars}
              </button>
              {(['ai-act', 'gdpr', 'transfers', 'ip-scraping'] as PillarId[]).map(
                (pid) => (
                  <button
                    key={pid}
                    type="button"
                    onClick={() =>
                      setPillarFilter(pillarFilter === pid ? 'all' : pid)
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                      pillarFilter === pid
                        ? `${PILLAR_META[pid].bg} ${PILLAR_META[pid].text} border ${PILLAR_META[pid].border}`
                        : 'text-[#5A6475] hover:bg-white'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${PILLAR_META[pid].dot}`}
                    />
                    {pillarLabels[pid].shortLabel}
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))}
                className="rounded-lg border border-[#DDD9CE] bg-white p-1.5 text-[#465062] hover:bg-[#F4F2EC]"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono-code w-11 text-center text-[11px] font-semibold text-[#5A6475]">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.45, +(z + 0.15).toFixed(2)))}
                className="rounded-lg border border-[#DDD9CE] bg-white p-1.5 text-[#465062] hover:bg-[#F4F2EC]"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setActiveStoryId(null);
                  setPillarFilter('all');
                }}
                className="ml-1 inline-flex items-center gap-1 rounded-lg border border-[#DDD9CE] bg-white px-2 py-1 text-[11px] font-semibold text-[#465062] hover:bg-[#F4F2EC]"
              >
                <Maximize2 className="h-3 w-3" />
                {copy.resetView}
              </button>
            </div>
          </div>

          {/* Scrollable Interactive SVG Viewport */}
          <div className="bg-dot-grid overflow-auto max-h-[700px] p-3">
            <svg
              viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
              style={{
                width: `${Math.round(100 * zoom)}%`,
                minWidth: `${Math.round(920 * zoom)}px`,
                height: 'auto',
              }}
              className="mx-auto select-none"
            >
              <defs>
                {Object.entries(EDGE_RELATION_META).map(([key, meta]) => (
                  <marker
                    key={key}
                    id={`arrow-${key}`}
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="6.5"
                    markerHeight="6.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill={meta.stroke} />
                  </marker>
                ))}
                <marker
                  id="arrow-dim"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#CBD5E1" />
                </marker>
              </defs>

              {[
                { x: 135, title: copy.col1 },
                { x: 445, title: copy.col2 },
                { x: 765, title: copy.col3 },
                { x: 1075, title: copy.col4 },
              ].map((col) => (
                <g key={col.title}>
                  <rect
                    x={col.x - 108}
                    y={10}
                    width={216}
                    height={26}
                    rx={8}
                    fill="#F4F2EC"
                    stroke="#E5E2DA"
                  />
                  <text
                    x={col.x}
                    y={27}
                    textAnchor="middle"
                    className="fill-[#5A6475] text-[10px] font-bold tracking-wider"
                  >
                    {col.title}
                  </text>
                </g>
              ))}

              {/* Edges */}
              {edges.map((edge) => {
                const src = nodeMap.get(edge.source);
                const tgt = nodeMap.get(edge.target);
                if (!src || !tgt) return null;

                const { d, labelX, labelY } = buildEdgePath(src, tgt);
                const rel = EDGE_RELATION_META[edge.relation];
                const isSelected = selectedEdgeId === edge.id;
                const isInHighlight =
                  highlightState.mode !== 'none' &&
                  highlightState.edges.has(edge.id);
                const isLiveActive =
                  overlayLiveWorkflow && activeWorkflowEdges.has(edge.id);

                const matchesPillar =
                  pillarFilter === 'all' ||
                  src.pillar === pillarFilter ||
                  tgt.pillar === pillarFilter;

                const isEmphasized =
                  matchesPillar &&
                  (isSelected ||
                    isInHighlight ||
                    (highlightState.mode === 'none' &&
                      (!overlayLiveWorkflow || isLiveActive)));

                const strokeColor = isEmphasized ? rel.stroke : '#CBD5E1';
                const strokeWidth = isSelected
                  ? 3.2
                  : isInHighlight
                    ? 2.4
                    : isLiveActive
                      ? 2.1
                      : 1.4;

                return (
                  <g
                    key={edge.id}
                    onClick={() => handleSelectEdge(edge)}
                    className="cursor-pointer group"
                  >
                    <path
                      d={d}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={14}
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      strokeOpacity={isEmphasized ? 0.95 : 0.35}
                      strokeDasharray={rel.dashed ? '6 4' : undefined}
                      markerEnd={
                        isEmphasized
                          ? `url(#arrow-${edge.relation})`
                          : 'url(#arrow-dim)'
                      }
                      className={
                        isEmphasized && (isInHighlight || isSelected)
                          ? 'edge-flow-active'
                          : ''
                      }
                    />
                    {(isInHighlight || isSelected) && (
                      <g transform={`translate(${labelX}, ${labelY})`}>
                        <rect
                          x={-72}
                          y={-10}
                          width={144}
                          height={18}
                          rx={6}
                          fill="#FFFFFF"
                          stroke={rel.stroke}
                          strokeWidth={1}
                        />
                        <text
                          x={0}
                          y={2.5}
                          textAnchor="middle"
                          fill={rel.stroke}
                          className="text-[9.5px] font-bold"
                        >
                          {edge.label.length > 23
                            ? `${edge.label.slice(0, 22)}…`
                            : edge.label}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Nodes */}
              {nodes.map((node) => {
                const pillar = PILLAR_META[node.pillar];
                const isSelected = selectedNodeId === node.id;
                const isInHighlight =
                  highlightState.mode !== 'none' &&
                  highlightState.nodes.has(node.id);
                const isLiveActive = activeWorkflowNodes.has(node.id);
                const isMitigated = mitigatedWorkflowNodes.has(node.id);
                const matchesPillar =
                  pillarFilter === 'all' || node.pillar === pillarFilter;

                const dimmed =
                  !matchesPillar ||
                  (highlightState.mode !== 'none' && !isInHighlight) ||
                  (highlightState.mode === 'none' &&
                    overlayLiveWorkflow &&
                    !isLiveActive);

                const borderColor = isSelected
                  ? '#141923'
                  : isMitigated && overlayLiveWorkflow
                    ? '#16A34A'
                    : isLiveActive && overlayLiveWorkflow
                      ? pillar.hex
                      : '#D9D5CB';

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x - NODE_W / 2}, ${node.y - NODE_H / 2})`}
                    onClick={() => handleSelectNode(node.id)}
                    className="cursor-pointer transition-opacity duration-200"
                    style={{ opacity: dimmed ? 0.32 : 1 }}
                  >
                    {isSelected && (
                      <rect
                        x={-4}
                        y={-4}
                        width={NODE_W + 8}
                        height={NODE_H + 8}
                        rx={15}
                        fill="none"
                        stroke="#4F46E5"
                        strokeWidth={2.5}
                        strokeOpacity={0.35}
                      />
                    )}
                    <rect
                      width={NODE_W}
                      height={NODE_H}
                      rx={12}
                      fill={
                        isSelected || (isLiveActive && overlayLiveWorkflow)
                          ? '#FFFFFF'
                          : '#FCFBFA'
                      }
                      stroke={borderColor}
                      strokeWidth={
                        isSelected
                          ? 2.4
                          : isLiveActive && overlayLiveWorkflow
                            ? 1.8
                            : 1.2
                      }
                    />
                    <rect
                      x={0}
                      y={0}
                      width={6}
                      height={NODE_H}
                      rx={3}
                      fill={pillar.hex}
                    />

                    {overlayLiveWorkflow && isLiveActive && (
                      <circle
                        cx={NODE_W - 14}
                        cy={14}
                        r={5}
                        fill={
                          isMitigated
                            ? '#16A34A'
                            : node.kind === 'conflict'
                              ? '#DC2626'
                              : '#4F46E5'
                        }
                      />
                    )}

                    <text
                      x={15}
                      y={24}
                      className="fill-[#141923] text-[11.5px] font-bold"
                    >
                      {node.label.length > 26
                        ? `${node.label.slice(0, 25)}…`
                        : node.label}
                    </text>

                    <text
                      x={15}
                      y={42}
                      className="fill-[#5A6475] text-[10px] font-mono"
                    >
                      {node.shortCitation}
                    </text>

                    <text
                      x={15}
                      y={57}
                      fill={pillar.hex}
                      className="text-[9px] font-bold uppercase tracking-wider"
                    >
                      {pillarLabels[node.pillar].shortLabel}
                      {overlayLiveWorkflow && isMitigated
                        ? copy.mitigatedTag
                        : overlayLiveWorkflow && isLiveActive
                          ? copy.activeTag
                          : ''}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Edge Legend Footer */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#ECE9E0] bg-[#FAF9F6] px-4 py-2.5 text-[11px]">
            <span className="font-bold text-[#5A6475] uppercase text-[10px] tracking-wider">
              {copy.linkTypes}
            </span>
            {(Object.keys(EDGE_RELATION_META) as EdgeRelationType[]).map(
              (key) => {
                const meta = EDGE_RELATION_META[key];
                return (
                  <span
                    key={key}
                    className="inline-flex items-center gap-1.5 text-[#465062]"
                  >
                    <span
                      className="inline-block h-0.5 w-4"
                      style={{
                        backgroundColor: meta.stroke,
                        borderTop: meta.dashed
                          ? `2px dashed ${meta.stroke}`
                          : undefined,
                      }}
                    />
                    {edgeLabels[key]}
                  </span>
                );
              }
            )}
          </div>
        </div>

        {/* RIGHT: Interactive Inspector */}
        <div className="xl:col-span-4 xl:sticky xl:top-20 space-y-4">
          {activeStory && (
            <div className="rounded-2xl border border-[#141923] bg-[#141923] p-5 text-white shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                  <Sparkles className="h-3 w-3" />
                  {copy.guidedBadge}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveStoryId(null)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  {copy.clearBtn}
                </button>
              </div>
              <h3 className="text-lg font-bold leading-snug">
                {activeStory.title}
              </h3>
              <p className="text-xs leading-relaxed text-slate-300">
                {activeStory.takeaway}
              </p>

              <div className="pt-2 border-t border-white/10 space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {copy.nodesInChain}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeStory.nodeIds.map((nid) => {
                    const n = nodeMap.get(nid);
                    if (!n) return null;
                    return (
                      <button
                        key={nid}
                        type="button"
                        onClick={() => handleSelectNode(nid)}
                        className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/20 transition"
                      >
                        {n.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {selectedEdge && !activeStory && (
            <div className="rounded-2xl border border-[#E5E2DA] bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${EDGE_RELATION_META[selectedEdge.relation].badgeClass}`}
                >
                  {edgeLabels[selectedEdge.relation]}
                </span>
                <span className="font-mono-code text-[11px] text-[#5A6475]">
                  {selectedEdge.citation}
                </span>
              </div>

              <div className="rounded-xl bg-[#FAF9F6] border border-[#ECE9E0] p-3 flex items-center gap-2 text-xs font-bold text-[#141923]">
                <button
                  type="button"
                  onClick={() => handleSelectNode(selectedEdge.source)}
                  className="hover:text-indigo-700 text-left"
                >
                  {nodeMap.get(selectedEdge.source)?.label}
                </button>
                <ArrowRight className="h-4 w-4 shrink-0 text-indigo-600" />
                <button
                  type="button"
                  onClick={() => handleSelectNode(selectedEdge.target)}
                  className="hover:text-indigo-700 text-left"
                >
                  {nodeMap.get(selectedEdge.target)?.label}
                </button>
              </div>

              <div>
                <div className="text-xs font-bold text-[#141923] mb-1">
                  {selectedEdge.label}
                </div>
                <p className="text-xs leading-relaxed text-[#465062]">
                  {selectedEdge.explanation}
                </p>
              </div>
            </div>
          )}

          {selectedNode && !activeStory && (
            <div className="rounded-2xl border border-[#E5E2DA] bg-white p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${PILLAR_META[selectedNode.pillar].bg} ${PILLAR_META[selectedNode.pillar].text} ${PILLAR_META[selectedNode.pillar].border}`}
                >
                  {pillarLabels[selectedNode.pillar].shortLabel}
                </span>
                {activeWorkflowNodes.has(selectedNode.id) ? (
                  mitigatedWorkflowNodes.has(selectedNode.id) ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                      <CheckCircle2 className="h-3 w-3" />
                      {copy.nodeMitigatedBadge}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-bold text-indigo-900">
                      {copy.nodeActiveBadge}
                    </span>
                  )
                ) : (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                    {copy.nodeInactiveBadge}
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-lg font-bold text-[#141923] leading-snug">
                  {selectedNode.label}
                </h3>
                <div className="font-mono-code text-xs text-[#5A6475] mt-0.5">
                  {selectedNode.shortCitation}
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[#2C3444]">
                {selectedNode.summary}
              </p>

              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-800 mb-0.5">
                  {copy.keyTakeaway}
                </div>
                <p className="text-xs leading-relaxed text-indigo-950">
                  {selectedNode.keyTakeaway}
                </p>
              </div>

              {incomingEdges.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#5A6475]">
                    {copy.triggeredBy(incomingEdges.length)}
                  </div>
                  <div className="space-y-1.5">
                    {incomingEdges.map((e) => {
                      const src = nodeMap.get(e.source);
                      if (!src) return null;
                      const rel = EDGE_RELATION_META[e.relation];
                      return (
                        <button
                          key={e.id}
                          type="button"
                          onClick={() => handleSelectEdge(e)}
                          className="w-full rounded-xl border border-[#ECE9E0] bg-[#FAF9F6] p-2.5 text-left hover:border-indigo-300 hover:bg-white transition"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#141923]">
                              {src.label}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${rel.badgeClass}`}
                            >
                              {e.label}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {outgoingEdges.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#5A6475]">
                    {copy.downstreamCascades(outgoingEdges.length)}
                  </div>
                  <div className="space-y-1.5">
                    {outgoingEdges.map((e) => {
                      const tgt = nodeMap.get(e.target);
                      if (!tgt) return null;
                      const rel = EDGE_RELATION_META[e.relation];
                      return (
                        <button
                          key={e.id}
                          type="button"
                          onClick={() => handleSelectEdge(e)}
                          className="w-full rounded-xl border border-[#ECE9E0] bg-[#FAF9F6] p-2.5 text-left hover:border-indigo-300 hover:bg-white transition"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#141923]">
                              → {tgt.label}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${rel.badgeClass}`}
                            >
                              {e.label}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => onJumpToStep(selectedNode.relatedStepId)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#DDD9CE] bg-[#FAF9F6] px-3.5 py-2 text-xs font-semibold text-[#141923] hover:bg-[#141923] hover:text-white transition"
              >
                <Sliders className="h-3.5 w-3.5" />
                {copy.editInStep(selectedNode.relatedStepId)}
              </button>
            </div>
          )}

          {!selectedNode && !selectedEdge && !activeStory && (
            <div className="rounded-2xl border border-[#E5E2DA] bg-white p-6 text-center text-xs text-[#5A6475]">
              <Layers className="mx-auto h-8 w-8 text-slate-400 mb-2" />
              {copy.emptyInspector}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
