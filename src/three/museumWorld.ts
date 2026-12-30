import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ART, imgPath, LightingMood, TabId } from '../data/museum';
import { buildLouvreCourtyard, LOUVRE_MOODS } from './louvreBuilder';
import {
  createBrassPlaqueTexture,
  createFramedArtwork,
  createProceduralTextures,
  createSpotlightConeMaterial,
} from './textures';

export interface MuseumWorldController {
  setMood: (mood: LightingMood) => void;
  setTab: (tab: TabId) => void;
  setMonthIndex: (index: number) => void;
  setHallScroll: (progress: number) => void;
  setIntroLightLevel: (level: number) => void;
  setIntroDolly: (progress: number) => void;
  setLouvreWindowEl: (el: HTMLElement | null) => void;
  triggerGoldBurst: () => void;
  dispose: () => void;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

const MOOD_RIG = {
  dawn: {
    bg: new THREE.Color('#13141B'),
    keyColor: new THREE.Color('#FFD2AE'),
    keyIntensity: 1.9,
    hemiSky: new THREE.Color('#D5A99D'),
    hemiGround: new THREE.Color('#191F1C'),
    hemiIntensity: 0.72,
    spotColor: new THREE.Color('#FFE0B8'),
  },
  day: {
    bg: new THREE.Color('#0E1E1B'),
    keyColor: new THREE.Color('#FFF0CA'),
    keyIntensity: 2.35,
    hemiSky: new THREE.Color('#BFD6D0'),
    hemiGround: new THREE.Color('#162622'),
    hemiIntensity: 0.85,
    spotColor: new THREE.Color('#FFF2CE'),
  },
  sunset: {
    bg: new THREE.Color('#171116'),
    keyColor: new THREE.Color('#FFC088'),
    keyIntensity: 2.1,
    hemiSky: new THREE.Color('#BA816F'),
    hemiGround: new THREE.Color('#1A1416'),
    hemiIntensity: 0.7,
    spotColor: new THREE.Color('#FFD096'),
  },
  night: {
    bg: new THREE.Color('#07110F'),
    keyColor: new THREE.Color('#EBD59A'),
    keyIntensity: 1.55,
    hemiSky: new THREE.Color('#476978'),
    hemiGround: new THREE.Color('#07110F'),
    hemiIntensity: 0.56,
    spotColor: new THREE.Color('#F2D898'),
  },
};

export function createMuseumWorld(
  container: HTMLElement,
  opts: {
    initialMood: LightingMood;
    initialTab: TabId;
    initialMonth: number;
    reducedMotion: boolean;
    onContextLost?: () => void;
    onFallback?: () => void;
  }
): MuseumWorldController | null {
  const isSoftwareGl = detectSoftwareGl();
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
  } catch {
    opts.onFallback?.();
    return null;
  }

