import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, Math.min(8, anisotropy));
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
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Dark Emerald-Obsidian Veined Marble Floor + Brass Inlay Grid
  const [mCan, mCtx] = makeCanvas(512, 512);
  const [mrCan, mrCtx] = makeCanvas(512, 512);
  mCtx.fillStyle = '#091512';
  mCtx.fillRect(0, 0, 512, 512);
  mrCtx.fillStyle = '#383838'; // glossy polished marble
  mrCtx.fillRect(0, 0, 512, 512);

  // Subtle tile base variation
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const x = col * 256;
      const y = row * 256;
      const g = mCtx.createLinearGradient(x, y, x + 256, y + 256);
      if ((row + col) % 2 === 0) {
        g.addColorStop(0, '#0C1C18');
        g.addColorStop(0.5, '#071210');
        g.addColorStop(1, '#0E201C');
      } else {
        g.addColorStop(0, '#081412');
        g.addColorStop(0.5, '#0D1E1A');
        g.addColorStop(1, '#091614');
      }
      mCtx.fillStyle = g;
      mCtx.fillRect(x, y, 256, 256);
    }
  }

  // Deterministic marble veins
  let seed = 4207;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 42; i++) {
    let x = rand() * 512;
    let y = rand() * 512;
    const isGoldVein = i % 5 === 0;
    mCtx.strokeStyle = isGoldVein
      ? `rgba(198, 164, 92, ${0.08 + rand() * 0.12})`
      : `rgba(169, 185, 174, ${0.04 + rand() * 0.08})`;
    mCtx.lineWidth = isGoldVein ? 0.9 + rand() * 1.1 : 0.7 + rand() * 1.8;
    mrCtx.strokeStyle = 'rgba(130, 130, 130, 0.35)';
    mrCtx.lineWidth = mCtx.lineWidth + 1;

    mCtx.beginPath();
    mrCtx.beginPath();
    mCtx.moveTo(x, y);
    mrCtx.moveTo(x, y);
    for (let s = 0; s < 14; s++) {
      x += (rand() - 0.35) * 42;
      y += (rand() - 0.5) * 38;
      mCtx.lineTo(x, y);
      mrCtx.lineTo(x, y);
    }
    mCtx.stroke();
    mrCtx.stroke();
  }

  // Brass tile inlay lines
  mCtx.strokeStyle = 'rgba(198, 164, 92, 0.34)';
  mCtx.lineWidth = 2;
  mCtx.strokeRect(1, 1, 254, 254);
  mCtx.strokeRect(257, 1, 254, 254);
  mCtx.strokeRect(1, 257, 254, 254);
  mCtx.strokeRect(257, 257, 254, 254);

  mrCtx.strokeStyle = '#707070';
  mrCtx.lineWidth = 2;
  mrCtx.strokeRect(1, 1, 254, 254);
  mrCtx.strokeRect(257, 1, 254, 254);
  mrCtx.strokeRect(1, 257, 254, 254);
  mrCtx.strokeRect(257, 257, 254, 254);

  const marbleMap = finalizeTexture(mCan, true, maxAnisotropy, 5, 4);
  const marbleRough = finalizeTexture(mrCan, false, maxAnisotropy, 5, 4);

  // 2. Museum Back Wall Boiserie Plaster
  const [wCan, wCtx] = makeCanvas(512, 512);
  const [wbCan, wbCtx] = makeCanvas(512, 512);
  const wg = wCtx.createLinearGradient(0, 0, 0, 512);
  wg.addColorStop(0, '#091613');
  wg.addColorStop(0.55, '#0F221E');
  wg.addColorStop(1, '#081310');
  wCtx.fillStyle = wg;
  wCtx.fillRect(0, 0, 512, 512);
  wbCtx.fillStyle = '#808080';
  wbCtx.fillRect(0, 0, 512, 512);

  // Subtle Venetian plaster texture
  for (let i = 0; i < 600; i++) {
    const px = rand() * 512;
    const py = rand() * 512;
    const rad = 8 + rand() * 28;
    const alpha = 0.015 + rand() * 0.025;
    wCtx.fillStyle = rand() > 0.5 ? `rgba(243,233,210,${alpha})` : `rgba(0,0,0,${alpha * 1.4})`;
    wCtx.beginPath();
    wCtx.arc(px, py, rad, 0, Math.PI * 2);
    wCtx.fill();
  }

  // Boiserie panel moulding lines
  const drawPanel = (x: number, y: number, w: number, h: number) => {
    wCtx.strokeStyle = 'rgba(198, 164, 92, 0.22)';
    wCtx.lineWidth = 2;
    wCtx.strokeRect(x, y, w, h);
    wCtx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    wCtx.lineWidth = 3;
    wCtx.strokeRect(x + 6, y + 6, w - 12, h - 12);

    wbCtx.strokeStyle = '#C8C8C8';
    wbCtx.lineWidth = 4;
    wbCtx.strokeRect(x, y, w, h);
    wbCtx.strokeStyle = '#404040';
    wbCtx.lineWidth = 3;
    wbCtx.strokeRect(x + 6, y + 6, w - 12, h - 12);
  };
  drawPanel(28, 36, 200, 320);
  drawPanel(284, 36, 200, 320);
  drawPanel(28, 392, 200, 92);
  drawPanel(284, 392, 200, 92);
  // Chair rail
  wCtx.fillStyle = '#182E29';
  wCtx.fillRect(0, 370, 512, 10);
  wCtx.fillStyle = 'rgba(198,164,92,0.35)';
  wCtx.fillRect(0, 370, 512, 1.5);
  wbCtx.fillStyle = '#D8D8D8';
  wbCtx.fillRect(0, 370, 512, 10);

  const wallMap = finalizeTexture(wCan, true, maxAnisotropy, 3, 1);
  const wallBump = finalizeTexture(wbCan, false, maxAnisotropy, 3, 1);

  // 3. Fluted Marble Column
  const [cCan, cCtx] = makeCanvas(256, 512);
  const cg = cCtx.createLinearGradient(0, 0, 256, 0);
  for (let i = 0; i < 12; i++) {
    const t0 = i / 12;
    const t1 = (i + 0.5) / 12;
    const t2 = (i + 1) / 12;
    cg.addColorStop(t0, '#1C2E29');
    cg.addColorStop(t1, '#2D413B');
    cg.addColorStop(Math.min(1, t2 - 0.002), '#13221E');
  }
  cCtx.fillStyle = cg;
  cCtx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 18; i++) {
    cCtx.strokeStyle = `rgba(235, 213, 154, ${0.04 + rand() * 0.06})`;
    cCtx.lineWidth = 1;
    cCtx.beginPath();
    let vx = rand() * 256;
    cCtx.moveTo(vx, 0);
    for (let vy = 0; vy <= 512; vy += 64) {
      vx += (rand() - 0.5) * 20;
      cCtx.lineTo(vx, vy);
    }
    cCtx.stroke();
  }
  const columnMap = finalizeTexture(cCan, true, maxAnisotropy, 1, 1);

  // 4. Brushed Antique Gold Frame Texture
  const [gCan, gCtx] = makeCanvas(256, 256);
  const [grCan, grCtx] = makeCanvas(256, 256);
  const gg = gCtx.createLinearGradient(0, 0, 256, 256);
  gg.addColorStop(0, '#EBD59A');
  gg.addColorStop(0.35, '#C6A45C');
  gg.addColorStop(0.68, '#8E6D2F');
  gg.addColorStop(1, '#DFC178');
  gCtx.fillStyle = gg;
  gCtx.fillRect(0, 0, 256, 256);
  grCtx.fillStyle = '#4A4A4A';
  grCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const a = 0.03 + rand() * 0.07;
    gCtx.fillStyle = rand() > 0.5 ? `rgba(255,248,218,${a})` : `rgba(54,36,8,${a})`;
    gCtx.fillRect(0, y, 256, 1);
    const rVal = Math.floor(55 + rand() * 65);
    grCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    grCtx.fillRect(0, y, 256, 1);
  }
  const goldMap = finalizeTexture(gCan, true, maxAnisotropy, 1, 1);
  const goldRough = finalizeTexture(grCan, false, maxAnisotropy, 1, 1);

  // 5. Archival Linen Mat Texture
  const [lCan, lCtx] = makeCanvas(256, 256);
  lCtx.fillStyle = '#E8DEC7';
  lCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 3) {
    lCtx.fillStyle = i % 6 === 0 ? 'rgba(130, 114, 84, 0.08)' : 'rgba(255, 252, 240, 0.09)';
    lCtx.fillRect(0, i, 256, 1);
    lCtx.fillRect(i, 0, 1, 256);
  }
  const linenMap = finalizeTexture(lCan, true, maxAnisotropy, 2, 2);

  // 6. Gold Dust Particle Sprite
  const [dCan, dCtx] = makeCanvas(64, 64);
  const dg = dCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
  dg.addColorStop(0, 'rgba(255, 243, 200, 1)');
  dg.addColorStop(0.28, 'rgba(235, 205, 130, 0.72)');
  dg.addColorStop(0.65, 'rgba(198, 164, 92, 0.18)');
  dg.addColorStop(1, 'rgba(198, 164, 92, 0)');
  dCtx.fillStyle = dg;
  dCtx.fillRect(0, 0, 64, 64);
  const dustSprite = new THREE.CanvasTexture(dCan);
  dustSprite.colorSpace = THREE.SRGBColorSpace;

  // 7. Radial Contact Shadow
  const [sCan, sCtx] = makeCanvas(128, 128);
  const sg = sCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  sg.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  sg.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = sg;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(sCan);

  // 8. Courtyard Parisian Stone Tiles
  const [tCan, tCtx] = makeCanvas(512, 512);
  tCtx.fillStyle = '#36322D';
  tCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const shade = 44 + Math.floor(rand() * 20);
      tCtx.fillStyle = `rgb(${shade + 8}, ${shade + 4}, ${shade - 2})`;
      tCtx.fillRect(c * 64 + 1, r * 64 + 1, 62, 62);
    }
  }
  const courtyardTileMap = finalizeTexture(tCan, true, maxAnisotropy, 6, 4);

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
    },
  };
}

