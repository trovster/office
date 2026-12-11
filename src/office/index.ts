import * as THREE from 'three';
import { batchStatic } from '../runtime/batch';
import type { RoomModule, BuiltRoom, KnollingOptions } from '../runtime/types';
import { buildRoomBox, buildShell } from './shell';
import type { BuildContext, ItemModule } from './context';

const modules = import.meta.glob<ItemModule>('./items/*.ts');
const furnitureOrder = ['lounge', 'workstation-aeron', 'workstation', 'storage'];
const detailOrder = ['storage-printer', 'guitars', 'storage-falcon', 'workstation', 'lounge', 'storage', 'storage-collectibles', 'windowsill', 'workstation-wall', 'artwork'];
const messages: Record<string, string> = {
  lounge: 'Adding the reading chair…', 'workstation-aeron': 'Adding the office chair…',
  workstation: 'Adding the desk…', storage: 'Adding the dresser and bookcase…',
};
const detailMessages: Record<string, string> = {
  'storage-printer': 'Adding the printer and filament…', guitars: 'Adding the guitars…',
  'storage-falcon': 'Adding the Millennium Falcon…', workstation: 'Adding desk equipment…',
  lounge: 'Adding the details…', storage: 'Adding the books…',
  'storage-collectibles': 'Adding the collectibles…', windowsill: 'Adding the windowsill details…',
  'workstation-wall': 'Adding wall fixtures…', artwork: 'Hanging the artwork…',
};

