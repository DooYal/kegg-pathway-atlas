import { color } from 'd3-color';
import { partition, type HierarchyRectangularNode } from 'd3-hierarchy';
import { select } from 'd3-selection';
import { arc } from 'd3-shape';
import 'd3-transition';
import { zoom, zoomIdentity, type ZoomBehavior } from 'd3-zoom';
import {
  buildAtlasHierarchy,
  type AtlasDatum,
} from '../lib/atlas';
import type { AtlasData } from '../lib/types';

const TAU = Math.PI * 2;
const RADIUS = 420;
const DURATION = 620;

interface ArcState {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

type SliceNode = HierarchyRectangularNode<AtlasDatum> & {
  current?: ArcState;
  target?: ArcState;
};

export const CATEGORY_COLORS: Record<string, string> = {
  metabolism: '#9b3f2d',
  'genetic-information-processing': '#7e5c17',
  'environmental-information-processing': '#1c6764',
  'cellular-processes': '#315e80',
  'organismal-systems': '#6d4a7c',
  'human-diseases': '#596a2a',
  'drug-development': '#3f6037',
};

const FALLBACK_COLOR = '#5c5c55';

export interface SunburstCallbacks {
  onFocusChange: (focusId: string | null) => void;
  onPathwaySelected: (pathwayId: string) => void;
  onSelectionCleared: () => void;
}

export interface SunburstController {
  focusTo: (id: string) => void;
  focusCategory: (id: string) => void;
  setSelected: (pathwayId: string | null) => void;
  resetView: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
}

function shade(base: string, kind: AtlasDatum['kind']): string {
  const parsed = color(base) ?? color(FALLBACK_COLOR)!;
  if (kind === 'category') return parsed.formatHex();
  if (kind === 'subcategory') return parsed.brighter(0.48).formatHex();
  return parsed.brighter(0.2).formatHex();
}

function interpolateState(from: ArcState, to: ArcState, t: number): ArcState {
  return {
    x0: from.x0 + (to.x0 - from.x0) * t,
    x1: from.x1 + (to.x1 - from.x1) * t,
    y0: from.y0 + (to.y0 - from.y0) * t,
    y1: from.y1 + (to.y1 - from.y1) * t,
  };
}

export function createSunburst(
  stage: HTMLElement,
  data: AtlasData,
  callbacks: SunburstCallbacks,
): SunburstController {
  const svgElement = stage.querySelector<SVGSVGElement>('#atlas-chart');
  const tooltip = stage.querySelector<HTMLElement>('#chart-tooltip');
  if (!svgElement || !tooltip) throw new Error('The chart stage is missing required elements');
  const tooltipElement = tooltip;

  const svg = select(svgElement);
  const categoryById = new Map(data.categories.map((category) => [category.id, category]));
  const pathwayById = new Map(data.pathways.map((pathway) => [pathway.id, pathway]));
  const hierarchy = buildAtlasHierarchy(data);
  const layout = partition<AtlasDatum>().size([TAU, 1])(hierarchy) as SliceNode;
  const original = new Map(
    layout.descendants().map((node) => [
      node.data.id,
      { x0: node.x0, x1: node.x1, y0: node.y0, y1: node.y1 },
    ]),
  );
  const nodeById = new Map(layout.descendants().map((node) => [node.data.id, node]));
  const depthCount = layout.height + 1;
  const slices = layout.descendants().filter((node) => node.data.kind !== 'root');

  for (const node of slices) {
    node.current = { x0: node.x0, x1: node.x1, y0: node.y0, y1: node.y1 };
    node.target = { ...node.current };
  }

  svg.attr(
    'aria-label',
    `人类 KEGG 通路层次关系图，共 ${data.pathways.length} 条通路，分为 ${data.categories.length} 个一级分类。可点击扇区，或使用搜索和完整索引。`,
  );

  // Fixed chart furniture: concentric guides, radial ticks, and the outer rule.
  const furniture = svg.append('g').attr('class', 'chart__furniture').attr('aria-hidden', 'true');
  furniture.append('circle').attr('class', 'chart__orbit chart__orbit--outer').attr('r', 462);
  furniture.append('circle').attr('class', 'chart__orbit').attr('r', 449);
  furniture.append('circle').attr('class', 'chart__orbit chart__orbit--outer').attr('r', RADIUS + 6);
  for (let index = 0; index < 60; index += 1) {
    const angle = (index / 60) * TAU;
    const inner = index % 5 === 0 ? 448 : 453;
    const outer = 462;
    furniture
      .append('line')
      .attr('class', index % 5 === 0 ? 'chart__tick chart__tick--major' : 'chart__tick')
      .attr('x1', Math.cos(angle - Math.PI / 2) * inner)
      .attr('y1', Math.sin(angle - Math.PI / 2) * inner)
      .attr('x2', Math.cos(angle - Math.PI / 2) * outer)
      .attr('y2', Math.sin(angle - Math.PI / 2) * outer);
  }

  const world = svg.append('g').attr('class', 'chart__world');
  const arcGroup = world.append('g').attr('class', 'chart__slices');
  const tickGroup = world.append('g').attr('class', 'chart__open-ticks').attr('aria-hidden', 'true');
  const labelGroup = world.append('g').attr('class', 'chart__labels').attr('aria-hidden', 'true');

  const sliceArc = arc<ArcState>()
    .startAngle((state) => state.x0)
    .endAngle((state) => state.x1)
    .padAngle((state) => Math.min((state.x1 - state.x0) / 4, 0.0035))
    .padRadius(RADIUS)
    .innerRadius((state) => state.y0 * RADIUS)
    .outerRadius((state) => Math.max(state.y0 * RADIUS, state.y1 * RADIUS - 1));

  const tickArc = arc<ArcState>()
    .startAngle((state) => state.x0 + (state.x1 - state.x0) * 0.2)
    .endAngle((state) => state.x1 - (state.x1 - state.x0) * 0.2)
    .innerRadius(RADIUS + 5)
    .outerRadius(RADIUS + 12);

  let currentFocus: SliceNode = layout;
  let selectedId: string | null = null;

  function inView(node: SliceNode, focus: SliceNode): boolean {
    return node === focus || (node.ancestors() as SliceNode[]).includes(focus);
  }

  function visibleNodes(focus: SliceNode): SliceNode[] {
    return slices.filter((node) => inView(node, focus));
  }

  function targetFor(node: SliceNode, focus: SliceNode): ArcState {
    const origin = original.get(node.data.id)!;
    const focusOrigin = original.get(focus.data.id)!;
    const span = Math.max(focusOrigin.x1 - focusOrigin.x0, Number.EPSILON);
    const x0 = Math.max(0, Math.min(1, (origin.x0 - focusOrigin.x0) / span)) * TAU;
    const x1 = Math.max(0, Math.min(1, (origin.x1 - focusOrigin.x0) / span)) * TAU;
    const relativeDepth = node.depth - focus.depth;
    const remainingDepth = Math.max(1, depthCount - focus.depth);
    return {
      x0,
      x1,
      y0: Math.max(0, relativeDepth) / remainingDepth,
      y1: Math.max(0, relativeDepth + 1) / remainingDepth,
    };
  }

  function arcPath(node: SliceNode): string {
    return sliceArc(node.current ?? { x0: 0, x1: 0, y0: 0, y1: 0 }) ?? '';
  }

  function selectedAncestorIds(): Set<string> | null {
    if (!selectedId) return null;
    const node = nodeById.get(selectedId);
    if (!node) return null;
    return new Set(node.ancestors().map((ancestor) => ancestor.data.id));
  }

  function applySelectionClasses(): void {
    const ancestors = selectedAncestorIds();
    sliceSelection
      .classed('is-selected', (node) => node.data.id === selectedId)
      .classed('is-dim', (node) => Boolean(ancestors) && !ancestors!.has(node.data.id));
    refreshLabels();
  }

  function tooltipContent(node: SliceNode): string {
    if (node.data.kind === 'category') {
      return `<span class="chart-tooltip__kind">分类</span>
        <strong>${escapeHtml(node.data.nameZh ?? node.data.name)}</strong>
        <span>${escapeHtml(node.data.name)} · ${node.value ?? 0} 条通路</span>`;
    }
    if (node.data.kind === 'subcategory') {
      return `<span class="chart-tooltip__kind">子分类</span>
        <strong>${escapeHtml(node.data.name)}</strong>
        <span>${node.value ?? 0} 条通路 · 点击放大</span>`;
    }
    const pathway = pathwayById.get(node.data.id);
    if (!pathway) return '';
    return `<span class="chart-tooltip__kind">${escapeHtml(pathway.id)}</span>
      <strong>${escapeHtml(pathway.name)}</strong>
      <span>${escapeHtml(node.data.categoryId ? categoryById.get(node.data.categoryId)?.nameZh ?? '' : '')} · ${
        pathway.openMaps.length ? '有经验证的开放图谱' : '仅 KEGG 外链'
      }</span>`;
  }

  function showTooltip(event: PointerEvent | MouseEvent, node: SliceNode): void {
    tooltipElement.innerHTML = tooltipContent(node);
    tooltipElement.hidden = false;
    const stageRect = stage.getBoundingClientRect();
    const x = 'clientX' in event ? event.clientX - stageRect.left : stageRect.width / 2;
    const y = 'clientY' in event ? event.clientY - stageRect.top : stageRect.height / 2;
    const width = 280;
    const left = Math.max(10, Math.min(x + 18, stageRect.width - width - 10));
    const top = Math.max(10, Math.min(y + 18, stageRect.height - 100));
    tooltipElement.style.transform = `translate(${left}px, ${top}px)`;
  }

  function hideTooltip(): void {
    tooltipElement.hidden = true;
  }

  const sliceSelection = arcGroup
    .selectAll<SVGPathElement, SliceNode>('path.chart-slice')
    .data(slices, (node) => node.data.id)
    .join('path')
    .attr('class', 'chart-slice')
    .attr('d', (node) => arcPath(node))
    .attr('fill', (node) =>
      shade(
        CATEGORY_COLORS[node.data.categoryId ?? ''] ?? FALLBACK_COLOR,
        node.data.kind,
      ),
    )
    .attr('data-node-id', (node) => node.data.id)
    .attr('data-kind', (node) => node.data.kind)
    .on('pointerenter', function (event: PointerEvent, node) {
      showTooltip(event, node);
      select(this).classed('is-hovered', true);
    })
    .on('pointermove', function (event: PointerEvent, node) {
      showTooltip(event, node);
    })
    .on('pointerleave', function () {
      hideTooltip();
      select(this).classed('is-hovered', false);
    })
    .on('click', function (event: MouseEvent, node) {
      event.stopPropagation();
      if (event.defaultPrevented) return;
      if (node.data.kind === 'pathway') {
        focusInternal(node.parent as SliceNode);
        callbacks.onPathwaySelected(node.data.id);
      } else {
        const destination = node === currentFocus ? (node.parent as SliceNode | null) : node;
        callbacks.onSelectionCleared();
        focusInternal(destination ?? layout);
      }
    });

  function refreshLabels(): void {
    const nodes = visibleNodes(currentFocus).filter((node) => node !== currentFocus);
    const ancestors = selectedAncestorIds();
    const labels = nodes.flatMap((node) => {
      if (ancestors && !ancestors.has(node.data.id)) return [];
      const bounds = node.target ?? node.current!;
      const span = bounds.x1 - bounds.x0;
      if (span <= 0) return [];
      const middleAngle = (bounds.x0 + bounds.x1) / 2;
      const middleRadius = ((bounds.y0 + bounds.y1) / 2) * RADIUS;
      const arcLength = span * middleRadius;
      let text = '';
      let minLength = 0;
      let className = 'chart-label';
      if (node.data.kind === 'category') {
        text = node.data.nameZh ?? node.data.name;
        const normalMin = text.length * (node.data.nameZh ? 27.5 : 15) + 16;
        const smallMin = text.length * (node.data.nameZh ? 13 : 8) + 7;
        if (arcLength < smallMin) return [];
        if (arcLength < normalMin) {
          minLength = smallMin;
          className += ' chart-label--category chart-label--category-small';
        } else {
          minLength = normalMin;
          className += ' chart-label--category';
        }
      } else if (node.data.kind === 'subcategory') {
        text = node.data.name;
        minLength = text.length * 9.2 + 14;
        className += ' chart-label--subcategory';
      } else {
        text = node.data.id;
        minLength = text.length * 8.8 + 10;
        className += ' chart-label--pathway';
      }
      if (arcLength < minLength || !text) return [];
      return [{ node, text, className, middleAngle, middleRadius }];
    });

    labelGroup
      .selectAll<SVGTextElement, (typeof labels)[number]>('text.chart-label')
      .data(labels, (label) => `${label.node.data.id}-${label.className}`)
      .join('text')
      .attr('class', (label) => label.className)
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central')
      .attr('transform', (label) => {
        const x = Math.cos(label.middleAngle - Math.PI / 2) * label.middleRadius;
        const y = Math.sin(label.middleAngle - Math.PI / 2) * label.middleRadius;
        let degrees = (label.middleAngle * 180) / Math.PI - 90;
        if (label.middleAngle > Math.PI) degrees += 180;
        return `translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${degrees.toFixed(2)})`;
      })
      .text((label) => label.text);
  }

  function refreshTicks(): void {
    const mapped = visibleNodes(currentFocus).filter(
      (node) => node.data.kind === 'pathway' && node.data.openMapCount > 0,
    );
    tickGroup
      .selectAll<SVGPathElement, SliceNode>('path.open-tick')
      .data(mapped, (node) => node.data.id)
      .join('path')
      .attr('class', 'open-tick')
      .attr('d', (node) => tickArc(node.target ?? node.current!) ?? '');
  }

  const zoomBehavior: ZoomBehavior<SVGSVGElement, unknown> = zoom<SVGSVGElement, unknown>()
    .scaleExtent([0.78, 4.5])
    .filter((event: Event) => {
      if (event.type === 'dblclick') return false;
      if (event.type === 'wheel') return true;
      if (event.type === 'mousedown') return (event as MouseEvent).button === 0;
      return true;
    })
    .on('zoom', (event) => {
      world.attr('transform', event.transform.toString());
    });
  svg.call(zoomBehavior).on('dblclick.zoom', null);
  svg.on('click', (event: MouseEvent) => {
    if (event.target === svgElement && selectedId) {
      callbacks.onSelectionCleared();
    }
  });

  function refreshInteractivity(focus: SliceNode): void {
    sliceSelection
      .style('display', (node) => (inView(node, focus) ? null : 'none'))
      .style('pointer-events', (node) => (inView(node, focus) ? null : 'none'))
      .attr('tabindex', null);
    tooltipElement.hidden = true;
  }

  function focusInternal(focus: SliceNode): void {
    if (!focus || focus === currentFocus) {
      refreshLabels();
      return;
    }
    currentFocus = focus;
    sliceSelection.interrupt();
    for (const node of slices) {
      if (inView(node, focus)) node.target = targetFor(node, focus);
      else node.target = { ...(node.current ?? node.target!) };
    }
    svg.transition().duration(DURATION).call(zoomBehavior.transform, zoomIdentity);
    sliceSelection
      .transition()
      .duration(DURATION)
      .attrTween('d', (node) => {
        const from = { ...(node.current ?? node.target!) };
        const to = node.target!;
        return (t: number) => {
          node.current = interpolateState(from, to, t);
          return arcPath(node);
        };
      });
    refreshInteractivity(focus);
    refreshTicks();
    refreshLabels();
    callbacks.onFocusChange(focus.data.kind === 'root' ? null : focus.data.id);
  }

  refreshInteractivity(layout);
  refreshTicks();
  refreshLabels();

  return {
    focusTo(id: string) {
      const node = nodeById.get(id);
      if (node) focusInternal(node);
    },
    focusCategory(id: string) {
      const node = nodeById.get(id);
      if (node) focusInternal(node);
    },
    setSelected(pathwayId: string | null) {
      selectedId = pathwayId;
      applySelectionClasses();
    },
    resetView() {
      selectedId = null;
      focusInternal(layout);
      applySelectionClasses();
      svg.transition().duration(DURATION).call(zoomBehavior.transform, zoomIdentity);
    },
    zoomIn() {
      svg.transition().duration(220).call(zoomBehavior.scaleBy, 1.28);
    },
    zoomOut() {
      svg.transition().duration(220).call(zoomBehavior.scaleBy, 1 / 1.28);
    },
    resetZoom() {
      svg.transition().duration(320).call(zoomBehavior.transform, zoomIdentity);
    },
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