/**
 * Generates an engraved brass plaque CanvasTexture for a painting inside the 3D museum.
 */
export function createBrassPlaqueTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 120);
  const g = ctx.createLinearGradient(0, 0, 0, 120);
  g.addColorStop(0, '#DFC078');
  g.addColorStop(0.5, '#BA9548');
  g.addColorStop(1, '#8A6A2B');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 120);

  ctx.strokeStyle = 'rgba(42, 28, 6, 0.55)';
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
 * Generates the Louvre Café sign texture.
 */
export function createCafeSignTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 96);
  ctx.fillStyle = '#122620';
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#C6A45C';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 80);
  ctx.fillStyle = '#EBD59A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('CAFÉ DU LOUVRE', 256, 50);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds an additive volumetric light cone ShaderMaterial.
 */
export function createSpotlightConeMaterial(colorHex: number, opacity = 0.14): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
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
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float vertical = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float edge = pow(abs(dot(vNormal, vViewDir)), 1.6);
        float alpha = vertical * edge * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Builds a carved PBR gold frame assembly around an artwork texture with linen mat, glass pane & brass plaque.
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
  artMaterial: THREE.MeshStandardMaterial;
  plaqueMaterial: THREE.MeshStandardMaterial;
  dispose: () => void;
} {
  const { width, height, textures, artTexture, title, subtitle, isSoftwareGl } = opts;
  const group = new THREE.Group();

  const matBorder = Math.min(width, height) * 0.085;
  const innerW = width;
  const innerH = height;
  const matW = innerW + matBorder * 2;
  const matH = innerH + matBorder * 2;
  const frameThickness = Math.max(0.11, Math.min(width, height) * 0.08);
  const frameDepth = 0.14;

  const goldMat = new THREE.MeshStandardMaterial({
    map: textures.goldMap,
    roughnessMap: textures.goldRough,
    color: 0xe8cc8a,
    metalness: 0.92,
    roughness: 0.28,
  });

  const darkGoldMat = new THREE.MeshStandardMaterial({
    color: 0x8b6a2c,
    metalness: 0.88,
    roughness: 0.38,
  });

  const matBoardMat = new THREE.MeshStandardMaterial({
    map: textures.linenMap,
    color: 0xede4cf,
    roughness: 0.9,
    metalness: 0.0,
  });

  // Back shadow card
  const shadowGeo = new THREE.PlaneGeometry(matW + frameThickness * 2.7, matH + frameThickness * 2.7);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.position.set(0.08, -0.1, -0.04);
  group.add(shadowMesh);

  // Outer carved frame rails (4 beveled bars)
  const totalW = matW + frameThickness * 2;
  const totalH = matH + frameThickness * 2;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(totalW, frameThickness, frameDepth), goldMat);
  topBar.position.set(0, (matH + frameThickness) / 2, frameDepth / 2);
  topBar.castShadow = !isSoftwareGl;
  const bottomBar = topBar.clone();
  bottomBar.position.y = -(matH + frameThickness) / 2;

  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(frameThickness, matH, frameDepth), goldMat);
  leftBar.position.set(-(matW + frameThickness) / 2, 0, frameDepth / 2);
  leftBar.castShadow = !isSoftwareGl;
  const rightBar = leftBar.clone();
  rightBar.position.x = (matW + frameThickness) / 2;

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
  matMesh.receiveShadow = !isSoftwareGl;
  group.add(matMesh);

  // Artwork plane (kept flat and crisp, zero ghosting or recoloring)
  const artMaterial = new THREE.MeshStandardMaterial({
    map: artTexture || null,
    color: artTexture ? 0xffffff : 0x162420,
    roughness: 0.72,
    metalness: 0.0,
  });
  const artMesh = new THREE.Mesh(new THREE.PlaneGeometry(innerW, innerH), artMaterial);
  artMesh.position.z = 0.062;
  group.add(artMesh);

  // Subtle museum anti-reflective glass pane
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.08,
    metalness: 0.0,
    transparent: true,
    opacity: isSoftwareGl ? 0.06 : 0.09,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
    depthWrite: false,
  });
  const glassMesh = new THREE.Mesh(new THREE.PlaneGeometry(matW - 0.02, matH - 0.02), glassMat);
  glassMesh.position.z = 0.11;
  glassMesh.renderOrder = 2;
  group.add(glassMesh);

  // Engraved brass plaque below frame
  const plaqueTex = createBrassPlaqueTexture(title, subtitle);
  const plaqueMaterial = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    metalness: 0.78,
    roughness: 0.32,
  });
  const plaqueW = Math.min(totalW * 0.76, 1.55);
  const plaqueH = plaqueW * 0.23;
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(plaqueW, plaqueH, 0.04), plaqueMaterial);
  plaque.position.set(0, -totalH / 2 - plaqueH * 0.85, 0.04);
  group.add(plaque);

  const dispose = () => {
    plaqueTex.dispose();
    plaqueMaterial.dispose();
    goldMat.dispose();
    darkGoldMat.dispose();
    matBoardMat.dispose();
    shadowMat.dispose();
    artMaterial.dispose();
    glassMat.dispose();
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) {
        (obj as THREE.Mesh).geometry.dispose();
      }
    });
  };

  return { group, artMesh, artMaterial, plaqueMaterial, dispose };
}
