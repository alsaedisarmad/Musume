import * as THREE from 'three';
import { createPixelPaintingMaterial } from './pixelShaders';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  pixelated = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (pixelated) {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.anisotropy = Math.max(1, Math.min(4, anisotropy));
  } else {
    tex.anisotropy = Math.max(1, Math.min(8, anisotropy));
  }
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTextureSet {
  marbleMap: THREE.CanvasTexture;
  marbleRough: THREE.CanvasTexture;
  wallMap: THREE.CanvasTexture;
  wallBump: THREE.CanvasTexture;
  columnMap: THREE.CanvasTexture;
  goldMap: THREE.CanvasTexture;
  goldRough: THREE.CanvasTexture;
  linenMap: THREE.CanvasTexture;
  dustSprite: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  courtyardTileMap: THREE.CanvasTexture;
  courtyardRough: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  let seed = 4207;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // 1. HD-2D Pixel Emerald Marble Floor + Wet Specular Puddles + Brass Inlay
  const [mCan, mCtx] = makeCanvas(128, 128);
  const [mrCan, mrCtx] = makeCanvas(128, 128);
  mCtx.fillStyle = '#091512';
  mCtx.fillRect(0, 0, 128, 128);
  mrCtx.fillStyle = '#363636'; // wet reflective marble
  mrCtx.fillRect(0, 0, 128, 128);

  const tiles = 4;
  const ts = 128 / tiles;
  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      const dark = (r + c) % 2 === 0;
      mCtx.fillStyle = dark ? '#0A1915' : '#0E211C';
      mCtx.fillRect(c * ts, r * ts, ts, ts);
      // Pixel marble flecks
      for (let i = 0; i < 22; i++) {
        const px = c * ts + Math.floor(rand() * ts);
        const py = r * ts + Math.floor(rand() * ts);
        mCtx.fillStyle =
          i % 7 === 0
            ? 'rgba(198,164,92,0.28)'
            : i % 2 === 0
            ? 'rgba(20,46,38,0.65)'
            : 'rgba(6,16,13,0.6)';
        mCtx.fillRect(px, py, 2, 1);
      }
      // Subtle pixel wet mirror sheen inside alternating tiles
      mrCtx.fillStyle = dark ? '#242424' : '#404040';
      mrCtx.fillRect(c * ts + 2, r * ts + 2, ts - 4, ts - 4);
      // Brass hairline border
      mCtx.strokeStyle = 'rgba(214,180,104,0.44)';
      mCtx.lineWidth = 1;
      mCtx.strokeRect(c * ts + 0.5, r * ts + 0.5, ts - 1, ts - 1);
      mrCtx.strokeStyle = '#7C7C7C';
      mrCtx.strokeRect(c * ts + 0.5, r * ts + 0.5, ts - 1, ts - 1);
    }
  }
  const marbleMap = finalizeTexture(mCan, true, maxAnisotropy, 5, 4, true);
  const marbleRough = finalizeTexture(mrCan, false, maxAnisotropy, 5, 4, true);

  // 2. Pixel-Art Emerald Boiserie Back Wall
  const [wCan, wCtx] = makeCanvas(128, 128);
  const [wbCan, wbCtx] = makeCanvas(128, 128);
  wCtx.fillStyle = '#0D1E1A';
  wCtx.fillRect(0, 0, 128, 128);
  wbCtx.fillStyle = '#808080';
  wbCtx.fillRect(0, 0, 128, 128);

  // Stepped pixel plaster grain
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const a = rand() > 0.5 ? 0.04 : 0.03;
      wCtx.fillStyle = rand() > 0.5 ? `rgba(243,233,210,${a})` : `rgba(0,0,0,${a * 1.4})`;
      wCtx.fillRect(x, y, 2, 2);
    }
  }
  const drawPixelPanel = (x: number, y: number, w: number, h: number) => {
    wCtx.strokeStyle = 'rgba(210,174,98,0.34)';
    wCtx.lineWidth = 1;
    wCtx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    wCtx.strokeStyle = 'rgba(4,10,8,0.75)';
    wCtx.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
    wbCtx.strokeStyle = '#C8C8C8';
    wbCtx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  };
  drawPixelPanel(8, 10, 48, 76);
  drawPixelPanel(72, 10, 48, 76);
  drawPixelPanel(8, 96, 48, 24);
  drawPixelPanel(72, 96, 48, 24);
  wCtx.fillStyle = '#182F29';
  wCtx.fillRect(0, 90, 128, 3);
  wCtx.fillStyle = 'rgba(235,213,154,0.45)';
  wCtx.fillRect(0, 90, 128, 1);

  const wallMap = finalizeTexture(wCan, true, maxAnisotropy, 3, 1, true);
  const wallBump = finalizeTexture(wbCan, false, maxAnisotropy, 3, 1, true);

  // 3. Pixel-Art Fluted Column Texture
  const [cCan, cCtx] = makeCanvas(64, 128);
  for (let i = 0; i < 8; i++) {
    const x = i * 8;
    cCtx.fillStyle = '#172823';
    cCtx.fillRect(x, 0, 2, 128);
    cCtx.fillStyle = '#2B423B';
    cCtx.fillRect(x + 2, 0, 4, 128);
    cCtx.fillStyle = '#101D1A';
    cCtx.fillRect(x + 6, 0, 2, 128);
  }
  for (let i = 0; i < 20; i++) {
    cCtx.fillStyle = 'rgba(235,213,154,0.16)';
    cCtx.fillRect(Math.floor(rand() * 64), Math.floor(rand() * 128), 2, 4);
  }
  const columnMap = finalizeTexture(cCan, true, maxAnisotropy, 1, 1, true);

  // 4. Pixel-Art Carved Gold Texture
  const [gCan, gCtx] = makeCanvas(64, 64);
  const [grCan, grCtx] = makeCanvas(64, 64);
  const gPalette = ['#EBD59A', '#D5B56E', '#C6A45C', '#9E7B34', '#7C5D22'];
  for (let y = 0; y < 64; y += 2) {
    for (let x = 0; x < 64; x += 2) {
      const band = Math.floor(((x + y) / 128) * 5) % gPalette.length;
      const shift = rand() > 0.72 ? 1 : 0;
      gCtx.fillStyle = gPalette[Math.min(gPalette.length - 1, band + shift)];
      gCtx.fillRect(x, y, 2, 2);
      const rVal = 48 + Math.floor(rand() * 52);
      grCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      grCtx.fillRect(x, y, 2, 2);
    }
  }
  const goldMap = finalizeTexture(gCan, true, maxAnisotropy, 1, 1, true);
  const goldRough = finalizeTexture(grCan, false, maxAnisotropy, 1, 1, true);

  // 5. Pixel Linen Mat
  const [lCan, lCtx] = makeCanvas(64, 64);
  lCtx.fillStyle = '#EAE0C9';
  lCtx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 64; i += 2) {
    lCtx.fillStyle = i % 4 === 0 ? 'rgba(130,114,84,0.12)' : 'rgba(255,252,240,0.14)';
    lCtx.fillRect(0, i, 64, 1);
    lCtx.fillRect(i, 0, 1, 64);
  }
  const linenMap = finalizeTexture(lCan, true, maxAnisotropy, 2, 2, true);

  // 6. Pixel Diamond Gold Dust Sprite
  const [dCan, dCtx] = makeCanvas(16, 16);
  dCtx.fillStyle = 'rgba(255,244,200,1)';
  dCtx.fillRect(7, 7, 2, 2);
  dCtx.fillStyle = 'rgba(235,213,154,0.75)';
  dCtx.fillRect(6, 7, 4, 2);
  dCtx.fillRect(7, 6, 2, 4);
  dCtx.fillStyle = 'rgba(198,164,92,0.35)';
  dCtx.fillRect(5, 7, 6, 2);
  dCtx.fillRect(7, 5, 2, 6);
  const dustSprite = new THREE.CanvasTexture(dCan);
  dustSprite.colorSpace = THREE.SRGBColorSpace;
  dustSprite.magFilter = THREE.NearestFilter;

  // 7. Radial Contact Shadow
  const [sCan, sCtx] = makeCanvas(64, 64);
  const sg = sCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  sg.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  sg.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = sg;
  sCtx.fillRect(0, 0, 64, 64);
  const contactShadow = new THREE.CanvasTexture(sCan);

  // 8. Courtyard Parisian Pixel Cobblestones + Wet Reflective Puddles
  const [tCan, tCtx] = makeCanvas(128, 128);
  const [trCan, trCtx] = makeCanvas(128, 128);
  tCtx.fillStyle = '#33302A';
  tCtx.fillRect(0, 0, 128, 128);
  trCtx.fillStyle = '#9A9A9A';
  trCtx.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 16; r++) {
    const off = (r % 2) * 4;
    for (let c = -1; c < 17; c++) {
      const shade = 48 + Math.floor(rand() * 24);
      tCtx.fillStyle = `rgb(${shade + 8}, ${shade + 4}, ${shade - 1})`;
      tCtx.fillRect(c * 8 + off + 1, r * 8 + 1, 7, 7);
      // Random glossy rain-kissed cobbles for wet courtyard reflection feel
      const wet = rand() > 0.62;
      trCtx.fillStyle = wet ? '#2A2A2A' : '#8A8A8A';
      trCtx.fillRect(c * 8 + off + 1, r * 8 + 1, 7, 7);
    }
  }
  const courtyardTileMap = finalizeTexture(tCan, true, maxAnisotropy, 6, 4, true);
  const courtyardRough = finalizeTexture(trCan, false, maxAnisotropy, 6, 4, true);

  return {
    marbleMap,
    marbleRough,
    wallMap,
    wallBump,
    columnMap,
    goldMap,
    goldRough,
    linenMap,
    dustSprite,
    contactShadow,
    courtyardTileMap,
    courtyardRough,
    dispose: () => {
      marbleMap.dispose();
      marbleRough.dispose();
      wallMap.dispose();
      wallBump.dispose();
      columnMap.dispose();
      goldMap.dispose();
      goldRough.dispose();
      linenMap.dispose();
      dustSprite.dispose();
      contactShadow.dispose();
      courtyardTileMap.dispose();
      courtyardRough.dispose();
    },
  };
}

