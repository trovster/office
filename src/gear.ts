import type { RoomItem } from './labels';
import { getItemPresentation } from './catalog';
import type { GearPreview } from './gear-preview';

export interface Gear {
  id: string;
  name: string;
  link: string;
  match: RegExp;
  /** Related, independently editable items included in this product's preview. */
  include?: RegExp;
  view?: [number, number, number];
}

/** Product identity and links follow trovster.com/about/uses. */
export const gear: Gear[] = [
  { id: 'macbook', name: 'MacBook Pro 14″', link: 'https://www.apple.com/mac/', match: /MacBook Pro/, view: [-1, .5, .65] },
  { id: 'monitor', name: 'LG 27UK850', link: 'https://www.lg.com/uk/monitors/lg-27UK850', match: /LG 27UK850/, view: [-1, .28, .25] },
  { id: 'keyboard', name: 'Keychron K2', link: 'https://www.keychron.com/products/keychron-k2-wireless-mechanical-keyboard', match: /Keychron K2/, view: [-1, 1.5, .1] },
  { id: 'varmilo', name: 'Varmilo VA88Mac Keyboard', link: 'https://www.trovster.com/about/uses', match: /Spare white mechanical keyboard|Varmilo VA88Mac/, view: [0, 1.5, .8] },
  { id: 'mouse', name: 'Logitech MX Master 3', link: 'https://www.logitech.com/en-gb/products/mice/mx-master-3.html', match: /Logitech MX Master 3/, view: [-.6, .8, .7] },
  { id: 'desk', name: 'Secretlab MAGNUS Pro', link: 'https://secretlab.co.uk/pages/magnus-pro', match: /Secretlab MAGNUS Pro/, view: [-1, .7, .8] },
  { id: 'chair', name: 'Herman Miller Aeron', link: 'https://www.hermanmiller.com/en_gb/products/seating/office-chairs/aeron-chairs/', match: /Herman Miller Aeron/, view: [-1, .45, 1] },
  { id: 'amp', name: 'WiiM Amp', link: 'https://wiimhome.com/wiimamp/overview', match: /WiiM Amp/, view: [-1, .8, .6] },
  { id: 'airpods', name: 'Apple AirPods 5', link: 'https://www.apple.com/airpods/', match: /^Apple AirPods Charging Case$/, view: [-1, .9, .55] },
  { id: 'speakers', name: 'Monitor Audio Mass Speaker', link: 'https://images.webfronts.com/cache/frhquhhcmhte.pdf', match: /Cambridge Audio (?:Left|Right) Speaker/, view: [-1, .45, 0] },
  { id: 'subwoofer', name: 'Cambridge Audio Minx X201', link: 'https://www.cambridgeaudio.com/gbr/en/products/speakers/minx', match: /Cambridge Minx X201/, view: [-1, .4, .6] },
  { id: 'printer', name: 'Bambu Lab A1', link: 'https://www.trovster.com/prints', match: /Bambu Lab A1 3D printer/, view: [1, .65, 1] },
  { id: 'ams', name: 'Bambu AMS Lite', link: 'https://www.trovster.com/prints', match: /Bambu AMS lite four-channel/, include: /^AMS lite (purple|white|red|blue) filament spool$/, view: [1, .65, 1] },
  { id: 'prs', name: 'PRS SE Custom 24', link: 'https://www.trovster.com/life/things/prs-se-custom-24', match: /PRS SE Custom 24/, view: [-1, .2, .4] },
  { id: 'sigma', name: 'Sigma 000MC-15EL', link: 'https://www.trovster.com/life/things/sigma-000mc-15el', match: /Sigma 000MC-15EL/, view: [-1, .2, .4] },
  { id: 'lamp', name: 'Mathmos Telstar', link: 'https://mathmos.com/lava-lamps/classic-rockets/', match: /Mathmos Telstar/, view: [1, .35, .6] },
  { id: 'dyson', name: 'Dyson Pure Cool TP04', link: 'https://www.dyson.co.uk/outlet/refurbished-air-treatment/dyson-pure-cool-tower-white-silver-refurbished', match: /Dyson Pure Cool/, view: [-1, .25, 1] },
  { id: 'nanoleaf', name: 'Nanoleaf Light Panels', link: 'https://nanoleaf.me/', match: /Nanoleaf triangular/, view: [0, .15, -1] },
];

