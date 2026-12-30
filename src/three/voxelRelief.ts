import * as THREE from 'three';
import { sampleReliefMask } from './pixelShaders';

export interface VoxelReliefHandle {
  group: THREE.Group;
  setArtwork: (artId: string, img: HTMLImageElement) => void;
  triggerAssembly: () => void;
  setTilt: (tx: number, ty: number) => void;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

/**
 * Builds the featured painting as an HD-2D 3D voxel relief using a SINGLE InstancedMesh
 * + GPU-driven assembly animation and holographic gold scan line!
 * Zero per-frame CPU matrix updates -> rock-solid 60fps.
 */
export function createVoxelRelief(opts: {
  cols: number;
  rows: number;
  width?: number;
  height?: number;
}): VoxelReliefHandle {
  const { cols, rows } = opts;
  const maxWidth = opts.width ?? 2.3;
  const maxHeight = opts.height ?? 2.55;
  const count = cols * rows;

  const group = new THREE.Group();
  const pivot = new THREE.Group();
  group.add(pivot);

  // Carved pixel-stepped gold frame behind the voxel relief
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9b86c,
    metalness: 0.9,
    roughness: 0.28,
    emissive: 0x3b2a0c,
    emissiveIntensity: 0.22,
  });
  const darkGoldMat = new THREE.MeshStandardMaterial({
    color: 0x6f511c,
    metalness: 0.85,
    roughness: 0.4,
  });
  const backingMat = new THREE.MeshStandardMaterial({
    color: 0x0b1613,
    roughness: 0.9,
    metalness: 0.05,
  });

  const frameGroup = new THREE.Group();
  pivot.add(frameGroup);

  const cellW = maxWidth / cols;
  const cellH = maxHeight / rows;
  const boxGeo = new THREE.BoxGeometry(cellW * 0.97, cellH * 0.97, 1.0);

  // Per-instance GPU attributes for assembly scatter, delay, and relief depth
  const offsets = new Float32Array(count * 3);
  const delays = new Float32Array(count);
  const scatters = new Float32Array(count * 3);
  const depths = new Float32Array(count);
  const baseColors = new Float32Array(count * 3);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const u = (c + 0.5) / cols;
      const v = (r + 0.5) / rows;
      offsets[i * 3] = (u - 0.5) * maxWidth;
      offsets[i * 3 + 1] = (0.5 - v) * maxHeight;
      offsets[i * 3 + 2] = 0;
      depths[i] = 0.04;
      delays[i] = (u * 0.35 + v * 0.45 + rand() * 0.2) * 0.52;
      scatters[i * 3] = (rand() - 0.5) * 0.9;
      scatters[i * 3 + 1] = (rand() - 0.5) * 0.9;
      scatters[i * 3 + 2] = 0.8 + rand() * 1.45;
      baseColors[i * 3] = 0.1;
      baseColors[i * 3 + 1] = 0.18;
      baseColors[i * 3 + 2] = 0.16;
    }
  }

  boxGeo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
  boxGeo.setAttribute('aDelay', new THREE.InstancedBufferAttribute(delays, 1));
  boxGeo.setAttribute('aScatter', new THREE.InstancedBufferAttribute(scatters, 3));
  boxGeo.setAttribute('aDepth', new THREE.InstancedBufferAttribute(depths, 1));
  boxGeo.setAttribute('aColor', new THREE.InstancedBufferAttribute(baseColors, 3));

  const voxelMat = new THREE.ShaderMaterial({
    uniforms: {
      uAssembly: { value: 1.0 },
      uScanPos: { value: -0.3 },
      uScanIntensity: { value: 0.0 },
      uLightDir: { value: new THREE.Vector3(0.45, 0.65, 0.82).normalize() },
      uTime: { value: 0 },
    },
    vertexShader: `
      uniform float uAssembly;
      attribute vec3 aOffset;
      attribute float aDelay;
      attribute vec3 aScatter;
      attribute float aDepth;
      attribute vec3 aColor;
      varying vec3 vColor;
      varying vec3 vNormal;
      varying float vUvY;
      varying float vFly;

      void main() {
        float localT = clamp((uAssembly - aDelay) / max(0.01, 1.0 - aDelay * 0.72), 0.0, 1.0);
        // Smooth easeOutCubic
        float ease = 1.0 - pow(1.0 - localT, 3.0);
        float fly = 1.0 - ease;

        vec3 p = position;
        p.z *= aDepth;
        // Center back of voxel on z = 0 so reliefs grow cleanly forward
        p.z += aDepth * 0.5;
        // Slight scale pulse during flight
        p.xy *= (1.0 - fly * 0.25);

        vec3 worldLocal = p + aOffset + aScatter * fly;
        vColor = aColor;
        vNormal = normalize(normalMatrix * normal);
        vUvY = (aOffset.y / ${maxHeight.toFixed(2)}) + 0.5;
        vFly = fly;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(worldLocal, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uScanPos;
      uniform float uScanIntensity;
      uniform vec3 uLightDir;
      varying vec3 vColor;
      varying vec3 vNormal;
      varying float vUvY;
      varying float vFly;

      void main() {
        float diff = max(dot(normalize(vNormal), uLightDir), 0.0);
        float shade = 0.76 + diff * 0.3;
        vec3 col = vColor * shade;

        // Crisp subtle bevel glint when voxels are mid-assembly
        col = mix(col, vec3(0.95, 0.84, 0.52), vFly * 0.55);

        // Holographic gold scan line sweeping top-to-bottom on reveal
        float dist = abs((1.0 - vUvY) - uScanPos);
        float beam = exp(-dist * 34.0) * uScanIntensity;
        float core = smoothstep(0.022, 0.0, dist) * uScanIntensity;
        col += vec3(0.98, 0.82, 0.44) * beam * 0.65 + vec3(1.25, 1.08, 0.68) * core * 0.55;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    toneMapped: true,
  });

  const mesh = new THREE.InstancedMesh(boxGeo, voxelMat, count);
  mesh.frustumCulled = false;
  const identity = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    mesh.setMatrixAt(i, identity);
  }
  mesh.instanceMatrix.needsUpdate = true;
  pivot.add(mesh);

  const buildFrame = (w: number, h: number) => {
    while (frameGroup.children.length > 0) {
      const ch = frameGroup.children.pop() as THREE.Mesh;
      ch.geometry?.dispose();
    }
    const pad = 0.14;
    const thick = 0.15;
    const back = new THREE.Mesh(new THREE.BoxGeometry(w + pad * 2, h + pad * 2, 0.05), backingMat);
    back.position.z = -0.025;
    frameGroup.add(back);

    const top = new THREE.Mesh(new THREE.BoxGeometry(w + pad * 2 + thick * 2, thick, 0.19), goldMat);
    top.position.set(0, h / 2 + pad + thick / 2, 0.06);
    const bot = top.clone();
    bot.position.y = -(h / 2 + pad + thick / 2);
    const left = new THREE.Mesh(new THREE.BoxGeometry(thick, h + pad * 2, 0.19), goldMat);
    left.position.set(-(w / 2 + pad + thick / 2), 0, 0.06);
    const right = left.clone();
    right.position.x = w / 2 + pad + thick / 2;

    // Stepped pixel corner bosses
    const bossGeo = new THREE.BoxGeometry(thick * 1.25, thick * 1.25, 0.24);
    for (const [bx, by] of [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ]) {
      const boss = new THREE.Mesh(bossGeo, darkGoldMat);
      boss.position.set(bx * (w / 2 + pad + thick / 2), by * (h / 2 + pad + thick / 2), 0.065);
      frameGroup.add(boss);
    }

    frameGroup.add(top, bot, left, right);
  };
  buildFrame(maxWidth, maxHeight);

  // Offscreen sampling canvas (reused across artwork swaps)
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = cols;
  sampleCanvas.height = rows;
  const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true })!;

  let currentScaleX = 1;
  let currentScaleY = 1;
  let tiltTargetX = 0;
  let tiltTargetY = 0;
  let tiltX = 0;
  let tiltY = 0;
  let assemblyProgress = 1;
  let assembling = false;
  let scanActive = false;
  let scanPos = -0.3;

  const setArtwork = (artId: string, img: HTMLImageElement) => {
    const natW = img.naturalWidth || img.width || 1;
    const natH = img.naturalHeight || img.height || 1;
    const imgAspect = natW / natH;
    const boxAspect = maxWidth / maxHeight;

    let drawW = maxWidth;
    let drawH = maxHeight;
    if (imgAspect > boxAspect) {
      drawH = maxWidth / imgAspect;
    } else {
      drawW = maxHeight * imgAspect;
    }

    currentScaleX = drawW / maxWidth;
    currentScaleY = drawH / maxHeight;
    mesh.scale.set(currentScaleX, currentScaleY, 1);
    buildFrame(drawW, drawH);

    // Draw image into cols x rows grid preserving original colors
    sampleCtx.imageSmoothingEnabled = true;
    sampleCtx.clearRect(0, 0, cols, rows);
    sampleCtx.drawImage(img, 0, 0, cols, rows);
    const data = sampleCtx.getImageData(0, 0, cols, rows).data;

    const colorAttr = boxGeo.getAttribute('aColor') as THREE.InstancedBufferAttribute;
    const depthAttr = boxGeo.getAttribute('aDepth') as THREE.InstancedBufferAttribute;
    const cArr = colorAttr.array as Float32Array;
    const dArr = depthAttr.array as Float32Array;
    const maxD = 0.16;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const pIdx = i * 4;
        const red = data[pIdx] / 255;
        const grn = data[pIdx + 1] / 255;
        const blu = data[pIdx + 2] / 255;
        const lum = 0.299 * red + 0.587 * grn + 0.114 * blu;
        const u = (c + 0.5) / cols;
        const v = (r + 0.5) / rows;
        const mask = sampleReliefMask(artId, u, v, lum);

        cArr[i * 3] = Math.pow(red, 2.2);
        cArr[i * 3 + 1] = Math.pow(grn, 2.2);
        cArr[i * 3 + 2] = Math.pow(blu, 2.2);
        dArr[i] = 0.035 + mask * maxD;
      }
    }
    colorAttr.needsUpdate = true;
    depthAttr.needsUpdate = true;

    // Gentle holographic scan sweep on artwork change
    scanActive = true;
    scanPos = -0.18;
  };

  const triggerAssembly = () => {
    assembling = true;
    assemblyProgress = 0;
    voxelMat.uniforms.uAssembly.value = 0;
    scanActive = true;
    scanPos = -0.15;
  };

  const setTilt = (tx: number, ty: number) => {
    tiltTargetX = THREE.MathUtils.clamp(tx, -1, 1);
    tiltTargetY = THREE.MathUtils.clamp(ty, -1, 1);
  };

  const update = (elapsed: number, dt: number) => {
    voxelMat.uniforms.uTime.value = elapsed;

    const damp = 1 - Math.exp(-7 * dt);
    tiltX = THREE.MathUtils.lerp(tiltX, tiltTargetX, damp);
    tiltY = THREE.MathUtils.lerp(tiltY, tiltTargetY, damp);

    // Gentle museum breathing + pointer/touch tilt
    pivot.rotation.y = tiltX * 0.24 + Math.sin(elapsed * 0.55) * 0.035;
    pivot.rotation.x = tiltY * 0.18 + Math.cos(elapsed * 0.45) * 0.02;

    if (assembling) {
      assemblyProgress = Math.min(1, assemblyProgress + dt * 0.92);
      voxelMat.uniforms.uAssembly.value = assemblyProgress;
      if (assemblyProgress >= 1) assembling = false;
    }

    if (scanActive) {
      scanPos += dt * 0.85;
      voxelMat.uniforms.uScanPos.value = scanPos;
      voxelMat.uniforms.uScanIntensity.value = scanPos < 1.15 ? 1.0 - Math.max(0, scanPos - 0.85) / 0.3 : 0;
      if (scanPos >= 1.25) {
        scanActive = false;
        voxelMat.uniforms.uScanIntensity.value = 0;
      }
    }
  };

  const dispose = () => {
    boxGeo.dispose();
    voxelMat.dispose();
    goldMat.dispose();
    darkGoldMat.dispose();
    backingMat.dispose();
    frameGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) {
        (obj as THREE.Mesh).geometry.dispose();
      }
    });
  };

  return { group, setArtwork, triggerAssembly, setTilt, update, dispose };
}
