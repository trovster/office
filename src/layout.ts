import scan from './office/measurements.json';
import type { RoomItem } from './labels';

export function layoutMeasurements(polygon: number[][]) {
  const xs = polygon.map(point => point[0]), zs = polygon.map(point => point[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const area = Math.abs(polygon.reduce((sum, a, i) => {
    const b = polygon[(i + 1) % polygon.length]; return sum + a[0] * b[1] - b[0] * a[1];
  }, 0)) / 2;
  return { minX, maxX, minZ, maxZ, width: maxX - minX, depth: maxZ - minZ, area, squareFeet: area * 10.7639104 };
}

export function layoutFurniture(items: RoomItem[]) {
  return items.filter(item => /MAGNUS Pro Desk|Aeron Chair|reading chair|credenza|bookshelf|Dyson Pure Cool/i.test(item.sourceName))
    .map(item => ({ item, name: /credenza/i.test(item.sourceName) ? 'Sideboard'
      : /bookshelf/i.test(item.sourceName) ? 'Bambu Labs 3D Printer'
      : item.name }));
}

/** A measured SVG plan; independent of the orbit camera and WebGL renderer. */
export function showLayout(host: HTMLElement, items: RoomItem[], onSelect: (item: RoomItem) => void) {
  const ns = 'http://www.w3.org/2000/svg';
  const svgElement = (tag: string, attributes: Record<string, string | number> = {}, text?: string) => {
    const node = document.createElementNS(ns, tag);
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, String(value)));
    if (text) node.textContent = text;
    return node;
  };
  const m = layoutMeasurements(scan.polygon);
  const header = document.createElement('header'); header.className = 'layout-heading';
  const title = document.createElement('h1'); title.id = 'layout-title'; title.textContent = 'Layout';
  const subtitle = document.createElement('p');
  const area = document.createElement('span'); area.className = 'layout-area';
  area.textContent = `Approx. ${m.area.toFixed(1)} m² / ${Math.round(m.squareFeet)} sq ft`;
  subtitle.append(`${m.width.toFixed(2)} × ${m.depth.toFixed(2)} m overall`, area);
  header.append(title, subtitle);
  const content = document.createElement('div'); content.className = 'layout-content';
  const svg = svgElement('svg', { viewBox: `${m.minX - .55} ${m.minZ - .55} ${m.width + 1.1} ${m.depth + 1.1}`, role: 'img', 'aria-label': `Office floor plan, ${m.width.toFixed(2)} by ${m.depth.toFixed(2)} metres, ${Math.round(m.squareFeet)} square feet` });
  svg.append(svgElement('polygon', { points: scan.polygon.map(point => point.join(',')).join(' '), class: 'layout-floor' }));
  // Major floor-standing pieces keep the plan readable; small desk and shelf possessions remain in Room.
  const furniture = layoutFurniture(items);
  // Large surfaces go underneath smaller pieces, including the chair tucked
  // under the desk. Legend order and numbering stay independent of paint order.
  const footprints = [...furniture].sort((a, b) => b.item.size.x * b.item.size.z - a.item.size.x * a.item.size.z);
  for (const { item, name } of footprints) {
    const box = item.bounds;
    const group = svgElement('g', { class: 'layout-furniture' });
    group.append(svgElement('title', {}, name));
    group.append(svgElement('rect', { x: box.min.x, y: box.min.z, width: box.max.x - box.min.x, height: box.max.z - box.min.z, rx: .025 }));
    svg.append(group);
  }
  for (const wall of scan.walls) {
    svg.append(svgElement('line', { x1: wall.a[0], y1: wall.a[1], x2: wall.b[0], y2: wall.b[1], class: 'layout-wall' }));
    for (const opening of wall.openings) {
      svg.append(svgElement('line', { x1: wall.a[0] + wall.u[0] * opening.u0, y1: wall.a[1] + wall.u[2] * opening.u0,
        x2: wall.a[0] + wall.u[0] * opening.u1, y2: wall.a[1] + wall.u[2] * opening.u1, class: `layout-opening layout-${opening.kind}` }));
    }
  }
  // Numbers are always above overlapping furniture footprints.
  for (const [index, { item }] of furniture.entries()) {
    const labelZ = /MAGNUS Pro Desk/i.test(item.sourceName) ? item.bounds.min.z + .18 : item.center.z;
    svg.append(svgElement('text', { x: item.center.x, y: labelZ, class: 'layout-number' }, String(index + 1)));
  }
  svg.append(svgElement('path', { d: `M ${m.minX} ${m.minZ - .13} v -.18 M ${m.minX} ${m.minZ - .23} h ${m.width} M ${m.maxX} ${m.minZ - .13} v -.18 M ${m.maxX + .13} ${m.minZ} h .18 M ${m.maxX + .23} ${m.minZ} v ${m.depth} M ${m.maxX + .13} ${m.maxZ} h .18`, class: 'layout-dimension' }));
  svg.append(svgElement('text', { x: (m.minX + m.maxX) / 2, y: m.minZ - .34, class: 'layout-measurement' }, `${m.width.toFixed(2)} m`));
  svg.append(svgElement('text', { x: m.maxX + .38, y: (m.minZ + m.maxZ) / 2, transform: `rotate(90 ${m.maxX + .38} ${(m.minZ + m.maxZ) / 2})`, class: 'layout-measurement' }, `${m.depth.toFixed(2)} m`));
  const legend = document.createElement('aside'); legend.className = 'layout-legend';
  const list = document.createElement('ol'); list.setAttribute('role', 'list');
  furniture.forEach(({ item, name }) => {
    const entry = document.createElement('li'), button = document.createElement('button');
    button.textContent = name; button.addEventListener('click', () => onSelect(item)); entry.append(button); list.append(entry);
  });
  const key = document.createElement('li'); key.className = 'layout-opening-key';
  key.innerHTML = '<span><span class="door-key">Door</span> / <span class="window-key">Window</span></span>';
  list.append(key);
  legend.append(list); content.append(svg, legend); host.replaceChildren(header, content);
}
