/**
 * The Black Warrant — Real-Time WebGL2 3D Stage Engine for showcase.html
 * Zero npm runtime dependencies: loads local self-hosted Three.js ESM + Draco WASM
 * and our 8K-baked Blender 5.3 Draco `.glb` models from `assets/models_3d/`.
 */

import * as THREE from '../vendor/three/three.module.min.js';
import { GLTFLoader } from '../vendor/three/GLTFLoader.js';
import { DRACOLoader } from '../vendor/three/DRACOLoader.js';

const MODEL_PATHS = {
  keep: './assets/models_3d/blackthorne-keep.glb',
  widowsNotch: './assets/models_3d/widows-notch.glb',
  pine: './assets/models_3d/black-pine.glb',
  pillar: './assets/models_3d/basalt-pillar.glb',
  cairn: './assets/models_3d/frontier-cairn.glb',
  brazier: './assets/models_3d/watch-brazier-heather.glb',
};

export function sampleShowcaseTerrainHeight(x, z) {
  const distKeep = Math.hypot(x, z);
  if (distKeep < 15) return 0;
  const roadClear = Math.min(1, Math.abs(x) / 22);
  const ridge = (Math.sin(x * 0.045) * Math.cos(z * 0.038) * 6.5 + Math.sin(x * 0.11 + z * 0.07) * 2.1) * roadClear;
  const mountainWall = Math.max(0, (Math.abs(x) - 85) * 0.28) + Math.max(0, (-z - 280) * 0.22);
  return (ridge + mountainWall) * Math.min(1, (distKeep - 15) / 20);
}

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

export class BlackthorneStage3D {
  constructor(canvas, onProgress = null) {
    this.canvas = canvas;
    this.onProgress = onProgress;
    this.ready = false;
    this.contextLost = false;
    this.disposed = false;
    this.modelsLoaded = 0;
    this.modelsSucceeded = 0;
    this.totalModels = Object.keys(MODEL_PATHS).length;
    this.dracoLoader = null;
    this._envRenderTarget = null;

    // Initialize WebGL2 Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Scene & Alpine Twilight Atmosphere
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05070c);
    this.scene.fog = new THREE.FogExp2(0x090f1a, 0.011);

