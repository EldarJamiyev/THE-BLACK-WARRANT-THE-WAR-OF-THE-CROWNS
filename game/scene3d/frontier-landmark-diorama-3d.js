/**
 * The Black Warrant — Hybrid 2D/3D Frontier Landmark Dioramas & Deep Reach 5-Stratum 3D Cross-Section
 * (game/scene3d/frontier-landmark-diorama-3d.js)
 *
 * Self-hosted Three.js ESM + Draco WASM (zero npm runtime deps, zero external CDNs).
 * Reuses the 6 sequentially 8K-baked Draco+AO GLB assets in assets/models_3d/ with
 * automatic Pure-2D fallback when WebGL2 is unavailable or context is lost.
 */

import * as THREE from '../vendor/three/three.module.min.js';
import { GLTFLoader } from '../vendor/three/GLTFLoader.js';
import { DRACOLoader } from '../vendor/three/DRACOLoader.js';
import { OrbitControls } from '../vendor/three/OrbitControls.js';
import { ensureDeepReachState } from '../deep-reach.js';

export const FRONTIER_DIORAMA_LANDMARKS = Object.freeze({
  blackthorne_keep: Object.freeze({
    id: 'blackthorne_keep',
    title: 'Blackthorne Keep — Sovereign Basalt Bastion',
    subtitle: '8K Blender 5.3 Master · Northern Sovereign Seat & Watch Brazier',
    cameraPos: [16, 11.5, 19],
    targetPos: [0, 5.2, 0],
    models: [
      { path: './assets/models_3d/blackthorne-keep.glb', pos: [0, 0, 0], scale: 1.0, rotY: 0 },
      { path: './assets/models_3d/watch-brazier-heather.glb', pos: [4.8, 0, 5.4], scale: 0.9, rotY: 0.4 },
      { path: './assets/models_3d/black-pine.glb', pos: [-7.5, 0, 4.2], scale: 0.95, rotY: 0.8 },
      { path: './assets/models_3d/black-pine.glb', pos: [7.8, 0, -3.6], scale: 0.85, rotY: 2.1 }
    ],
    pedestalColor: 0x181c24,
    beaconPos: [4.8, 3.2, 5.4]
  }),
  frostgate: Object.freeze({
    id: 'frostgate',
    title: 'Frostgate — Northern Exchange Gate & Pass Redoubt',
    subtitle: '8K Blender 5.3 Master · Granary Exchange Yard, Basalt Pillars & Signal Brazier',
    cameraPos: [15.5, 10.2, 18.5],
    targetPos: [0, 3.8, 0],
    models: [
      { path: './assets/models_3d/blackthorne-keep.glb', pos: [0, 0, -1.2], scale: 0.78, rotY: Math.PI * 0.25 },
      { path: './assets/models_3d/basalt-pillar.glb', pos: [-5.8, 0, 4.6], scale: 1.15, rotY: 0.2 },
      { path: './assets/models_3d/basalt-pillar.glb', pos: [5.8, 0, 4.6], scale: 1.15, rotY: -0.2 },
      { path: './assets/models_3d/watch-brazier-heather.glb', pos: [0, 0, 6.2], scale: 1.05, rotY: 0 },
      { path: './assets/models_3d/black-pine.glb', pos: [-8.2, 0, -2.5], scale: 1.0, rotY: 1.3 },
      { path: './assets/models_3d/black-pine.glb', pos: [8.4, 0, -1.8], scale: 0.92, rotY: 2.7 }
    ],
    pedestalColor: 0x1a202c,
    beaconPos: [0, 3.4, 6.2]
  }),
  greybridge: Object.freeze({
    id: 'greybridge',
    title: 'Greybridge — Western Crossing & Frontier Span',
    subtitle: '8K Blender 5.3 Master · Stone Crossing Arch, Survey Cairns & Warden Watchfire',
    cameraPos: [14.8, 9.4, 17.5],
    targetPos: [0, 2.8, 0],
    models: [
      { path: './assets/models_3d/widows-notch.glb', pos: [0, 0, 0], scale: 0.92, rotY: 0.15 },
      { path: './assets/models_3d/frontier-cairn.glb', pos: [-6.4, 0, 3.8], scale: 1.1, rotY: 0.5 },
      { path: './assets/models_3d/frontier-cairn.glb', pos: [6.4, 0, -3.5], scale: 1.0, rotY: 2.2 },
      { path: './assets/models_3d/watch-brazier-heather.glb', pos: [4.2, 0, 5.2], scale: 0.95, rotY: 0.8 },
      { path: './assets/models_3d/black-pine.glb', pos: [-7.8, 0, -4.4], scale: 0.95, rotY: 1.7 }
    ],
    pedestalColor: 0x1b1e22,
    beaconPos: [4.2, 3.0, 5.2]
  }),
  widows_notch: Object.freeze({
    id: 'widows_notch',
    title: "Widow's Notch — Sealed Mountain Defile & Broken Arch",
    subtitle: '8K Blender 5.3 Master · Survey Boundary Pillars, Sealed Subsurface Approach & Cairn',
    cameraPos: [15.2, 10.5, 17.0],
    targetPos: [0, 3.2, 0],
    models: [
      { path: './assets/models_3d/widows-notch.glb', pos: [0, 0, 0], scale: 1.05, rotY: 0 },
      { path: './assets/models_3d/basalt-pillar.glb', pos: [-6.8, 0, 2.4], scale: 1.2, rotY: 0.4 },
      { path: './assets/models_3d/frontier-cairn.glb', pos: [5.5, 0, 4.4], scale: 1.15, rotY: 1.2 },
      { path: './assets/models_3d/watch-brazier-heather.glb', pos: [-3.4, 0, 5.8], scale: 0.9, rotY: -0.5 },
      { path: './assets/models_3d/black-pine.glb', pos: [7.6, 0, -3.8], scale: 0.88, rotY: 0.9 }
    ],
    pedestalColor: 0x161920,
    beaconPos: [-3.4, 2.9, 5.8]
  })
});