  const isMobile = window.innerWidth < 768;
  const maxDpr = isSoftwareGl ? 1 : isMobile ? 1.25 : 1.5;
  let vpWidth = container.clientWidth || window.innerWidth;
  let vpHeight = Math.max(1, container.clientHeight || window.innerHeight);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.setSize(vpWidth, vpHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false;
  renderer.autoClear = false;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.willChange = 'transform';
  container.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

  // =========================================================================
  // SCENE 1: GRAND EMERALD MUSEUM HALL (Full-viewport ambient backdrop & 12 halls)
  // =========================================================================
  const scene = new THREE.Scene();
  scene.background = MOOD_RIG[opts.initialMood].bg.clone();
  scene.fog = new THREE.FogExp2(MOOD_RIG[opts.initialMood].bg.getHex(), 0.048);
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(42, vpWidth / vpHeight, 0.1, 80);
  camera.position.set(0, 1.78, 6.2);

  const hemi = new THREE.HemisphereLight(
    MOOD_RIG[opts.initialMood].hemiSky.getHex(),
    MOOD_RIG[opts.initialMood].hemiGround.getHex(),
    MOOD_RIG[opts.initialMood].hemiIntensity
  );
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(
    MOOD_RIG[opts.initialMood].keyColor.getHex(),
    MOOD_RIG[opts.initialMood].keyIntensity
  );
  keyLight.position.set(3.8, 5.4, 5.2);
  keyLight.castShadow = false;
  scene.add(keyLight);

  const coneMatMain = createSpotlightConeMaterial(0xf2d898, 0.13);
  const coneMatSide = createSpotlightConeMaterial(0xe5c988, 0.09);

  const mainGroup = new THREE.Group();
  scene.add(mainGroup);

  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 10),
    new THREE.MeshStandardMaterial({
      map: textures.wallMap,
      roughness: 0.84,
      metalness: 0.04,
    })
  );
  backWall.position.set(0, 3.2, -5.2);
  mainGroup.add(backWall);

  const galleryFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 18),
    new THREE.MeshStandardMaterial({
      map: textures.marbleMap,
      roughnessMap: textures.marbleRough,
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.22,
      envMapIntensity: 1.15,
    })
  );
  galleryFloor.rotation.x = -Math.PI / 2;
  galleryFloor.position.set(0, -0.02, 2.5);
  mainGroup.add(galleryFloor);

  const colMat = new THREE.MeshStandardMaterial({
    map: textures.columnMap,
    color: 0xd8dfd6,
    roughness: 0.42,
    metalness: 0.12,
  });
  const colGoldMat = new THREE.MeshStandardMaterial({
    color: 0xc6a45c,
    metalness: 0.92,
    roughness: 0.24,
  });
  const addColumn = (x: number, z: number, parent: THREE.Object3D) => {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.36, 0.92), colMat);
    plinth.position.y = 0.18;
    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 8, 20), colGoldMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.38;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.36, 5.8, 24), colMat);
    shaft.position.y = 3.28;
    const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 20), colGoldMat);
    neckRing.rotation.x = Math.PI / 2;
    neckRing.position.y = 6.1;
    const capital = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.32, 0.96), colGoldMat);
    capital.position.y = 6.32;
    cg.add(plinth, baseRing, shaft, neckRing, capital);
    parent.add(cg);
  };
  addColumn(-4.9, 0.4, mainGroup);
  addColumn(4.9, 0.4, mainGroup);

  const createSpotCone = (x: number, z: number, targetY: number, mat: THREE.ShaderMaterial) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 6.4, 24, 1, true), mat);
    cone.position.set(x, targetY, z);
    cone.renderOrder = 4;
    return cone;
  };
  mainGroup.add(
    createSpotCone(0, -1.8, 3.3, coneMatMain),
    createSpotCone(-3.4, -0.6, 3.4, coneMatSide),
    createSpotCone(3.4, -0.6, 3.4, coneMatSide)
  );

  // Subtle featured month painting in the background gallery hall
  const initialArt = ART[opts.initialMonth] || ART[0];
  const heroFrame = createFramedArtwork({
    width: 1.35,
    height: 1.65,
    textures,
    title: initialArt.title,
    subtitle: initialArt.artist,
    isSoftwareGl,
  });
  heroFrame.group.position.set(3.2, 2.25, -4.6);
  heroFrame.group.rotation.y = -0.18;
  mainGroup.add(heroFrame.group);

  // --- 12-HALL GALLERY CORRIDOR (for "القاعات" view) ---
  const corridorGroup = new THREE.Group();
  corridorGroup.visible = false;
  scene.add(corridorGroup);

  const hallSpacing = 5.4;
  const corridorLen = ART.length * hallSpacing + 10;
  const corridorWall = new THREE.Mesh(
    new THREE.PlaneGeometry(corridorLen, 7.6),
    new THREE.MeshStandardMaterial({
      map: textures.wallMap,
      roughness: 0.85,
      metalness: 0.04,
    })
  );
  corridorWall.position.set(((ART.length - 1) * hallSpacing) / 2, 3.3, -1.6);
  corridorGroup.add(corridorWall);

  const corridorFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(corridorLen, 10),
    new THREE.MeshStandardMaterial({
      map: textures.marbleMap,
      roughnessMap: textures.marbleRough,
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.22,
    })
  );
  corridorFloor.rotation.x = -Math.PI / 2;
  corridorFloor.position.set(((ART.length - 1) * hallSpacing) / 2, 0, 2.5);
  corridorGroup.add(corridorFloor);

  const textureLoader = new THREE.TextureLoader();
  const artTextures = new Map<string, THREE.Texture>();
  const pendingLoads = new Set<string>();

  const loadArtTexture = (artId: string, onReady: (tex: THREE.Texture) => void) => {
    const existing = artTextures.get(artId);
    if (existing) {
      onReady(existing);
      return;
    }
    if (pendingLoads.has(artId)) return;
    pendingLoads.add(artId);
    textureLoader.load(
      imgPath(artId),
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        artTextures.set(artId, tex);
        pendingLoads.delete(artId);
        onReady(tex);
      },
      undefined,
      () => {
        pendingLoads.delete(artId);
      }
    );
  };

  const hallFrames: Array<ReturnType<typeof createFramedArtwork> & { artId: string }> = [];
  ART.forEach((artwork, idx) => {
    const x = idx * hallSpacing;
    const framed = createFramedArtwork({
      width: 2.05,
      height: 1.55,
      textures,
      title: artwork.title,
      subtitle: `${artwork.museum} · ${artwork.city}`,
      isSoftwareGl,
    });
    framed.group.position.set(x, 2.05, -1.45);
    corridorGroup.add(framed.group);
    hallFrames.push({ ...framed, artId: artwork.id });

    if (idx % 2 === 0) {
      addColumn(x - hallSpacing * 0.5, -0.3, corridorGroup);
    }
    const sc = createSpotCone(x, -0.95, 3.6, coneMatSide);
    sc.scale.set(0.75, 0.9, 0.75);
    corridorGroup.add(sc);
  });

  const updateHeroArtwork = (monthIndex: number) => {
    const art = ART[monthIndex] || ART[0];
    const plaqueTex = createBrassPlaqueTexture(art.title, art.artist);
    const oldMap = heroFrame.plaqueMaterial.map;
    heroFrame.plaqueMaterial.map = plaqueTex;
    heroFrame.plaqueMaterial.needsUpdate = true;
    oldMap?.dispose();

    loadArtTexture(art.id, (tex) => {
      heroFrame.artMaterial.map = tex;
      heroFrame.artMaterial.color.setHex(0xffffff);
      heroFrame.artMaterial.needsUpdate = true;
    });
  };
  updateHeroArtwork(opts.initialMonth);

  // Floating Golden Dust Particles (ambient hall)
  const MAX_PARTICLES = isMobile ? 110 : 200;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(MAX_PARTICLES * 3);
  for (let i = 0; i < MAX_PARTICLES; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 14;
    dustPos[i * 3 + 1] = Math.random() * 5.2 + 0.15;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 7 - 0.5;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    map: textures.dustSprite,
    color: 0xebd59a,
    size: isMobile ? 0.11 : 0.13,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  mainGroup.add(dustPoints);

  // Habit-completion Gold Burst Particles
  const BURST_COUNT = 80;
  const burstGeo = new THREE.BufferGeometry();
  const burstPos = new Float32Array(BURST_COUNT * 3);
  const burstVel = new Float32Array(BURST_COUNT * 3);
  for (let i = 0; i < BURST_COUNT; i++) {
    burstPos[i * 3 + 1] = -20;
  }
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
  const burstMat = new THREE.PointsMaterial({
    map: textures.dustSprite,
    color: 0xffe4a0,
    size: 0.24,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  scene.add(burstPoints);

  // =========================================================================
  // SCENE 2: DEDICATED 2.5D LOUVRE COURTYARD (pixel-locked to window DOM rect!)
  // =========================================================================
  const louvreScene = new THREE.Scene();
  louvreScene.environment = envTex;

  const louvreMoodInit = LOUVRE_MOODS[opts.initialMood];
  const louvreHemi = new THREE.HemisphereLight(
    louvreMoodInit.hemiSky.getHex(),
    louvreMoodInit.hemiGround.getHex(),
    louvreMoodInit.hemiIntensity
  );
  louvreScene.add(louvreHemi);

  const louvreKey = new THREE.DirectionalLight(
    louvreMoodInit.keyColor.getHex(),
    louvreMoodInit.keyIntensity
  );
  louvreKey.position.set(4.5, 6.2, 4.8);
  louvreScene.add(louvreKey);

  const louvreFill = new THREE.DirectionalLight(0xd9e8ec, 0.65);
  louvreFill.position.set(-4.5, 3.0, 4.2);
  louvreScene.add(louvreFill);

  const louvre = buildLouvreCourtyard(textures, isSoftwareGl);
  louvreScene.add(louvre.group);

  const louvreCamera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 40);
  louvreCamera.position.set(0, 1.5, 4.6);
  louvreCamera.lookAt(0, 1.15, -2.5);

  // Runtime mutable state
  let currentMood: LightingMood = opts.initialMood;
  let currentTab: TabId = opts.initialTab;
  let louvreWindowEl: HTMLElement | null = null;
  let cachedRect: { left: number; top: number; bottom: number; right: number; width: number; height: number } | null = null;
  let hallScrollTarget = 0;
  let hallScrollCurrent = 0;
  let introLightLevel = 1;
  let introDolly = 1;
  let burstLife = 0;

  const refreshCachedRect = () => {
    if (!louvreWindowEl || currentTab !== 'today') {
      cachedRect = null;
      return;
    }
    const r = louvreWindowEl.getBoundingClientRect();
    cachedRect = {
      left: r.left,
      top: r.top,
      bottom: r.bottom,
      right: r.right,
      width: r.width,
      height: r.height,
    };
  };

  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let pointerCurrentX = 0;
  let pointerCurrentY = 0;

  const onPointerMove = (e: PointerEvent) => {
    const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    pointerTargetX = THREE.MathUtils.clamp(nx, -1, 1);
    pointerTargetY = THREE.MathUtils.clamp(ny, -1, 1);
  };
  let rectRafPending = false;
  const onScrollRefresh = () => {
    if (!rectRafPending) {
      rectRafPending = true;
      requestAnimationFrame(() => {
        rectRafPending = false;
        refreshCachedRect();
      });
    }
  };
  const louvreResizeObserver =
    typeof ResizeObserver !== 'undefined' ? new ResizeObserver(refreshCachedRect) : null;

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('scroll', onScrollRefresh, { passive: true });

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    opts.onContextLost?.();
  };
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

  const onResize = () => {
    vpWidth = container.clientWidth || window.innerWidth;
    vpHeight = Math.max(1, container.clientHeight || window.innerHeight);
    camera.aspect = vpWidth / vpHeight;
    camera.updateProjectionMatrix();
    const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, vpWidth < 768 ? 1.25 : 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(vpWidth, vpHeight);
    refreshCachedRect();
  };
  window.addEventListener('resize', onResize, { passive: true });

  let paused = document.hidden;
  const onVisibility = () => {
    paused = document.hidden;
  };
  document.addEventListener('visibilitychange', onVisibility);

  const ensureCorridorTexturesNear = (progress: number) => {
    const focusIdx = Math.round(progress * (ART.length - 1));
    for (let i = Math.max(0, focusIdx - 2); i <= Math.min(ART.length - 1, focusIdx + 2); i++) {
      const f = hallFrames[i];
      if (!f.artMaterial.map) {
        loadArtTexture(f.artId, (tex) => {
          f.artMaterial.map = tex;
          f.artMaterial.color.setHex(0xffffff);
          f.artMaterial.needsUpdate = true;
        });
      }
    }
  };

  let disposed = false;
  let frameId = 0;
  let lastTime = performance.now();
  const startClock = lastTime;

  const afterDraw = (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    } else {
      frameId = window.setTimeout(cb, 100);
    }
  };

  const renderFrame = () => {
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, vpWidth, vpHeight);
    renderer.clear();
    renderer.render(scene, camera);

    // Pass 2: Render crisp, luminous 2.5D Louvre Courtyard using cached DOM rect (zero layout reflow!)
    if (currentTab === 'today' && cachedRect) {
      const rect = cachedRect;
      const visible =
        rect.width > 20 &&
        rect.height > 20 &&
        rect.bottom > 0 &&
        rect.top < vpHeight &&
        rect.right > 0 &&
        rect.left < vpWidth;

      if (visible) {
        const left = Math.max(0, Math.floor(rect.left));
        const bottom = Math.floor(vpHeight - rect.bottom);
        const w = Math.max(1, Math.floor(rect.width));
        const h = Math.max(1, Math.floor(rect.height));
        const scBottom = Math.max(0, bottom);
        const scTop = Math.min(vpHeight, Math.floor(vpHeight - rect.top));
        const scH = Math.max(0, scTop - scBottom);

        if (scH > 0) {
          const aspect = w / h;
          louvreCamera.aspect = aspect;
          louvreCamera.fov = aspect > 2.3 ? 32 : aspect > 1.7 ? 38 : 44;
          louvreCamera.updateProjectionMatrix();

          const camZ = aspect < 1.35 ? 5.25 : aspect < 1.85 ? 4.75 : 4.25;
          louvreCamera.position.set(
            pointerCurrentX * 0.42,
            1.48 - pointerCurrentY * 0.14,
            camZ
          );
          louvreCamera.lookAt(
            pointerCurrentX * 0.12,
            1.14 - pointerCurrentY * 0.06,
            -2.4
          );

          renderer.setScissorTest(true);
          renderer.setViewport(left, bottom, w, h);
          renderer.setScissor(left, scBottom, w, scH);
          renderer.clearDepth();
          renderer.render(louvreScene, louvreCamera);
          renderer.setScissorTest(false);
        }
      }
    }
  };

  const tick = () => {
    if (disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const elapsed = (now - startClock) / 1000;

    if (!paused) {
      const lerpAmt = 1 - Math.exp(-3.8 * dt);
      const rig = MOOD_RIG[currentMood];
      (scene.background as THREE.Color).lerp(rig.bg, lerpAmt);
      if (scene.fog) (scene.fog as THREE.FogExp2).color.lerp(rig.bg, lerpAmt);
      hemi.color.lerp(rig.hemiSky, lerpAmt);
      hemi.groundColor.lerp(rig.hemiGround, lerpAmt);
      hemi.intensity = THREE.MathUtils.lerp(
        hemi.intensity,
        rig.hemiIntensity * (0.2 + 0.8 * introLightLevel),
        lerpAmt
      );
      keyLight.color.lerp(rig.keyColor, lerpAmt);
      keyLight.intensity = THREE.MathUtils.lerp(
        keyLight.intensity,
        rig.keyIntensity * introLightLevel,
        lerpAmt
      );
      coneMatMain.uniforms.uColor.value.lerp(rig.spotColor, lerpAmt);
      coneMatSide.uniforms.uColor.value.lerp(rig.spotColor, lerpAmt);
      coneMatMain.uniforms.uOpacity.value = 0.13 * introLightLevel;
      coneMatSide.uniforms.uOpacity.value = 0.09 * introLightLevel;

      const lMood = LOUVRE_MOODS[currentMood];
      louvreHemi.color.lerp(lMood.hemiSky, lerpAmt);
      louvreHemi.groundColor.lerp(lMood.hemiGround, lerpAmt);
      louvreHemi.intensity = THREE.MathUtils.lerp(
        louvreHemi.intensity,
        lMood.hemiIntensity * (0.28 + 0.72 * introLightLevel),
        lerpAmt
      );
      louvreKey.color.lerp(lMood.keyColor, lerpAmt);
      louvreKey.intensity = THREE.MathUtils.lerp(
        louvreKey.intensity,
        lMood.keyIntensity * (0.28 + 0.72 * introLightLevel),
        lerpAmt
      );
      louvre.updateMood(lMood, lerpAmt);
      if (!opts.reducedMotion) {
        louvre.updateTime(elapsed);
      }

      const pLerp = opts.reducedMotion ? 1 : 1 - Math.exp(-6.5 * dt);
      pointerCurrentX = THREE.MathUtils.lerp(pointerCurrentX, pointerTargetX, pLerp);
      pointerCurrentY = THREE.MathUtils.lerp(pointerCurrentY, pointerTargetY, pLerp);

      const isYearHall = currentTab === 'year';
      mainGroup.visible = !isYearHall;
      corridorGroup.visible = isYearHall;

      if (isYearHall) {
        hallScrollCurrent = THREE.MathUtils.lerp(hallScrollCurrent, hallScrollTarget, 1 - Math.exp(-7 * dt));
        ensureCorridorTexturesNear(hallScrollCurrent);
        const camX = hallScrollCurrent * (ART.length - 1) * hallSpacing;
        camera.position.set(camX + pointerCurrentX * 0.42, 2.05 - pointerCurrentY * 0.16, 4.2);
        camera.lookAt(camX + pointerCurrentX * 0.15, 1.95 - pointerCurrentY * 0.08, -1.45);
      } else {
        const baseZ = currentTab === 'today' ? 6.0 : 6.5;
        const zTarget = THREE.MathUtils.lerp(8.2, baseZ, introDolly);
        camera.position.set(pointerCurrentX * 0.55, 1.82 - pointerCurrentY * 0.22, zTarget);
        camera.lookAt(pointerCurrentX * 0.16, 1.4 - pointerCurrentY * 0.08, -2.5);
      }

      // Zero-CPU-upload GPU transform drift for ambient golden dust motes
      if (!opts.reducedMotion) {
        dustPoints.rotation.y = elapsed * 0.028;
        dustPoints.position.y = Math.sin(elapsed * 0.42) * 0.14;
      }

      if (burstLife > 0) {
        burstLife = Math.max(0, burstLife - dt * 0.72);
        const attr = burstGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        for (let i = 0; i < BURST_COUNT; i++) {
          arr[i * 3] += burstVel[i * 3] * dt;
          arr[i * 3 + 1] += burstVel[i * 3 + 1] * dt;
          arr[i * 3 + 2] += burstVel[i * 3 + 2] * dt;
          burstVel[i * 3 + 1] -= dt * 1.4;
        }
        attr.needsUpdate = true;
        burstMat.opacity = Math.min(1, burstLife * 1.45);
      } else if (burstMat.opacity > 0) {
        burstMat.opacity = 0;
      }

      renderFrame();
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  };

  if (isSoftwareGl) {
    renderFrame();
    afterDraw(tick);
  } else {
    renderer.compile(scene, camera);
    frameId = requestAnimationFrame(tick);
  }

  return {
    setMood: (mood) => {
      currentMood = mood;
    },
    setTab: (tab) => {
      currentTab = tab;
      refreshCachedRect();
      if (tab === 'year') {
        ensureCorridorTexturesNear(hallScrollTarget);
      }
    },
    setMonthIndex: (index) => {
      updateHeroArtwork(index);
    },
    setHallScroll: (progress) => {
      hallScrollTarget = THREE.MathUtils.clamp(progress, 0, 1);
    },
    setIntroLightLevel: (level) => {
      introLightLevel = THREE.MathUtils.clamp(level, 0, 1);
    },
    setIntroDolly: (progress) => {
      introDolly = THREE.MathUtils.clamp(progress, 0, 1);
    },
    setLouvreWindowEl: (el) => {
      if (louvreWindowEl && louvreResizeObserver) {
        louvreResizeObserver.unobserve(louvreWindowEl);
      }
      louvreWindowEl = el;
      if (el && louvreResizeObserver) {
        louvreResizeObserver.observe(el);
      }
      refreshCachedRect();
    },
    triggerGoldBurst: () => {
      const attr = burstGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < BURST_COUNT; i++) {
        arr[i * 3] = (Math.random() - 0.5) * 1.8;
        arr[i * 3 + 1] = 1.15 + (Math.random() - 0.5) * 0.4;
        arr[i * 3 + 2] = 1.6 + (Math.random() - 0.5) * 0.6;
        burstVel[i * 3] = (Math.random() - 0.5) * 2.6;
        burstVel[i * 3 + 1] = 1.4 + Math.random() * 2.2;
        burstVel[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
      }
      attr.needsUpdate = true;
      burstLife = 1.0;
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScrollRefresh);
      window.removeEventListener('resize', onResize);
      louvreResizeObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      louvre.dispose();
      heroFrame.dispose();
      hallFrames.forEach((f) => f.dispose());
      textures.dispose();
      artTextures.forEach((t) => t.dispose());
      envTex.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      burstGeo.dispose();
      burstMat.dispose();
      coneMatMain.dispose();
      coneMatSide.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
