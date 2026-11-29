import type * as THREE from 'three';
import { officeBooks } from './book-catalog';

export type DisplayMode = 'room' | 'knolling' | 'gear';
export interface ItemPresentation { name: string; labelVisible: boolean; group?: string }
export interface DisplayGroup<T> { key: string; name: string; labelVisible: boolean; sources: T[] }

const names: Record<string, string> = {
  'Herman Miller Aeron Chair Polished Aluminium': 'Herman Miller Aeron Chair',
  'LG 27UK850 Monitor and Articulated Arm': 'LG 27UK850 Monitor',
  'Nanoleaf triangular light panels': 'Nanoleaf Light Panels',
  'Cambridge Audio Left Speaker': 'Monitor Audio Mass Speaker',
  'Cambridge Audio Right Speaker': 'Monitor Audio Mass Speaker',
  'Apple AirPods Charging Case': 'Apple AirPods 5',
  'WiiM Amp Streaming Amplifier': 'WiiM Amp',
  'Dyson Pure Cool white silver purifier': 'Dyson Pure Cool TP04',
  'Bambu AMS lite four-channel feeder': 'Bambu AMS Lite',
  'Marty McFly Funko Pop box': 'Marty McFly Funko Pop',
  'Google Nest Hub clock display': 'Google Nest Hub',
  'Gray wingback reading chair': 'Ikea STRANDMON Chair',
  'MacBook Pro 14 inch M1 Pro': 'MacBook Pro 14" M1 Pro',
  'Silver iPod and white dock': 'iPod Mini',
  'Spare white mechanical keyboard': 'Varmilo VA88Mac Keyboard',
  'White Pocket Game Console': 'Anbernic RG35XX Plus',
  'Sigma 000MC-15EL mahogany acoustic guitar': 'Sigma 000MC-15EL Acoustic Guitar',
  'PRS SE Custom 24 Whale Blue electric guitar': 'PRS SE Custom 24 Electric Guitar',
  'nofx vinyl record sleeve': 'NOFX - Punk in Drublic',
  'rancid vinyl record sleeve': 'Rancid - ...And Out Come the Wolves',
  'green-day vinyl record sleeve': 'Green Day - Dookie',
  'yellowcard vinyl record sleeve': 'Yellowcard - Ocean Avenue',
  'less-than-jake vinyl record sleeve': 'Less Than Jake - Hello Rockview',
  'reel-big-fish vinyl record sleeve': 'Reel Big Fish - Turn the Radio Off',
  'fall-out-boy vinyl record sleeve': 'Fall Out Boy - Take This to Your Grave',
  'starting-line vinyl record sleeve': 'The Starting Line - Say It Like You Mean It',
  'Framed hitchcock print': 'Alfred Hitchcock Poster',
  'Framed nolan print': 'Stanley Kubrick Poster',
  'Framed totoro print': 'My Neighbour Totoro Poster',
  'Framed spirited-away print': 'Spirited Away Poster',
  'LEGO UCS Millennium Falcon 75192': 'LEGO UCS Millennium Falcon (75192)',
  'LEGO WALL-E': 'LEGO WALL-E (21303)',
  'LEGO Nintendo Game Boy': 'LEGO Nintendo Game Boy (72046)',
  'LEGO Back to the Future DeLorean 10300': 'LEGO Back to the Future DeLorean (10300)',
  'LEGO DeLorean Time Machine 21103': 'LEGO DeLorean Time Machine (21103)',
  'LEGO BrickHeadz Marty McFly': 'LEGO BrickHeadz Marty McFly (41611)',
  'LEGO BrickHeadz Doc Brown': 'LEGO BrickHeadz Doc Brown (41611)',
  'LEGO Gizmo Gremlins Brickheadz': 'LEGO BrickHeadz Gizmo (40919)',
  'LEGO Stripe Gremlins Brickheadz': 'LEGO BrickHeadz Stripe (40919)',
};
const hidden = /Panel radiator|Sticker Covered Punk Rock Board|Rainbow Stripe Ceramic Coaster|fleece dog bed|credenza|Under Desk Electronics Enclosure|Air Freshener|Mains Plug|Double Socket|Fused Spur|Snake Plant|marvel-comics|lumbar cushion|rustic oak bookshelf|Trailing variegated ivy|collectible display riser|display cradle|OUTATIME miniature display plaque|Back to the Future Marty and Doc minifigures/i;