export const SUPPORTED_LANDMARK_3D_IDS = Object.freeze(Object.keys(FRONTIER_DIORAMA_LANDMARKS));

function disposeMaterialAndTextures(mat) {
  if (!mat) return;
  const texKeys = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap', 'envMap'];
  for (const key of texKeys) {
    if (mat[key] && typeof mat[key].dispose === 'function') {
      mat[key].dispose();
    }
  }
  if (typeof mat.dispose === 'function') mat.dispose();
}

function attachSkyEnvironment(renderer, scene, isWinter) {
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(isWinter ? 0x101c30 : 0x141822);
    envScene.add(new THREE.HemisphereLight(0x9ec0ea, 0x1c1714, 1.35));
    const rt = pmrem.fromScene(envScene, 0.04);
    scene.environment = rt.texture;
    pmrem.dispose();
    return rt;
  } catch {
    return null;
  }
}

function disposeObjectTree(root) {
  if (!root || typeof root.traverse !== 'function') return;
  root.traverse((obj) => {
    if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => disposeMaterialAndTextures(m));
    }
  });
}

function createSafeWebGLRenderer(canvas, onStatus, fallbackMessage) {
  try {
    return new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  } catch {
    if (typeof onStatus === 'function') onStatus(fallbackMessage);
    return null;
  }
}

export class FrontierLandmarkDiorama3D {
  constructor(canvas, sim, landmarkId = 'blackthorne_keep', onStatus = null) {
    this.canvas = canvas;
    this.sim = sim;
    this.config = FRONTIER_DIORAMA_LANDMARKS[landmarkId] || FRONTIER_DIORAMA_LANDMARKS.blackthorne_keep;
    this.onStatus = onStatus;
    this.disposed = false;
    this.contextLost = false;
    this.rafId = 0;
    this.dracoLoader = null;
    this._envRenderTarget = null;
    this._loadedCount = 0;
    this._templateScenes = new Map();

    this.renderer = createSafeWebGLRenderer(
      canvas,
      onStatus,
      'WebGL2 unavailable — Pure-2D Settlement View remains active.'
    );
    if (!this.renderer) {
      this.disposed = true;
      return;
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const isWinter = Boolean(sim?.state?.weather?.isWinter);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(isWinter ? 0x0b1220 : 0x0a0d14);
    this.scene.fog = new THREE.FogExp2(isWinter ? 0x0f192b : 0x0c1018, 0.015);

    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, rect.width || 880);
    const h = Math.max(240, rect.height || 420);
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.2, 220);
    this.camera.position.set(...this.config.cameraPos);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.set(...this.config.targetPos);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 42;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.55;