const sourceName = (item: RoomItem) => item.sourceName ?? item.source.name;
export function gearItems(item: RoomItem, product: Gear, items: RoomItem[]) {
  return [item, ...items.filter(part => part !== item && product.include?.test(sourceName(part)))];
}
export function gearForItem(item: RoomItem) {
  const product = gear.find(candidate => candidate.match.test(sourceName(item)));
  return product ? { ...product, name: getItemPresentation(sourceName(item)).name } : undefined;
}

export function mountGear(host: HTMLElement, items: RoomItem[], createPreview: (item: RoomItem, product: Gear) => GearPreview, focus: (item: RoomItem, product: Gear) => void) {
  let disposed = false;
  const cards = gear.flatMap(definition => {
    const item = items.find(candidate => definition.match.test(sourceName(candidate)));
    if (!item) return [];
    const product = { ...definition, name: getItemPresentation(sourceName(item)).name };
    const card = document.createElement('article'); card.className = 'gear-card';
    const preview = document.createElement('button'); preview.className = 'gear-preview'; preview.setAttribute('aria-label', `${product.name}. Drag or use arrow keys to rotate; press Enter to view in room.`);
    preview.title = 'Drag to rotate · Arrow keys rotate · Home resets'; preview.dataset.gear = product.id;
    const blank = document.createElement('span'); blank.className = 'thumbnail-loading'; blank.textContent = '◌'; preview.append(blank);
    let model: GearPreview | undefined, start: {x: number; y: number} | undefined, dragged = false;
    preview.addEventListener('pointerdown', event => { start = {x: event.clientX, y: event.clientY}; dragged = false; }, true);
    preview.addEventListener('pointermove', event => { if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) dragged = true; }, true);
    preview.addEventListener('pointerup', () => { start = undefined; }, true);
    preview.addEventListener('pointercancel', () => { start = undefined; dragged = true; }, true);
    preview.addEventListener('keydown', event => {
      const rotation: Record<string, [number, number]> = { ArrowLeft: [-.16, 0], ArrowRight: [.16, 0], ArrowUp: [0, -.16], ArrowDown: [0, .16] };
      if (rotation[event.key]) { event.preventDefault(); event.stopPropagation(); model?.rotate(...rotation[event.key]); }
      if (event.key === 'Home') { event.preventDefault(); event.stopPropagation(); model?.reset(); }
    });
    const info = document.createElement('div'); info.className = 'gear-info';
    const name = document.createElement('h2'); name.textContent = product.name;
    const links = document.createElement('div'); links.className = 'gear-links';
    const look = document.createElement('button'); look.textContent = 'View in room'; look.addEventListener('click', () => focus(item, product));
    const link = document.createElement('a'); link.href = product.link; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = 'Details ↗'; link.setAttribute('aria-label', `${product.name} product details`);
    preview.addEventListener('click', event => { if (dragged && event.detail !== 0) { event.preventDefault(); return; } focus(item, product); }); links.append(look, link); info.append(name, links); card.append(preview, info); host.append(card);
    return [{ item, product, blank, load() { model = createPreview(item, product); preview.prepend(model.canvas); preview.classList.add('ready'); blank.hidden = true; }, refresh() { model?.refresh(); }, dispose() { model?.dispose(); } }];
  });
  let started = false;
  return {
    async load() {
      if (disposed) return;
      if (started) { cards.forEach(card => card.refresh()); return; } started = true;
      for (const card of cards) {
        // Paint each card's placeholder and yield between costly model uploads.
        await new Promise<void>(resolve => setTimeout(resolve, 0));
        if (disposed) return;
        try { card.load(); }
        catch (error) { console.warn(`Could not render ${card.product.name}`, error); card.blank.textContent = 'View in room'; }
      }
    },
    refresh() { if (!disposed) cards.forEach(card => card.refresh()); },
    dispose() { disposed = true; cards.forEach(card => card.dispose()); },
  };
}
