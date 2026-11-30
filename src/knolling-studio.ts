import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** One neutral product studio for interactive Knolling and its exported artwork.
 * Balanced fill preserves dark surfaces; Neutral keeps saturated item colours.
 * This changes lighting only: authored item materials and textures stay shared. */
export function createKnollingStudio(renderer: THREE.WebGLRenderer, scene: THREE.Scene, shadowMapSize = 4096) {
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  scene.background = new THREE.Color('#d7d0c1');

  const room = new RoomEnvironment(), pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(room, .08);
  scene.environment = environment.texture;
  scene.environmentIntensity = .4;
  room.dispose(); pmrem.dispose();

  const fill = new THREE.HemisphereLight('#ffffff', '#929292', .85);
  const floorGeometry = new THREE.PlaneGeometry(200, 200);
  const floorMaterial = new THREE.MeshStandardMaterial({ color: '#d7d0c1', roughness: 1 });
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.001; floor.receiveShadow = true;
  const light = new THREE.DirectionalLight('#ffffff', 2);
  light.position.set(-5, 14, -4); light.castShadow = true;
  const shadowSize = Math.min(shadowMapSize, renderer.capabilities.maxTextureSize);
  light.shadow.mapSize.set(shadowSize, shadowSize);
  light.shadow.normalBias = .012; light.shadow.bias = -.0001;
  scene.add(fill, floor, light);

  let disposed = false;
  return {
    environment, floor, light,
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(fill, floor, light);
      if (scene.environment === environment.texture) scene.environment = null;
      environment.dispose(); light.shadow.dispose(); floorGeometry.dispose(); floorMaterial.dispose();
    },
  };
}