    this.hemi = new THREE.HemisphereLight(isWinter ? 0x9ec0ea : 0x8ea4c2, 0x161418, 0.74);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(isWinter ? 0xcce0ff : 0xffe4bc, 1.55);
    this.sun.position.set(-18, 28, 16);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.scene.add(this.sun);

    this._envRenderTarget = attachSkyEnvironment(this.renderer, this.scene, isWinter);

    this.beaconLight = new THREE.PointLight(0xff9c3c, 42, 42, 1.5);
    this.beaconLight.position.set(...this.config.beaconPos);
    this.scene.add(this.beaconLight);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(11.8, 12.6, 0.65, 48),
      new THREE.MeshStandardMaterial({ color: this.config.pedestalColor, roughness: 0.88, metalness: 0.14 })
    );
    base.position.y = -0.35;
    base.receiveShadow = true;
    this.scene.add(base);

    // Atmospheric winter flurries bound to live weather
    const snowCount = 280;
    const pts = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      pts[i * 3] = (Math.random() - 0.5) * 32;
      pts[i * 3 + 1] = Math.random() * 20;
      pts[i * 3 + 2] = (Math.random() - 0.5) * 32;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    this.snow = new THREE.Points(
      sGeo,
      new THREE.PointsMaterial({ color: 0xe2eefc, size: 0.17, transparent: true, opacity: isWinter ? 0.72 : 0.25, depthWrite: false })
    );
    this.scene.add(this.snow);

    this._onContextLost = (e) => {
      e.preventDefault();
      this.contextLost = true;
      if (this.onStatus) this.onStatus('WebGL2 context interrupted — Pure-2D Settlement View remains active.');
    };
    this._onContextRestored = () => {
      this.contextLost = false;
      if (this.onStatus) this.onStatus(`${this.config.title} · Drag to Orbit · Scroll to Zoom`);
    };
    this.canvas.addEventListener('webglcontextlost', this._onContextLost, false);
    this.canvas.addEventListener('webglcontextrestored', this._onContextRestored, false);

    this.renderer.setSize(w, h, false);
    this._loadModels();

    this._onResize = () => {
      if (this.disposed) return;
      const r = this.canvas.getBoundingClientRect();
      const nw = Math.max(320, r.width || 880);
      const nh = Math.max(240, r.height || 420);
      this.camera.aspect = nw / nh;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(nw, nh, false);
    };
    window.addEventListener('resize', this._onResize);

    this._last = performance.now();
    this._loop();
  }

  _loadModels() {
    const draco = new DRACOLoader();
    draco.setDecoderPath('./game/vendor/three/draco/');
    this.dracoLoader = draco;
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);

    const grouped = new Map();
    for (const spec of this.config.models) {
      if (!grouped.has(spec.path)) grouped.set(spec.path, []);
      grouped.get(spec.path).push(spec);
    }

    const uniquePaths = Array.from(grouped.keys());
    const total = uniquePaths.length;
    let settled = 0;

    if (this.onStatus) {
      this.onStatus(`Loading ${total} unique 8K-baked Draco GLB asset(s) (${this.config.models.length} placements)…`);
    }

    const finalize = () => {
      if (settled < total) return;
      try { this.dracoLoader?.dispose?.(); this.dracoLoader = null; } catch {}
      if (this.disposed) return;
      if (this.onStatus) {
        this.onStatus(
          this._loadedCount > 0
            ? `${this.config.title} · Drag to Orbit · Scroll to Zoom`
            : '3D Landmark assets unavailable — Pure-2D Settlement View remains active.'
        );
      }
    };

    for (const [assetPath, specs] of grouped.entries()) {
      loader.load(
        assetPath,
        (gltf) => {
          settled++;
          if (this.disposed) {
            disposeObjectTree(gltf?.scene);
            finalize();
            return;
          }
          const template = gltf.scene;
          this._templateScenes.set(assetPath, template);
          specs.forEach((spec, idx) => {
            const root = idx === 0 ? template : template.clone(true);
            root.position.set(...spec.pos);
            root.scale.setScalar(spec.scale || 1);
            root.rotation.y = spec.rotY || 0;
            root.traverse((n) => {
              if (n.isMesh) {
                n.castShadow = true;
                n.receiveShadow = true;
              }
            });
            this.scene.add(root);
            this._loadedCount++;
          });
          finalize();
        },
        undefined,
        () => {
          settled++;
          finalize();
        }
      );
    }
  }

  _loop() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(() => this._loop());
    const now = performance.now();
    const dt = Math.min(0.05, (now - this._last) / 1000);
    this._last = now;

    const beaconsLit = this.sim?.state?.livingRealm?.watchBeaconsLit !== false;
    const activeSiege = Boolean(this.sim?.state?.logistics?.activeSieges?.[this.config.id]?.active);
    this.beaconLight.color.setHex(activeSiege ? 0xff5a2a : 0xff9c3c);
    this.beaconLight.intensity = (beaconsLit || activeSiege)
      ? (44 + Math.sin(now * 0.0045) * 6)
      : 1.5;

    const sp = this.snow.geometry.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      let y = sp.getY(i) - dt * 1.3;
      if (y < 0) y = 20;
      sp.setY(i, y);
    }
    sp.needsUpdate = true;

    this.controls.update();
    if (!this.contextLost) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  destroy() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    if (this._onResize) window.removeEventListener('resize', this._onResize);
    if (this._onContextLost) this.canvas?.removeEventListener('webglcontextlost', this._onContextLost, false);
    if (this._onContextRestored) this.canvas?.removeEventListener('webglcontextrestored', this._onContextRestored, false);
    try { this.dracoLoader?.dispose?.(); } catch {}
    this.dracoLoader = null;
    try { this._envRenderTarget?.dispose?.(); } catch {}
    this._envRenderTarget = null;
    this._templateScenes?.clear?.();
    this.controls?.dispose?.();
    disposeObjectTree(this.scene);
    this.renderer?.dispose?.();
  }
}