/**
 * Generates an engraved brass plaque CanvasTexture (keeps Arabic text crisp & smooth!).
 */
export function createBrassPlaqueTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 120);
  ctx.imageSmoothingEnabled = true;
  const g = ctx.createLinearGradient(0, 0, 0, 120);
  g.addColorStop(0, '#E8CB83');
  g.addColorStop(0.5, '#BA9548');
  g.addColorStop(1, '#846428');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 120);

  ctx.strokeStyle = 'rgba(42, 28, 6, 0.58)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 104);

  ctx.fillStyle = '#1B1205';
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px "Amiri", Georgia, serif';
  ctx.fillText(title, 256, 48, 456);
  ctx.font = '20px "IBM Plex Sans Arabic", Tahoma, sans-serif';
  ctx.fillStyle = '#2B1E08';
  ctx.fillText(subtitle, 256, 86, 456);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp pixel-styled Louvre Café sign texture.
 */
export function createCafeSignTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 48);
  ctx.fillStyle = '#112620';
  ctx.fillRect(0, 0, 256, 48);
  ctx.strokeStyle = '#EBD59A';
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, 250, 42);
  ctx.fillStyle = '#F3E9D2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('CAFÉ DU LOUVRE', 128, 25);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

/**
 * Builds an additive volumetric light cone ShaderMaterial (with subtle pixel beam dithering).
 */