    this.camera = new THREE.PerspectiveCamera(46, Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight), 0.25, 650);
    this.camera.position.set(-14, 10, 22);
    this.cameraTarget = new THREE.Vector3(0, 5.5, 0);

    // Lighting Rig (Unlit frost-pool -> Warm Beacon Reveal + Explorer Headlight Beacon)
    this.ambientLight = new THREE.HemisphereLight(0x6d8bb8, 0x10141c, 0.22);
    this.scene.add(this.ambientLight);

    this.moonLight = new THREE.DirectionalLight(0xa7c4e8, 0.55);
    this.moonLight.position.set(-28, 36, 22);
    this.moonLight.castShadow = true;
    this.moonLight.shadow.mapSize.set(1024, 1024);
    this.moonLight.shadow.camera.near = 2;
    this.moonLight.shadow.camera.far = 140;
    const d = 32;
    this.moonLight.shadow.camera.left = -d;
    this.moonLight.shadow.camera.right = d;
    this.moonLight.shadow.camera.top = d;
    this.moonLight.shadow.camera.bottom = -d;
    this.scene.add(this.moonLight);

    // Hero Warm Beacon Pool Light (ignites on "Click to Light the Beacon")
    this.keepBeaconLight = new THREE.PointLight(0xffa042, 0.0, 48, 1.5);
    this.keepBeaconLight.position.set(0, 7.5, 5.5);
    this.scene.add(this.keepBeaconLight);

    // Explorer Dynamic Frontier Watch-Lantern SpotLight (illuminates Widow's Notch & heather!)
    this.explorerBeacon = new THREE.SpotLight(0xffb55a, 0.0, 120, Math.PI / 4.2, 0.55, 1.2);
    this.explorerBeacon.position.set(0, 6, 0);
    this.explorerBeaconTarget = new THREE.Object3D();
    this.explorerBeaconTarget.position.set(0, 2, -20);
    this.scene.add(this.explorerBeacon);
    this.scene.add(this.explorerBeaconTarget);
    this.explorerBeacon.target = this.explorerBeaconTarget;

    this.swayNodes = [];
    this.brazierLights = [];
    this.ravens = [];
    this.eagle = null;
    this.keepGroup = new THREE.Group();
    this.frontierGroup = new THREE.Group();
    this.scene.add(this.keepGroup);
    this.scene.add(this.frontierGroup);

    this._onContextLost = (e) => {
      e.preventDefault();
      this.contextLost = true;
      this.ready = false;
    };
    this._onContextRestored = () => {
      this.contextLost = false;
      if (!this.disposed && this.modelsSucceeded > 0) this.ready = true;
    };
    this.canvas.addEventListener('webglcontextlost', this._onContextLost, false);
    this.canvas.addEventListener('webglcontextrestored', this._onContextRestored, false);

    // Subtle procedural sky IBL for authentic metallic iron & wet basalt PBR speculars
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x0b1220);
      envScene.add(new THREE.HemisphereLight(0x88b0e0, 0x1a1512, 1.4));
      this._envRenderTarget = pmrem.fromScene(envScene, 0.04);
      this.scene.environment = this._envRenderTarget.texture;
      pmrem.dispose();
    } catch {}

    this._buildTerrainAndAtmosphere();
    this._buildWildlife();
    this._loadModels();
    this.resize(window.innerWidth, window.innerHeight);
  }

  _buildTerrainAndAtmosphere() {
    // Sculpted Night's Crown snowy highland ground plane
    const geo = new THREE.PlaneGeometry(520, 620, 72, 72);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, sampleShowcaseTerrainHeight(x, z));
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      color: 0x161d29,
      roughness: 0.92,
      metalness: 0.05,
    });
    const ground = new THREE.Mesh(geo, mat);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Drifting 3D Snow Motes
    const snowCount = 900;
    const snowPositions = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 260;
      snowPositions[i * 3 + 1] = Math.random() * 48;
      snowPositions[i * 3 + 2] = 40 - Math.random() * 340;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    const snowMat = new THREE.PointsMaterial({
      color: 0xdce8f8,
      size: 0.34,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    this.snowPoints = new THREE.Points(snowGeo, snowMat);
    this.scene.add(this.snowPoints);
  }

  _buildWildlife() {
    // Gliding 3D Northern Ravens (animated wing-flapping silhouette meshes)
    const wingGeo = new THREE.BufferGeometry();
    const wingVerts = new Float32Array([
      0, 0, 0.2,  -1.1, 0.18, -0.15,  0, 0, -0.35,
      0, 0, 0.2,   0, 0, -0.35,       1.1, 0.18, -0.15,
    ]);
    wingGeo.setAttribute('position', new THREE.BufferAttribute(wingVerts, 3));
    wingGeo.computeVertexNormals();
    const ravenMat = new THREE.MeshStandardMaterial({ color: 0x10141c, roughness: 0.7, side: THREE.DoubleSide });
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(wingGeo, ravenMat);
      m.scale.setScalar(0.75 + Math.random() * 0.45);
      const orbitR = 14 + Math.random() * 42;
      const baseZ = -20 - Math.random() * 170;
      this.scene.add(m);
      this.ravens.push({
        mesh: m,
        orbitR,
        baseX: (Math.random() - 0.5) * 45,
        baseZ,
        baseY: 11 + Math.random() * 14,
        speed: 0.22 + Math.random() * 0.16,
        phase: Math.random() * Math.PI * 2,
      });
    }
    // Distant High-Pass Mountain Eagle
    const eagleMat = new THREE.MeshStandardMaterial({ color: 0x4b4238, roughness: 0.65, side: THREE.DoubleSide });
    this.eagle = new THREE.Mesh(wingGeo, eagleMat);
    this.eagle.scale.setScalar(2.4);
    this.scene.add(this.eagle);
  }

  _loadModels() {
    const draco = new DRACOLoader();
    draco.setDecoderPath('./game/vendor/three/draco/');
    this.dracoLoader = draco;
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);

    const loaded = {};
    const finishOne = (succeeded) => {
      if (this.disposed) return;
      this.modelsLoaded += 1;
      if (succeeded) this.modelsSucceeded += 1;
      if (typeof this.onProgress === 'function') {
        this.onProgress(this.modelsLoaded / this.totalModels);
      }
      if (this.modelsLoaded >= this.totalModels) {
        if (this.modelsSucceeded > 0) {
          this._populateWorld(loaded);
          if (!this.contextLost) this.ready = true;
        } else {
          this.ready = false;
        }
        try {
          this.dracoLoader?.dispose?.();
          this.dracoLoader = null;
        } catch {}
      }
    };

    for (const [key, url] of Object.entries(MODEL_PATHS)) {
      loader.load(
        url,
        (gltf) => {
          if (this.disposed) return;
          const root = gltf.scene;
          root.traverse((n) => {
            if (n.isMesh) {
              n.castShadow = true;
              n.receiveShadow = true;
            }
          });
          loaded[key] = root;
          finishOne(true);
        },
        undefined,
        () => {
          finishOne(false);
        }
      );
    }
  }

  _populateWorld(loaded) {
    // 1. Centerpiece Hero: Blackthorne Keep (0, 0, 0)
    if (loaded.keep) {
      this.keepGroup.add(loaded.keep);
    }

    // 2. Widow's Notch Shattered Viaduct grounded flush along the Northern Frontier corridor
    if (loaded.widowsNotch) {
      const wn = loaded.widowsNotch;
      const wnY = sampleShowcaseTerrainHeight(14, -158);
      wn.position.set(14, wnY - 0.18, -158);
      wn.rotation.y = 0.22;
      this.frontierGroup.add(wn);
    }

    // 3. Natural Clusters of the 4 8K-baked Highland Frontier Models (seated cleanly into sampled terrain height!)
    const placeCluster = (proto, coords, scaleMin, scaleMax, sway = false, addLight = false) => {
      if (!proto) return;
      coords.forEach(([x, z], idx) => {
        const clone = proto.clone(true);
        const s = scaleMin + ((idx * 37) % 100) / 100 * (scaleMax - scaleMin);
        const groundY = sampleShowcaseTerrainHeight(x, z);
        clone.position.set(x, groundY - 0.06, z);
        clone.rotation.y = (idx * 1.47) % (Math.PI * 2);
        clone.scale.setScalar(s);
        this.frontierGroup.add(clone);
        if (sway) this.swayNodes.push({ node: clone, phase: idx * 0.9 });
        if (addLight) {
          const pl = new THREE.PointLight(0xff9838, 12, 22, 1.7);
          pl.position.set(x, groundY + 2.2 * s, z);
          this.frontierGroup.add(pl);
          this.brazierLights.push(pl);
        }
      });
    };

    placeCluster(loaded.pine, [
      [-24, -28], [-32, -46], [-18, -58], [-40, -82], [-28, -112], [-44, -142], [-26, -182],
      [26, -34], [36, -54], [22, -78], [42, -104], [30, -136], [46, -168], [32, -196],
    ], 0.85, 1.45, true, false);

    placeCluster(loaded.pillar, [
      [-14, -44], [-18, -96], [-12, -140], [16, -72], [22, -124], [32, -164],
    ], 0.9, 1.15, false, false);

    placeCluster(loaded.cairn, [
      [15, -48], [20, -90], [-22, -74], [-16, -122], [26, -148], [-12, -172],
    ], 0.85, 1.25, false, false);

    placeCluster(loaded.brazier, [
      [-9, -32], [9, -32], [-12, -84], [12, -112], [-8, -144], [24, -152],
    ], 0.9, 1.1, false, true);
  }

  resize(w, h) {
    if (this.disposed) return;
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  render(state, dt, nowSec) {
    if (this.disposed) return;
    const glow = state.beaconGlow;
    const beaconsOn = state.beaconsActive;

    // 1. Dynamic Beacon Illumination & Night Fog
    this.ambientLight.intensity = 0.14 + glow * (beaconsOn ? 0.62 : 0.34);
    this.moonLight.intensity = 0.22 + glow * 1.15;
    this.keepBeaconLight.intensity = glow * (beaconsOn ? 48 + Math.sin(nowSec * 4.2) * 5 : 4);
    this.scene.fog.density = 0.022 - glow * 0.011;

    for (let i = 0; i < this.brazierLights.length; i++) {
      this.brazierLights[i].intensity = beaconsOn ? (12 + Math.sin(nowSec * 5 + i) * 2.5) * glow : 0.4;
    }

    // 2. Swaying Highland Pines
    for (const s of this.swayNodes) {
      s.node.rotation.z = Math.sin(nowSec * 1.45 + s.phase) * 0.032;
    }

    // 3. Gliding 3D Ravens & Eagle
    for (const r of this.ravens) {
      const a = nowSec * r.speed + r.phase;
      const nx = r.baseX + Math.cos(a) * r.orbitR;
      const nz = r.baseZ + Math.sin(a) * r.orbitR;
      r.mesh.position.set(nx, r.baseY + Math.sin(a * 2.1) * 1.2, nz);
      r.mesh.rotation.y = -a;
      r.mesh.rotation.z = Math.sin(nowSec * 6.5 + r.phase) * 0.25;
    }
    if (this.eagle) {
      const ea = nowSec * 0.14;
      this.eagle.position.set(Math.sin(ea) * 65, 28 + Math.cos(ea * 1.5) * 3, -95 + Math.cos(ea) * 45);
      this.eagle.rotation.y = ea + Math.PI * 0.5;
    }

    // 4. Drifting 3D Snow
    const snowPos = this.snowPoints.geometry.attributes.position;
    for (let i = 0; i < snowPos.count; i++) {
      let y = snowPos.getY(i) - dt * 2.6;
      let x = snowPos.getX(i) - dt * 1.1;
      if (y < 0) y = 46;
      if (x < -130) x = 130;
      snowPos.setXY(i, x, y);
    }
    snowPos.needsUpdate = true;

    // 5. Camera Choreography: Stages 0-2 Orbit Keep -> Stage 3 Playable 3D Frontier + Cockpit
    const b = state.exploreBlend;
    // Orbit camera around Blackthorne Keep (0, 6, 0)
    const orbitTheta = (state.camAngle / 24) * Math.PI * 2;
    const orbitRad = 25.5 / Math.max(0.75, state.camZoom);
    const orbitH = 8.5 + state.camOffsetY * 26 - state.parallaxY * 2.2;
    const keepCamX = Math.sin(orbitTheta) * orbitRad + state.parallaxX * 3.4;
    const keepCamZ = Math.cos(orbitTheta) * orbitRad;
    const keepCamY = Math.max(2.6, orbitH);

    // Frontier Survey camera (scale world coords cleanly to 3D meters)
    const fx = state.exploreX * 0.58;
    const fz = -24 + state.exploreZ * 0.58;
    const fh = state.exploreHeading;
    const cockpitLift = state.cockpitBlend * 1.4;
    const chaseDist = (1 - state.cockpitBlend) * 9.5;
    const expCamX = fx - Math.sin(fh) * chaseDist + state.parallaxX * 1.4;
    const expCamY = 4.6 + cockpitLift - state.parallaxY * 0.9;
    const expCamZ = fz + Math.cos(fh) * chaseDist;

    const expLookX = fx + Math.sin(fh) * 32;
    const expLookY = 3.2 - state.parallaxY * 2.0;
    const expLookZ = fz - Math.cos(fh) * 32;

    this.camera.position.set(
      keepCamX * (1 - b) + expCamX * b,
      keepCamY * (1 - b) + expCamY * b,
      keepCamZ * (1 - b) + expCamZ * b
    );
    this.cameraTarget.set(
      0 * (1 - b) + expLookX * b,
      5.8 * (1 - b) + expLookY * b,
      0 * (1 - b) + expLookZ * b
    );
    this.camera.lookAt(this.cameraTarget);

    // Keep shadow frustum centered near active camera focus (Keep -> Frontier)
    this.moonLight.position.set(this.cameraTarget.x - 28, 36, this.cameraTarget.z + 22);
    this.moonLight.target.position.copy(this.cameraTarget);
    this.moonLight.target.updateMatrixWorld();

    // Explorer dynamic headlight beacon sweeps forward along heading
    this.explorerBeacon.intensity = b > 0.25 && beaconsOn ? 110 * glow : 0;
    this.explorerBeacon.position.set(expCamX, expCamY + 1.2, expCamZ);
    this.explorerBeaconTarget.position.set(expLookX, 2.2, expLookZ);

    if (!this.contextLost) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    this.disposed = true;
    this.ready = false;
    this.canvas?.removeEventListener('webglcontextlost', this._onContextLost, false);
    this.canvas?.removeEventListener('webglcontextrestored', this._onContextRestored, false);
    try { this.dracoLoader?.dispose?.(); } catch {}
    this.dracoLoader = null;
    try { this._envRenderTarget?.dispose?.(); } catch {}
    this._envRenderTarget = null;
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
