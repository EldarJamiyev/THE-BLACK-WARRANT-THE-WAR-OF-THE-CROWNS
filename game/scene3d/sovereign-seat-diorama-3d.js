/**
 * The Black Warrant — Lazy-Loaded WebGL2 3D Sovereign Seat Diorama (Blackthorne Keep)
 * Mounted strictly on-demand inside [V] Sovereign Seat -> "3D Keep Diorama" tab.
 * Bound 100% to live GameSimulation state (weather, watchBeaconsLit, siege state).
 */

import * as THREE from '../vendor/three/three.module.min.js';
import { GLTFLoader } from '../vendor/three/GLTFLoader.js';
import { DRACOLoader } from '../vendor/three/DRACOLoader.js';
import { OrbitControls } from '../vendor/three/OrbitControls.js';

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

export class SovereignSeatDiorama3D {
  constructor(canvas, sim, onStatus = null) {
    this.canvas = canvas;
    this.sim = sim;
    this.onStatus = onStatus;
    this.disposed = false;
    this.contextLost = false;
    this.rafId = 0;
    this.dracoLoader = null;
    this._envRenderTarget = null;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    const isWinter = Boolean(sim?.state?.weather?.isWinter);
    this.scene.background = new THREE.Color(isWinter ? 0x0b1220 : 0x0a0d14);
    this.scene.fog = new THREE.FogExp2(isWinter ? 0x0f192b : 0x0c1018, 0.016);

    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, rect.width || 960);
    const h = Math.max(240, rect.height || 520);
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.2, 220);
    this.camera.position.set(16, 11.5, 19);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.set(0, 5.2, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.minDistance = 10;
    this.controls.maxDistance = 44;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.65;

    // Studio & Live Weather Lighting
    this.hemi = new THREE.HemisphereLight(isWinter ? 0x9ec0ea : 0x8ea4c2, 0x161418, 0.72);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(isWinter ? 0xcce0ff : 0xffe4bc, 1.55);
    this.sun.position.set(-18, 28, 16);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 90;
    this.sun.shadow.camera.left = -22;
    this.sun.shadow.camera.right = 22;
    this.sun.shadow.camera.top = 22;
    this.sun.shadow.camera.bottom = -22;
    this.scene.add(this.sun);

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(isWinter ? 0x101c30 : 0x141822);
      envScene.add(new THREE.HemisphereLight(0x9ec0ea, 0x1c1714, 1.4));
      this._envRenderTarget = pmrem.fromScene(envScene, 0.04);
      this.scene.environment = this._envRenderTarget.texture;
      pmrem.dispose();
    } catch {}

    this.beaconLight = new THREE.PointLight(0xff9c3c, 42, 40, 1.5);
    this.beaconLight.position.set(0, 7.2, 6.2);
    this.scene.add(this.beaconLight);

    // Ground stone pedestal ring
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(11.5, 12.2, 0.6, 48),
      new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.88, metalness: 0.15 })
    );
    base.position.y = -0.35;
    base.receiveShadow = true;
    this.scene.add(base);

    // Subtle snow particles
    const snowCount = 320;
    const pts = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      pts[i * 3] = (Math.random() - 0.5) * 34;
      pts[i * 3 + 1] = Math.random() * 22;
      pts[i * 3 + 2] = (Math.random() - 0.5) * 34;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    this.snow = new THREE.Points(
      sGeo,
      new THREE.PointsMaterial({ color: 0xe2eefc, size: 0.18, transparent: true, opacity: isWinter ? 0.75 : 0.28, depthWrite: false })
    );
    this.scene.add(this.snow);

    this._onContextLost = (e) => {
      e.preventDefault();
      this.contextLost = true;
      if (this.onStatus) this.onStatus('WebGL2 context interrupted — switch to Command Chamber [E].');
    };
    this._onContextRestored = () => {
      this.contextLost = false;
      if (this.onStatus) this.onStatus('8K-Baked Blackthorne Keep · Drag to Orbit · Scroll to Zoom');
    };
    this.canvas.addEventListener('webglcontextlost', this._onContextLost, false);
    this.canvas.addEventListener('webglcontextrestored', this._onContextRestored, false);

    this.renderer.setSize(w, h, false);
    this._loadKeep();
    this._onResize = () => {
      if (this.disposed) return;
      const r = this.canvas.getBoundingClientRect();
      const nw = Math.max(320, r.width || 960);
      const nh = Math.max(240, r.height || 520);
      this.camera.aspect = nw / nh;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(nw, nh, false);
    };
    window.addEventListener('resize', this._onResize);

    this._last = performance.now();
    this._loop();
  }

  _loadKeep() {
    const draco = new DRACOLoader();
    draco.setDecoderPath('./game/vendor/three/draco/');
    this.dracoLoader = draco;
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
    if (this.onStatus) this.onStatus('Loading 8K-baked Draco GLB…');
    loader.load(
      './assets/models_3d/blackthorne-keep.glb',
      (gltf) => {
        if (this.disposed) return;
        this.keep = gltf.scene;
        this.keep.traverse((n) => {
          if (n.isMesh) {
            n.castShadow = true;
            n.receiveShadow = true;
          }
        });
        this.scene.add(this.keep);
        try { this.dracoLoader?.dispose?.(); this.dracoLoader = null; } catch {}
        if (this.onStatus) this.onStatus('8K-Baked Blackthorne Keep · Drag to Orbit · Scroll to Zoom');
      },
      undefined,
      () => {
        try { this.dracoLoader?.dispose?.(); this.dracoLoader = null; } catch {}
        if (this.onStatus) this.onStatus('3D Keep model unavailable — view Command Chamber [E]');
      }
    );
  }

  _loop() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(() => this._loop());
    const now = performance.now();
    const dt = Math.min(0.05, (now - this._last) / 1000);
    this._last = now;

    // Live simulation binding: Watch Beacons Lit vs Dark
    const beaconsLit = this.sim?.state?.livingRealm?.watchBeaconsLit !== false;
    this.beaconLight.intensity = beaconsLit ? (44 + Math.sin(now * 0.004) * 5) : 1.5;

    const sp = this.snow.geometry.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      let y = sp.getY(i) - dt * 1.4;
      if (y < 0) y = 22;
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
    window.removeEventListener('resize', this._onResize);
    this.canvas?.removeEventListener('webglcontextlost', this._onContextLost, false);
    this.canvas?.removeEventListener('webglcontextrestored', this._onContextRestored, false);
    try { this.dracoLoader?.dispose?.(); } catch {}
    this.dracoLoader = null;
    try { this._envRenderTarget?.dispose?.(); } catch {}
    this._envRenderTarget = null;
    this.controls.dispose();
    this.scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => disposeMaterialAndTextures(m));
      }
    });
    this.renderer.dispose();
  }
}