export function createSpotlightConeMaterial(colorHex: number, opacity = 0.14): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float vertical = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float edge = pow(abs(dot(vNormal, vViewDir)), 1.65);
        float shimmer = 0.9 + 0.1 * sin(vUv.x * 24.0 + uTime * 0.45);
        float alpha = vertical * edge * uOpacity * shimmer;
        gl_FragColor = vec4(uColor * 1.15, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Builds a carved HD-2D voxel gold frame with stepped corner bosses, pixel linen mat,
 * runtime pixel-art shader painting (192-256px nearest-neighbor + light dithering), and brass plaque.
 */
export function createFramedArtwork(opts: {
  width: number;
  height: number;
  textures: ProceduralTextureSet;
  artTexture?: THREE.Texture;
  title: string;
  subtitle: string;
  isSoftwareGl: boolean;
}): {
  group: THREE.Group;
  artMesh: THREE.Mesh;
  artMaterial: THREE.ShaderMaterial;
  plaqueMaterial: THREE.MeshStandardMaterial;
  setTexture: (tex: THREE.Texture) => void;
  dispose: () => void;
} {
  const { width, height, textures, artTexture, title, subtitle, isSoftwareGl } = opts;
  const group = new THREE.Group();

  const matBorder = Math.min(width, height) * 0.085;
  const matW = width + matBorder * 2;
  const matH = height + matBorder * 2;
  const frameThickness = Math.max(0.11, Math.min(width, height) * 0.08);
  const frameDepth = 0.15;

  const goldMat = new THREE.MeshStandardMaterial({
    map: textures.goldMap,
    roughnessMap: textures.goldRough,
    color: 0xf0d28b,
    metalness: 0.92,
    roughness: 0.26,
    emissive: 0x3b2a08,
    emissiveIntensity: 0.24,
  });

  const darkGoldMat = new THREE.MeshStandardMaterial({
    color: 0x8b6a2c,
    metalness: 0.88,
    roughness: 0.36,
  });

  const matBoardMat = new THREE.MeshStandardMaterial({
    map: textures.linenMap,
    color: 0xede4cf,
    roughness: 0.9,
    metalness: 0.0,
  });

  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(matW + frameThickness * 2.7, matH + frameThickness * 2.7),
    shadowMat
  );
  shadowMesh.position.set(0.08, -0.1, -0.04);
  group.add(shadowMesh);

  // Outer stepped voxel gold frame bars
  const totalW = matW + frameThickness * 2;
  const totalH = matH + frameThickness * 2;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(totalW, frameThickness, frameDepth), goldMat);
  topBar.position.set(0, (matH + frameThickness) / 2, frameDepth / 2);
  const bottomBar = topBar.clone();
  bottomBar.position.y = -(matH + frameThickness) / 2;

  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(frameThickness, matH, frameDepth), goldMat);
  leftBar.position.set(-(matW + frameThickness) / 2, 0, frameDepth / 2);
  const rightBar = leftBar.clone();
  rightBar.position.x = (matW + frameThickness) / 2;

  // Voxel corner bosses
  const bossGeo = new THREE.BoxGeometry(frameThickness * 1.28, frameThickness * 1.28, frameDepth + 0.05);
  for (const [bx, by] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const boss = new THREE.Mesh(bossGeo, darkGoldMat);
    boss.position.set(bx * ((matW + frameThickness) / 2), by * ((matH + frameThickness) / 2), frameDepth / 2 + 0.01);
    group.add(boss);
  }

  // Inner stepped gold bevel lip
  const lipT = frameThickness * 0.28;
  const lipTop = new THREE.Mesh(new THREE.BoxGeometry(matW + lipT, lipT, 0.07), darkGoldMat);
  lipTop.position.set(0, (matH + lipT) / 2 - lipT * 0.5, 0.08);
  const lipBot = lipTop.clone();
  lipBot.position.y = -((matH + lipT) / 2 - lipT * 0.5);
  const lipLeft = new THREE.Mesh(new THREE.BoxGeometry(lipT, matH, 0.07), darkGoldMat);
  lipLeft.position.set(-((matW + lipT) / 2 - lipT * 0.5), 0, 0.08);
  const lipRight = lipLeft.clone();
  lipRight.position.x = (matW + lipT) / 2 - lipT * 0.5;

  group.add(topBar, bottomBar, leftBar, rightBar, lipTop, lipBot, lipLeft, lipRight);

  // Linen mat backing
  const matMesh = new THREE.Mesh(new THREE.PlaneGeometry(matW, matH), matBoardMat);
  matMesh.position.z = 0.04;
  group.add(matMesh);

  // Runtime HD-2D Pixel Shader artwork plane (192-256px nearest-neighbor + light dithering)
  const artMaterial = createPixelPaintingMaterial({
    map: artTexture || null,
    gridCols: isSoftwareGl ? 192 : 224,
    gridRows: isSoftwareGl ? 192 : 224,
    ditherStrength: 0.022,
    pixelMix: 1.0,
  });
  const artMesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), artMaterial);
  artMesh.position.z = 0.062;
  group.add(artMesh);

  // Subtle brass plaque below frame
  const plaqueTex = createBrassPlaqueTexture(title, subtitle);
  const plaqueMaterial = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    metalness: 0.82,
    roughness: 0.3,
  });
  const plaqueW = Math.min(totalW * 0.78, 1.58);
  const plaqueH = plaqueW * 0.23;
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(plaqueW, plaqueH, 0.04), plaqueMaterial);
  plaque.position.set(0, -totalH / 2 - plaqueH * 0.85, 0.04);
  group.add(plaque);

  const setTexture = (tex: THREE.Texture) => {
    const img = tex.image as { width?: number; height?: number } | undefined;
    const iw = img?.width || 1;
    const ih = img?.height || 1;
    const targetGrid = isSoftwareGl ? 192 : 224;
    if (iw >= ih) {
      artMaterial.uniforms.uGrid.value.set(targetGrid, Math.round((targetGrid * ih) / iw));
    } else {
      artMaterial.uniforms.uGrid.value.set(Math.round((targetGrid * iw) / ih), targetGrid);
    }
    artMaterial.uniforms.uMap.value = tex;
    artMaterial.uniforms.uHasMap.value = 1;
    artMaterial.needsUpdate = true;
  };

  const dispose = () => {
    plaqueTex.dispose();
    plaqueMaterial.dispose();
    goldMat.dispose();
    darkGoldMat.dispose();
    matBoardMat.dispose();
    shadowMat.dispose();
    artMaterial.dispose();
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) {
        (obj as THREE.Mesh).geometry.dispose();
      }
    });
  };

  return { group, artMesh, artMaterial, plaqueMaterial, setTexture, dispose };
}