const site = 'https://www.trovster.com';
const itemPages: Record<string, string> = {
  'MacBook Pro 14 inch M1 Pro': 'https://www.apple.com/mac/',
  'Apple AirPods Charging Case': 'https://www.apple.com/airpods/',
  'Sigma 000MC-15EL mahogany acoustic guitar': `${site}/life/things/sigma-000mc-15el`,
  'PRS SE Custom 24 Whale Blue electric guitar': `${site}/life/things/prs-se-custom-24`,
  'Bambu Lab A1 3D printer': `${site}/prints`,
  'Bambu AMS lite four-channel feeder': `${site}/prints`,
  'Gray wingback reading chair': 'https://www.ikea.com/gb/en/p/strandmon-wing-chair-nordvalla-dark-grey-70359830/',
  'Framed hitchcock print': `${site}/movies/director/alfred-hitchcock`,
  'Framed nolan print': `${site}/movies/director/stanley-kubrick`,
  'Framed totoro print': `${site}/movies/id:143/my-neighbour-totoro`,
  'Framed spirited-away print': `${site}/movies/id:936/spirited-away`,
  'nofx vinyl record sleeve': `${site}/music/artists/nofx/albums/punk-in-drublic`,
  'rancid vinyl record sleeve': `${site}/music/artists/rancid/albums/and-out-come-the-wolves`,
  'green-day vinyl record sleeve': `${site}/music/artists/green-day/albums/dookie`,
  'yellowcard vinyl record sleeve': `${site}/music/artists/yellowcard/albums/ocean-avenue`,
  'less-than-jake vinyl record sleeve': `${site}/music/artists/less-than-jake/albums/hello-rockview`,
  'reel-big-fish vinyl record sleeve': `${site}/music/artists/reel-big-fish/albums/turn-the-radio-off`,
  'fall-out-boy vinyl record sleeve': `${site}/music/artists/fall-out-boy/albums/take-this-to-your-grave`,
  'starting-line vinyl record sleeve': `${site}/music/artists/the-starting-line/albums/say-it-like-you-mean-it`,
};
const legoPages: Record<string, string> = {
  '75192': '75192/millennium-falcon',
  '10300': '10300/back-to-the-future-time-machine',
  '21303': '21303/wall-e',
  '21108': '21108/ghostbusters-ecto-1',
  '41611': '41611/marty-mcfly-doc-brown',
  '21357': '21357/disney-pixar-luxo-jr',
  '72046': '72046/game-boy',
  '40919': '40919/gremlins-gizmo-and-stripe',
};

/** Presentation names are independent of stable geometry identifiers. */
export function getItemPresentation(sourceName: string): ItemPresentation {
  const book = officeBooks[sourceName];
  if (book) {
    // Keep hover labels compact; the detail page carries the full subtitle.
    const title = book.title.split(':', 1)[0];
    return { name: book.isbn ? `${title} (${book.isbn})` : title, labelVisible: true };
  }
  if (/^LEGO Ghostbusters Ecto-1|^Ghostbusters (Winston|Ray|Egon|Peter|Minifigure)/.test(sourceName)) {
    return { name: 'LEGO Ghostbusters (21108)', labelVisible: true, group: 'set:ghostbusters' };
  }
  if (sourceName === 'LEGO Disney Pixar Luxo Jr' || sourceName === 'Luxo yellow star ball') {
    return { name: 'LEGO Luxo Jr. (21357)', labelVisible: true, group: 'set:luxo-jr' };
  }
  const name = /filament (spool|reel)/i.test(sourceName) ? 'Filament Reel' : names[sourceName] ?? sourceName;
  return { name, labelVisible: !hidden.test(sourceName) };
}

/** Public detail pages shared by Room, Knolling selection and My Gear. */
export function getItemLink(sourceName: string): string | undefined {
  // ISBNs are numeric too; resolve books before the LEGO set-number suffix.
  const book = officeBooks[sourceName];
  if (book) return book.link;
  const code = getItemPresentation(sourceName).name.match(/\((\d+)\)$/)?.[1];
  if (code) return legoPages[code] ? `${site}/lego/${legoPages[code]}` : `${site}/lego`;
  return itemPages[sourceName];
}

/** Keep a LEGO set together without changing or removing authored room objects. */
export function groupSources<T extends { name: string }>(sources: readonly T[]): DisplayGroup<T>[] {
  const groups = new Map<string, DisplayGroup<T>>();
  for (const source of sources) {
    const presentation = getItemPresentation(source.name), key = presentation.group ?? source.name;
    const group = groups.get(key);
    if (group) group.sources.push(source);
    else groups.set(key, { key, name: presentation.name, labelVisible: presentation.labelVisible, sources: [source] });
  }
  return [...groups.values()];
}

/** Remove display-only details from a clone; the room and shared geometry stay untouched. */
export function stripDisplayParts<T extends THREE.Object3D>(object: T, mode: DisplayMode): T {
  const removed: THREE.Object3D[] = [];
  object.traverse(node => {
    const hideIn = node.userData.presentation?.hideIn as DisplayMode[] | undefined;
    if (hideIn?.includes(mode)) removed.push(node);
  });
  removed.forEach(node => node.removeFromParent());
  return object;
}