/**
 * Interactive 3D Five-Stratum Deep Reach Engineering Cross-Section
 * Grounded non-supernatural subsurface survey cutaway bound to sim.state.deepReach.
 * Visually encodes the 5 lawful strata, mapped arterial galleries, structural integrity,
 * zero registered Domain surface entrances, and sealed Widow's Notch shaft.
 */
export class DeepReachCrossSection3D {
  constructor(canvas, sim, onStatus = null) {
    this.canvas = canvas;
    this.sim = sim;
    this.onStatus = onStatus;
    this.disposed = false;
    this.contextLost = false;
    this.rafId = 0;
    this.dracoLoader = null;
    this._envRenderTarget = null;
    this._stratumMeshes = [];

    this.renderer = createSafeWebGLRenderer(
      canvas,
      onStatus,
      'WebGL2 unavailable — Pure-2D Deep Reach ledger remains active.'
    );
    if (!this.renderer) {
      this.disposed = true;
      return;
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0c0b0a);
    this.scene.fog = new THREE.FogExp2(0x0c0b0a, 0.018);

    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, rect.width || 680);
    const h = Math.max(240, rect.height || 340);
    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.2, 160);
    this.camera.position.set(14.5, 6.2, 16.5);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.set(0, -1.5, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 9;
    this.controls.maxDistance = 36;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.4;

    this.scene.add(new THREE.HemisphereLight(0xbba98d, 0x1a1510, 0.78));
    const key = new THREE.DirectionalLight(0xf3d7a8, 1.35);
    key.position.set(12, 18, 14);
    this.scene.add(key);

    this._envRenderTarget = attachSkyEnvironment(this.renderer, this.scene, false);

    this._buildEngineeringCutaway();
    this._loadSurfaceBoundaryMarkers();

    this._onContextLost = (e) => {
      e.preventDefault();
      this.contextLost = true;
      if (this.onStatus) this.onStatus('WebGL2 context interrupted — Pure-2D Deep Reach ledger remains active.');
    };
    this._onContextRestored = () => {
      this.contextLost = false;
      if (this.onStatus) this.onStatus('5-Stratum Deep Reach Engineering Cross-Section · Drag to Orbit · Scroll to Zoom');
    };
    this.canvas.addEventListener('webglcontextlost', this._onContextLost, false);
    this.canvas.addEventListener('webglcontextrestored', this._onContextRestored, false);

    this.renderer.setSize(w, h, false);
    this._onResize = () => {
      if (this.disposed) return;
      const r = this.canvas.getBoundingClientRect();
      const nw = Math.max(320, r.width || 680);
      const nh = Math.max(240, r.height || 340);
      this.camera.aspect = nw / nh;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(nw, nh, false);
    };
    window.addEventListener('resize', this._onResize);

    if (this.onStatus) {
      this.onStatus('5-Stratum Deep Reach Engineering Cross-Section · Drag to Orbit · Scroll to Zoom');
    }

    this._loop();
  }

  _buildEngineeringCutaway() {
    const dr = ensureDeepReachState(this.sim?.state?.deepReach);
    const layers = Array.isArray(dr.layers) ? dr.layers : [];
    const stratumColors = [0x3d352b, 0x342f2a, 0x2c2b2e, 0x25282c, 0x1f2226];
    const galleryMat = new THREE.MeshStandardMaterial({ color: 0xc59f5c, roughness: 0.55, metalness: 0.32 });
    const sealedMat = new THREE.MeshStandardMaterial({ color: 0x9b3e3e, roughness: 0.72, metalness: 0.2 });

    // Surface mountain cap (zero registered Domain surface entrances)
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(13.2, 0.6, 8.2),
      new THREE.MeshStandardMaterial({ color: 0x2d3238, roughness: 0.92, metalness: 0.08 })
    );
    cap.position.set(0, 3.2, 0);
    this.scene.add(cap);

    // Sealed Widow's Notch cap stone marker on exterior ridge
    const sealBlock = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 1.4), sealedMat);
    sealBlock.position.set(5.1, 3.8, 0.4);
    this.scene.add(sealBlock);

    // 5 stacked geological strata with survey-scaled arterial gallery conduits
    const count = Math.max(5, layers.length);
    for (let i = 0; i < count; i++) {
      const layer = layers[i] || { name: `Stratum ${i + 1}`, surveyPct: Math.max(10, 80 - i * 16) };
      const y = 1.6 - i * 1.85;
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(12.6, 1.35, 7.6),
        new THREE.MeshStandardMaterial({
          color: stratumColors[i % stratumColors.length],
          roughness: 0.9,
          metalness: 0.1,
          transparent: true,
          opacity: 0.86
        })
      );
      slab.position.set(0, y, 0);
      this.scene.add(slab);

      const surveyRatio = Math.max(0.08, Math.min(1, Number(layer.surveyPct || 0) / 100));
      const galleryLen = 10.8 * surveyRatio;
      const arterial = new THREE.Mesh(new THREE.BoxGeometry(galleryLen, 0.24, 0.36), galleryMat);
      arterial.position.set(-5.4 + galleryLen * 0.5, y, 3.88);
      this.scene.add(arterial);

      // Vertical hoist/ventilation linkage between mapped strata
      if (i > 0) {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.85, 10), galleryMat);
        shaft.position.set(-3.2 + i * 1.25, y + 0.92, 3.88);
        this.scene.add(shaft);
      }

      this._stratumMeshes.push({ slab, arterial, index: i });
    }
  }

  _loadSurfaceBoundaryMarkers() {
    const draco = new DRACOLoader();
    draco.setDecoderPath('./game/vendor/three/draco/');
    this.dracoLoader = draco;
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
    loader.load(
      './assets/models_3d/basalt-pillar.glb',
      (gltf) => {
        if (this.disposed) {
          disposeObjectTree(gltf?.scene);
          try { this.dracoLoader?.dispose?.(); this.dracoLoader = null; } catch {}
          return;
        }
        const pillar = gltf.scene;
        pillar.position.set(-4.8, 3.5, 0);
        pillar.scale.setScalar(0.55);
        this.scene.add(pillar);
        try { this.dracoLoader?.dispose?.(); this.dracoLoader = null; } catch {}
      },
      undefined,
      () => {
        try { this.dracoLoader?.dispose?.(); this.dracoLoader = null; } catch {}
      }
    );
  }

  _loop() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(() => this._loop());
    this.controls.update();
    if (!this.contextLost) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  destroy() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    if (this._onResize) window.removeEventListener('resize', this._onResize);
    if (this._onContextLost) this.canvas?.removeEventListener('webglcontextlost', this._onContextLost, false);
    if (this._onContextRestored) this.canvas?.removeEventListener('webglcontextrestored', this._onContextRestored, false);
    try { this.dracoLoader?.dispose?.(); } catch {}
    this.dracoLoader = null;
    try { this._envRenderTarget?.dispose?.(); } catch {}
    this._envRenderTarget = null;
    this._templateScenes?.clear?.();
    this.controls?.dispose?.();
    disposeObjectTree(this.scene);
    this.renderer?.dispose?.();
  }
}