export const office: RoomModule = {
  id: 'office', label: 'My Office',
  async build(options = {}): Promise<BuiltRoom> {
    const shell = buildRoomBox();
    const group = new THREE.Group(); group.name = 'office';
    group.add(shell.floor, shell.ceiling, shell.pendant, ...shell.walls.map(w => w.group));
    const q = new URLSearchParams(globalThis.location?.search ?? '');
    const only = q.get('items')?.split(','), hide = q.get('hideItems')?.split(',');
    let optimized: ReturnType<typeof batchStatic> | undefined;
    const room: BuiltRoom = {
      group, lights: shell.lights, walls: shell.walls, ceiling: [shell.ceiling], wallTop: 2.385,
      camera: { orbit: [-3.0, 3.3, 4.2], target: [0, .9, 0] },
      exposure: q.has('exp') ? Number(q.get('exp')) : 1.0,
      render: { toneMapping: q.get('tm') === 'agx' ? THREE.AgXToneMapping : THREE.NeutralToneMapping, shadowType: THREE.PCFShadowMap, ao: { radius: .22, distanceExponent: 1.5, thickness: .65, scale: 1.05, samples: 16, intensity: .75, halfRes: true }, envSize: 256, envBounces: 1, envNeutral: true },
      environment: { center: [0, 1.25, 0], intensity: q.has('env') ? Number(q.get('env')) : .6 },
      bloom: { strength: .12, radius: .3, threshold: 4.5 },
      optimize(opts) {
        if (!optimized && !q.has('nobatch')) optimized = batchStatic(group, [...shell.walls.map(w => w.group), shell.ceiling], { mergeDynamic: !!opts?.static });
        return optimized;
      },
    };
    let previews: ReturnType<typeof import('./previews')['createOfficePreviews']> | undefined;
    let message = 'Building the room…';
    const checkpoint: NonNullable<BuildContext['checkpoint']> = async object => {
      options.signal?.throwIfAborted();
      if (object && !object.parent) group.add(object);
      previews?.replaceCompleted();
      await options.onProgress?.(room, message);
      options.signal?.throwIfAborted();
    };
    const ctx: BuildContext = {
      wallGroups: shell.walls.map(w => w.group),
      attachWall: (i, o) => { shell.walls[i].group.add(o); return o; },
      addLight: light => shell.lights.add(light), checkpoint,
    };
    // Publish the untextured shell before even importing an item builder.
    await checkpoint();
    const selected = new Map<string, () => Promise<ItemModule>>();
    for (const [path, loader] of Object.entries(modules)) {
      const name = path.split('/').pop()!.replace('.ts', '');
      if (!name.startsWith('_') && (!only || only.includes(name)) && !hide?.includes(name)) selected.set(name, loader);
    }
    try {
      if (options.onProgress) {
        const { createOfficePreviews } = await import('./previews');
        options.signal?.throwIfAborted();
        previews = createOfficePreviews(room, new Set(selected.keys()));
        message = 'Filling the room…';
        for (const _ of previews.show()) await checkpoint();
      }
      const loaded = new Map<string, ItemModule>();
      const complete = new Set<string>();
      const load = async (name: string) => {
        options.signal?.throwIfAborted();
        const module = loaded.get(name) ?? await selected.get(name)!();
        loaded.set(name, module); return module;
      };
      for (const name of furnitureOrder) {
        if (!selected.has(name)) continue;
        message = messages[name];
        const module = await load(name);
        const object = await (module.buildFurniture ?? module.build)(ctx);
        object.name ||= name;
        await checkpoint(object);
        if (!module.buildFurniture) complete.add(name);
      }
      message = 'Adding room details and textures…';
      await buildShell(shell, checkpoint);
      const remaining = [...new Set([...detailOrder, ...selected.keys()])];
      for (const name of remaining) {
        if (!selected.has(name) || complete.has(name)) continue;
        message = detailMessages[name] ?? 'Adding the finishing details…';
        const module = await load(name);
        const object = await module.build(ctx);
        object.name ||= name;
        await checkpoint(object);
      }
      // Keep related possessions together, while retaining each item's editable
      // boundary and its canonical display face. Books and artwork tag themselves.
      group.traverse(o=>{
       if(!['static','dynamic'].includes(o.userData.physics?.type))return;
       const options:KnollingOptions={...o.userData.knolling};
       if(/Millennium Falcon|LEGO.*DeLorean/.test(o.name))options.rotation=[0,0,0];
       else if(/credenza|bookshelf|Snake Plant|Trailing variegated ivy|longboard|lumbar cushion|White Munny/i.test(o.name))options.rotation=[-Math.PI/2,0,0];
       options.category??=/credenza|bookshelf|Black and bamboo collectible display riser/i.test(o.name)?'Room fixtures'
        :/filament (spool|reel)/i.test(o.name)?'Printer spools'
        :/Bambu|SKADIS/i.test(o.name)?'Printing equipment'
        :/LEGO|Ghostbusters|minifigure|Luxo yellow|Munny|Funko|Hot Wheels|OUTATIME|collectible display|DeLorean.*cradle|Falcon.*cradle/i.test(o.name)?'Collectibles'
        :/guitar|longboard|Punk Rock Board/i.test(o.name)?'Guitars and boards'
        :/MAGNUS Pro Desk|Aeron Chair|reading chair|dog bed|lumbar cushion/i.test(o.name)?'Furniture'
        :/radiator|pendant|Nanoleaf|Socket|Mains Plug|Air Freshener|Dyson/i.test(o.name)?'Room fixtures'
        :/Snake Plant|Trailing variegated ivy|Telstar/i.test(o.name)?'Plants and decor'
        :'Desk equipment';
       o.userData.knolling=options;
      });

      let reflection: THREE.MeshStandardMaterial | undefined;
      group.traverse(o => {
        if (!(o instanceof THREE.Mesh)) return;
        for (const material of Array.isArray(o.material) ? o.material : [o.material]) {
          if (material instanceof THREE.MeshStandardMaterial && ['laceby-prs-finish', 'laceby-prs-clearcoat'].includes(material.name)) {
            material.color.set('#ffffff'); material.envMapIntensity = 1.2; reflection = material;
          }
        }
      });
      const lamp = group.getObjectByName('Mathmos Telstar rocket lava lamp'), lampMaterials = new Set<THREE.Material>();
      let lampChrome: THREE.MeshStandardMaterial | undefined;
      lamp?.traverse(o => {
        if (!(o instanceof THREE.Mesh)) return;
        for (const material of Array.isArray(o.material) ? o.material : [o.material]) {
          lampMaterials.add(material);
          if (material instanceof THREE.MeshStandardMaterial && material.name === 'laceby-telstar-chrome') lampChrome = material;
        }
      });
      const lampAt = lamp?.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(.13, .25, 0));
      Object.assign(room.environment, {
        mirror: reflection, mirrorAt: [.78, 1.55, 1.17],
        probes: lampChrome && lampAt ? [{ material: lampChrome, at: lampAt.toArray(), excludeMaterials: [...lampMaterials], intensity: 1.1 }] : [],
      });
      return room;
    } finally {
      previews?.dispose();
    }
  },
};
