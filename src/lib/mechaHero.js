/**
 * ============================================================================
 * RX-78V VANGUARD — 3D JAPANESE DUSK CITYSCAPE & 35MM HALATION HERO MODULE
 * ============================================================================
 * Single-WebGL-context scene combining:
 *   1. Custom shader dusk sky dome (#0d0b1a → #3a1c3d → #e85d3f / #ff944d) + FogExp2
 *   2. Glowing low-hanging sunset sun disc + mobile additive halation fallback
 *   3. Procedural low-poly Japanese cityscape in 2 InstancedMesh draw calls
 *      (stepped towers, rooftop AC/water tanks, Shuto expressway overpasses,
 *       Tokyo Tower lattice silhouette, warm-amber & cyan emissive windows)
 *   4. Physically matched dusk lighting (0xff6b35 vermilion/gold rim)
 *   5. Desktop single-pass 35mm film halation + cinematic bloom post-shader
 * ============================================================================
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

// Deterministic PRNG so the skyline, Tokyo Tower & window clusters stay curated
function createSeededRandom(seed = 7801) {
  let s = seed >>> 0;
  return function rand() {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Desktop single-pass 35mm film halation + subtle warm bloom + ACES Filmic output
const Halation35mmShader = {
  name: 'Halation35mmShader',
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uExposure: { value: 1.06 },
    uHalationStrength: { value: 0.42 },
    uBloomStrength: { value: 0.17 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    precision highp float;

    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uExposure;
    uniform float uHalationStrength;
    uniform float uBloomStrength;

    varying vec2 vUv;

    vec3 acesFilmic(vec3 x) {
      const float a = 2.51;
      const float b = 0.03;
      const float c = 2.43;
      const float d = 0.59;
      const float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    vec3 linearToSrgb(vec3 c) {
      vec3 lo = c * 12.92;
      vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
      return mix(lo, hi, step(vec3(0.0031308), c));
    }

    float halationLuma(vec3 c) {
      return dot(c, vec3(0.2126, 0.7152, 0.0722));
    }

    void main() {
      vec4 baseSample = texture2D(tDiffuse, vUv);
      vec3 col = baseSample.rgb;
      vec2 texel = 1.0 / max(uResolution, vec2(1.0));

      // 12-tap dual-ring golden-angle kernel:
      //   Inner 6 taps -> tight cinematic warm bloom
      //   Outer 6 taps -> wide 35mm red-emulsion backplate halation bleed
      vec3 tightBloom = vec3(0.0);
      vec3 wideHalo = vec3(0.0);

      for (int i = 0; i < 6; i++) {
        float fi = float(i);
        float ang1 = fi * 1.04719755 + 0.26;
        vec2 dir1 = vec2(cos(ang1), sin(ang1));
        float rInner = 2.6 + mod(fi, 2.0) * 1.8;
        vec3 sInner = texture2D(tDiffuse, vUv + dir1 * texel * rInner).rgb;
        float wInner = smoothstep(0.72, 2.4, halationLuma(sInner));
        tightBloom += sInner * wInner;

        float ang2 = fi * 1.04719755 + 0.78;
        vec2 dir2 = vec2(cos(ang2), sin(ang2));
        float rOuter = 8.5 + mod(fi, 3.0) * 4.5;
        vec3 sOuter = texture2D(tDiffuse, vUv + dir2 * texel * rOuter).rgb;
        float lumOuter = halationLuma(sOuter);
        float wOuter = smoothstep(0.68, 2.2, lumOuter);
        wideHalo += max(sOuter, vec3(lumOuter)) * wOuter;
      }

      tightBloom /= 6.0;
      wideHalo /= 6.0;

      // 35mm Kodak-style crimson-vermilion halation tint + soft amber-gold bloom
      vec3 halationTint = vec3(1.0, 0.24, 0.075);
      vec3 bloomTint = vec3(1.0, 0.68, 0.42);

      col += tightBloom * bloomTint * uBloomStrength;
      col += wideHalo * halationTint * uHalationStrength;

      col = acesFilmic(col * uExposure);
      col = linearToSrgb(col);

      gl_FragColor = vec4(col, 1.0);
    }
  `
};

/**
 * Mounts the procedural RX-78V Vanguard 3D Mecha + Japanese Dusk Cityscape.
 * @param {string | HTMLElement} containerOrSelector - CSS selector or DOM element
 * @param {Object} [options] - Configuration options
 * @param {'ready'|'combat'|'hover'} [options.initialPose='ready'] - Initial mecha pose
 * @param {boolean} [options.autoRotate=true] - Enable gentle turntable orbit
 * @param {number} [options.autoRotateSpeed=1.1] - Orbit auto-rotation speed
 * @param {boolean} [options.enableZoom=false] - Allow mouse wheel zoom (keep false for scrollable pages)
 * @param {number} [options.rimLightColor=0xff6b35] - Hex color for sunset rim light accent
 * @param {(isActive: boolean) => void} [options.onRenderStateChange] - Callback when render loop pauses/resumes
 */
export function mountMechaHero(containerOrSelector, options = {}) {
  const container =
    typeof containerOrSelector === 'string'
      ? document.querySelector(containerOrSelector)
      : containerOrSelector;

  if (!container) {
    throw new Error(`[mecha-hero] Container tidak ditemukan: ${containerOrSelector}`);
  }

  const config = {
    initialPose: options.initialPose ?? 'ready',
    autoRotate: options.autoRotate ?? true,
    autoRotateSpeed: options.autoRotateSpeed ?? 1.1,
    enableZoom: options.enableZoom ?? false,
    rimLightColor: options.rimLightColor ?? 0xff6b35,
    onRenderStateChange: options.onRenderStateChange ?? null
  };

  // Detect mobile to scale down shadow map, textures, and post-processing
  const isMobile =
    window.innerWidth < 768 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  const TEX_SIZE = isMobile ? 256 : 512;

  // Internal state
  let rafId = null;
  let isDisposed = false;
  let isInViewport = true;
  let isTabVisible = !document.hidden;
  let currentPose = config.initialPose;
  let explodeTarget = 0;
  let explodeCurrent = 0;

  const clock = new THREE.Clock();
  const joints = {};
  const explodableParts = [];
  const thrusterCones = [];
  const disposableTextures = [];

  // Ensure smooth touch scrolling on mobile & grab cursor on desktop
  container.style.touchAction = 'pan-y';
  container.style.cursor = 'grab';

  // ---------------------------------------------------------------------------
  // 1. PROCEDURAL TEXTURES
  // ---------------------------------------------------------------------------
  function createArmorTexture(baseHex, panelDensity = 1.0) {
    const canvas = document.createElement('canvas');
    canvas.width = TEX_SIZE;
    canvas.height = TEX_SIZE;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

    // Subtle Real-Grade panel seams
    ctx.strokeStyle = 'rgba(18, 22, 28, 0.24)';
    ctx.lineWidth = isMobile ? 1 : 1.5;
    const step = Math.round(TEX_SIZE / 4 / panelDensity);
    for (let p = step; p < TEX_SIZE; p += step) {
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(TEX_SIZE, p);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, TEX_SIZE);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    disposableTextures.push(tex);
    return tex;
  }

  function createShoulderStencilTexture(labelText = 'RX-78V', unitNo = '01') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(24, 30, 38, 0.25)';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 464, 464);

    // Hazard stripes
    ctx.fillStyle = '#d4a038';
    ctx.fillRect(42, 412, 170, 26);
    ctx.fillStyle = '#1b1f26';
    for (let x = 42; x < 212; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 412);
      ctx.lineTo(x + 12, 412);
      ctx.lineTo(x + 4, 438);
      ctx.lineTo(x - 8, 438);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#1f2630';
    ctx.font = '700 44px system-ui, sans-serif';
    ctx.fillText(labelText, 44, 112);

    ctx.fillStyle = '#a32229';
    ctx.font = '700 88px monospace';
    ctx.fillText(unitNo, 44, 218);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    disposableTextures.push(tex);
    return tex;
  }

  function createHalationGlowTexture() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const half = size / 2;

    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, 'rgba(255, 224, 160, 0.92)');
    grad.addColorStop(0.2, 'rgba(255, 116, 56, 0.58)');
    grad.addColorStop(0.48, 'rgba(228, 48, 42, 0.24)');
    grad.addColorStop(0.78, 'rgba(140, 22, 46, 0.06)');
    grad.addColorStop(1.0, 'rgba(140, 22, 46, 0.0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    disposableTextures.push(tex);
    return tex;
  }

  // ---------------------------------------------------------------------------
  // 2. GEOMETRY & MATERIAL HELPERS
  // ---------------------------------------------------------------------------
  function createBeveledPanel(points2D, depth, bevel = 0.015) {
    const shape = new THREE.Shape();
    shape.moveTo(points2D[0][0], points2D[0][1]);
    for (let i = 1; i < points2D.length; i++) {
      shape.lineTo(points2D[i][0], points2D[i][1]);
    }
    shape.closePath();

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: isMobile ? 1 : 2
    });
    geom.center();
    return geom;
  }

  function createChamferBox(w, h, d, bevel = 0.014) {
    const hw = Math.max(0.005, w / 2 - bevel);
    const hh = Math.max(0.005, h / 2 - bevel);
    return createBeveledPanel(
      [
        [-hw, -hh],
        [hw, -hh],
        [hw, hh],
        [-hw, hh]
      ],
      Math.max(0.005, d - bevel * 2),
      bevel
    );
  }

  function registerExplodable(obj, dirVec, distance = 0.35) {
    obj.userData.basePos = obj.position.clone();
    obj.userData.explodeVec = dirVec.clone().normalize().multiplyScalar(distance);
    explodableParts.push(obj);
    return obj;
  }

  function addMesh(
    parent,
    geom,
    mat,
    pos = [0, 0, 0],
    rot = [0, 0, 0],
    explodeDir = null,
    explodeDist = 0.32
  ) {
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    mesh.castShadow = !isMobile;
    mesh.receiveShadow = !isMobile;
    parent.add(mesh);
    if (explodeDir) {
      registerExplodable(mesh, new THREE.Vector3(...explodeDir), explodeDist);
    }
    return mesh;
  }

  function createMaterials() {
    const whiteMap = createArmorTexture('#e6e4e8', 1.2);
    const slateMap = createArmorTexture('#969aa8', 1.0);
    const navyMap = createArmorTexture('#1f355c', 0.85);
    const redMap = createArmorTexture('#a8242b', 0.85);
    const stencilL = createShoulderStencilTexture('RX-78V', '01');
    const stencilR = createShoulderStencilTexture('V-TYPE', '01');

    const ArmorMat = isMobile ? THREE.MeshStandardMaterial : THREE.MeshPhysicalMaterial;
    const coat = isMobile ? {} : { clearcoat: 0.3, clearcoatRoughness: 0.26 };

    return {
      armorWhite: new ArmorMat({ color: 0xfff8f4, map: whiteMap, roughness: 0.4, metalness: 0.08, ...coat }),
      armorSlate: new ArmorMat({ color: 0xfff6f2, map: slateMap, roughness: 0.45, metalness: 0.16, ...coat }),
      armorNavy: new ArmorMat({ color: 0xffffff, map: navyMap, roughness: 0.38, metalness: 0.2, ...coat }),
      armorRed: new ArmorMat({ color: 0xffffff, map: redMap, roughness: 0.36, metalness: 0.14, ...coat }),
      armorGold: new ArmorMat({ color: 0xe0a93e, roughness: 0.24, metalness: 0.85, ...coat }),
      shoulderStencilLeft: new ArmorMat({ color: 0xfff8f4, map: stencilL, roughness: 0.4, metalness: 0.08, ...coat }),
      shoulderStencilRight: new ArmorMat({ color: 0xfff8f4, map: stencilR, roughness: 0.4, metalness: 0.08, ...coat }),
      gunmetal: new THREE.MeshStandardMaterial({ color: 0x2b2d3a, metalness: 0.86, roughness: 0.36 }),
      darkTitanium: new THREE.MeshStandardMaterial({ color: 0x363a48, metalness: 0.88, roughness: 0.28 }),
      chrome: new THREE.MeshStandardMaterial({ color: 0xd4d0dc, metalness: 0.96, roughness: 0.14 }),
      sensorCyan: new THREE.MeshStandardMaterial({
        color: 0x00e5ff,
        emissive: 0x00e5ff,
        emissiveIntensity: 2.3,
        roughness: 0.15
      }),
      thrusterGlow: new THREE.MeshStandardMaterial({
        color: 0x93e5ff,
        emissive: 0x38bdf8,
        emissiveIntensity: 2.7,
        roughness: 0.1
      })
    };
  }

  // ---------------------------------------------------------------------------
  // 3. BUILD RX-78V VANGUARD MECHA
  // ---------------------------------------------------------------------------
  function buildMecha(M) {
    const mechaRoot = new THREE.Group();
    mechaRoot.name = 'RX-78V_VANGUARD';

    // --- PELVIS ---
    const pelvis = new THREE.Group();
    pelvis.position.set(0, 1.72, 0);
    mechaRoot.add(pelvis);
    joints.pelvis = pelvis;

    addMesh(pelvis, createChamferBox(0.46, 0.26, 0.32, 0.02), M.gunmetal);
    addMesh(pelvis, new THREE.CylinderGeometry(0.08, 0.08, 0.56, 14), M.darkTitanium, [0, -0.05, 0], [0, 0, Math.PI / 2]);

    const crotchShape = createBeveledPanel([[-0.09, -0.18], [0.09, -0.18], [0.13, 0.14], [-0.13, 0.14]], 0.16, 0.018);
    addMesh(pelvis, crotchShape, M.armorRed, [0, -0.03, 0.15], [0.06, 0, 0], [0, 0, 1], 0.34);
    addMesh(pelvis, createChamferBox(0.12, 0.12, 0.06, 0.01), M.armorGold, [0, 0.04, 0.24], [0, 0, 0], [0, 0, 1], 0.4);

    const frontSkirt = createBeveledPanel([[-0.13, -0.17], [0.11, -0.14], [0.13, 0.13], [-0.11, 0.13]], 0.055, 0.012);
    addMesh(pelvis, frontSkirt, M.armorWhite, [-0.18, -0.06, 0.2], [-0.12, -0.1, 0], [-0.4, -0.1, 1], 0.35);
    addMesh(pelvis, frontSkirt, M.armorWhite, [0.18, -0.06, 0.2], [-0.12, 0.1, 0], [0.4, -0.1, 1], 0.35);

    const sideSkirt = createBeveledPanel([[-0.15, -0.16], [0.15, -0.16], [0.12, 0.14], [-0.12, 0.14]], 0.05, 0.012);
    addMesh(pelvis, sideSkirt, M.armorWhite, [-0.31, -0.04, 0], [0, Math.PI / 2, 0.14], [-1, 0, 0], 0.38);
    addMesh(pelvis, sideSkirt, M.armorWhite, [0.31, -0.04, 0], [0, Math.PI / 2, -0.14], [1, 0, 0], 0.38);

    const rearSkirt = createBeveledPanel([[-0.24, -0.18], [0.24, -0.18], [0.21, 0.14], [-0.21, 0.14]], 0.06, 0.014);
    addMesh(pelvis, rearSkirt, M.armorWhite, [0, -0.05, -0.21], [0.14, 0, 0], [0, 0, -1], 0.38);

    // --- TORSO ---
    const torso = new THREE.Group();
    torso.position.set(0, 0.2, 0);
    pelvis.add(torso);
    joints.torso = torso;

    addMesh(torso, new THREE.CylinderGeometry(0.14, 0.16, 0.34, 14), M.gunmetal, [0, 0.12, 0]);
    [
      [-0.14, 0.1, 0.11],
      [0.14, 0.1, 0.11],
      [-0.14, 0.1, -0.11],
      [0.14, 0.1, -0.11]
    ].forEach((p) => {
      addMesh(torso, new THREE.CylinderGeometry(0.022, 0.022, 0.26, 10), M.chrome, p);
    });

    addMesh(torso, createChamferBox(0.38, 0.18, 0.32, 0.018), M.armorRed, [0, 0.16, 0.02], [0, 0, 0], [0, 0, 1], 0.24);
    addMesh(torso, createChamferBox(0.68, 0.44, 0.44, 0.025), M.gunmetal, [0, 0.5, 0]);

    const chestSide = createBeveledPanel([[-0.16, -0.21], [0.16, -0.17], [0.19, 0.18], [-0.14, 0.22]], 0.14, 0.018);
    addMesh(torso, chestSide, M.armorNavy, [-0.21, 0.52, 0.19], [-0.08, -0.12, 0], [-0.35, 0.15, 1], 0.38);
    addMesh(torso, chestSide, M.armorNavy, [0.21, 0.52, 0.19], [-0.08, 0.12, 0], [0.35, 0.15, 1], 0.38);

    [-0.22, 0.22].forEach((x) => {
      const vent = new THREE.Group();
      vent.position.set(x, 0.48, 0.265);
      vent.rotation.set(-0.08, x < 0 ? -0.12 : 0.12, 0);
      torso.add(vent);
      addMesh(vent, createChamferBox(0.16, 0.12, 0.03, 0.008), M.armorGold);
      for (let i = -1; i <= 1; i++) {
        addMesh(vent, createChamferBox(0.13, 0.018, 0.04, 0.004), M.gunmetal, [0, i * 0.032, 0.01]);
      }
      registerExplodable(vent, new THREE.Vector3(x < 0 ? -0.35 : 0.35, 0.1, 1), 0.46);
    });

    addMesh(torso, createChamferBox(0.18, 0.36, 0.12, 0.016), M.armorRed, [0, 0.48, 0.23], [-0.06, 0, 0], [0, 0.05, 1], 0.44);
    addMesh(torso, createChamferBox(0.22, 0.12, 0.12, 0.014), M.armorWhite, [0, 0.67, 0.17], [0.22, 0, 0], [0, 0.6, 0.8], 0.38);
    addMesh(torso, createChamferBox(0.42, 0.1, 0.34, 0.015), M.armorSlate, [0, 0.74, 0], [0, 0, 0], [0, 1, 0], 0.28);
    addMesh(torso, createChamferBox(0.32, 0.09, 0.08, 0.01), M.armorGold, [0, 0.76, -0.14], [0, 0, 0], [0, 1, -0.3], 0.3);

    // --- HEAD ---
    const head = new THREE.Group();
    head.position.set(0, 0.84, 0.02);
    torso.add(head);
    joints.head = head;

    addMesh(head, new THREE.CylinderGeometry(0.065, 0.085, 0.16, 12), M.gunmetal, [0, 0.04, 0]);
    addMesh(head, createChamferBox(0.22, 0.22, 0.24, 0.02), M.gunmetal, [0, 0.22, 0]);
    addMesh(head, createChamferBox(0.28, 0.22, 0.28, 0.025), M.armorWhite, [0, 0.25, -0.01], [0, 0, 0], [0, 0.8, -0.2], 0.32);
    addMesh(head, new THREE.CylinderGeometry(0.055, 0.055, 0.32, 12), M.armorSlate, [0, 0.24, -0.02], [0, 0, Math.PI / 2]);
    addMesh(head, createChamferBox(0.06, 0.15, 0.22, 0.012), M.armorWhite, [-0.145, 0.18, 0.02], [0, 0.1, 0.12], [-1, 0, 0.2], 0.26);
    addMesh(head, createChamferBox(0.06, 0.15, 0.22, 0.012), M.armorWhite, [0.145, 0.18, 0.02], [0, -0.1, -0.12], [1, 0, 0.2], 0.26);
    addMesh(head, createChamferBox(0.15, 0.1, 0.08, 0.01), M.armorWhite, [0, 0.17, 0.12], [0.1, 0, 0], [0, -0.1, 1], 0.28);
    addMesh(head, createChamferBox(0.075, 0.06, 0.07, 0.008), M.armorRed, [0, 0.115, 0.135], [0.15, 0, 0], [0, -0.3, 1], 0.3);
    addMesh(head, createChamferBox(0.18, 0.045, 0.04, 0.004), M.gunmetal, [0, 0.23, 0.125]);
    addMesh(head, createChamferBox(0.065, 0.024, 0.02, 0.003), M.sensorCyan, [-0.046, 0.23, 0.142], [0, 0.12, -0.08]);
    addMesh(head, createChamferBox(0.065, 0.024, 0.02, 0.003), M.sensorCyan, [0.046, 0.23, 0.142], [0, -0.12, 0.08]);
    addMesh(head, createChamferBox(0.075, 0.11, 0.28, 0.012), M.armorWhite, [0, 0.37, 0], [0, 0, 0], [0, 1, 0], 0.36);
    addMesh(head, createChamferBox(0.048, 0.055, 0.03, 0.005), M.sensorCyan, [0, 0.37, 0.145], [0, 0, 0], [0, 1, 0.4], 0.4);

    // Metallic Gold V-Fin
    const vFin = new THREE.Group();
    vFin.position.set(0, 0.31, 0.165);
    head.add(vFin);
    const bladeShape = createBeveledPanel([[0, -0.018], [0.28, 0.12], [0.26, 0.145], [0, 0.025]], 0.014, 0.004);
    const bladeL = new THREE.Mesh(bladeShape, M.armorGold);
    bladeL.position.set(0.13, 0.06, 0);
    bladeL.rotation.y = -0.18;
    bladeL.castShadow = !isMobile;
    vFin.add(bladeL);

    const bladeR = bladeL.clone();
    bladeR.scale.x = -1;
    bladeR.position.x = -0.13;
    bladeR.rotation.y = 0.18;
    vFin.add(bladeR);

    addMesh(vFin, createChamferBox(0.065, 0.075, 0.04, 0.008), M.armorRed, [0, 0, 0.015]);
    registerExplodable(vFin, new THREE.Vector3(0, 0.4, 1), 0.44);

    // --- BACKPACK ---
    const backpack = new THREE.Group();
    backpack.position.set(0, 0.52, -0.27);
    torso.add(backpack);

    addMesh(backpack, createChamferBox(0.52, 0.46, 0.24, 0.022), M.armorNavy, [0, 0, -0.08]);
    addMesh(backpack, createChamferBox(0.32, 0.32, 0.12, 0.016), M.armorSlate, [0, 0.02, -0.2]);

    [-0.14, 0.14].forEach((x) => {
      const vernier = new THREE.Group();
      vernier.position.set(x, -0.22, -0.1);
      vernier.rotation.x = 0.34;
      backpack.add(vernier);
      addMesh(vernier, new THREE.CylinderGeometry(0.055, 0.095, 0.18, 16), M.darkTitanium, [0, -0.06, 0]);
      thrusterCones.push(
        addMesh(vernier, new THREE.CylinderGeometry(0.04, 0.072, 0.14, 14), M.thrusterGlow, [0, -0.085, 0])
      );
    });

    [-0.22, 0.22].forEach((x) => {
      const hilt = new THREE.Group();
      hilt.position.set(x, 0.28, -0.06);
      hilt.rotation.set(-0.22, 0, x < 0 ? 0.22 : -0.22);
      backpack.add(hilt);
      addMesh(hilt, new THREE.CylinderGeometry(0.026, 0.028, 0.38, 10), M.armorWhite, [0, 0.12, 0]);
      addMesh(hilt, new THREE.CylinderGeometry(0.018, 0.018, 0.04, 10), M.sensorCyan, [0, 0.32, 0]);
    });
    registerExplodable(backpack, new THREE.Vector3(0, 0.1, -1), 0.55);

    // --- ARMS, BEAM RIFLE & SHIELD ---
    function buildArm(side) {
      const isLeft = side === 'left';
      const s = isLeft ? -1 : 1;

      const shoulder = new THREE.Group();
      shoulder.position.set(s * 0.44, 0.62, 0);
      torso.add(shoulder);
      joints[isLeft ? 'leftShoulder' : 'rightShoulder'] = shoulder;

      addMesh(shoulder, new THREE.CylinderGeometry(0.095, 0.095, 0.18, 14), M.gunmetal, [0, 0, 0], [0, 0, Math.PI / 2]);

      const pauldron = new THREE.Group();
      pauldron.position.set(s * 0.11, 0.06, 0);
      shoulder.add(pauldron);
      const pauldronShape = createBeveledPanel(
        [
          [-0.17, -0.14],
          [0.17, -0.14],
          [0.21, 0.08],
          [0.11, 0.18],
          [-0.11, 0.18],
          [-0.21, 0.08]
        ],
        0.32,
        0.018
      );
      addMesh(pauldron, pauldronShape, isLeft ? M.shoulderStencilLeft : M.shoulderStencilRight, [0, 0, 0], [0, Math.PI / 2, 0]);
      addMesh(pauldron, createChamferBox(0.24, 0.06, 0.34, 0.01), M.armorSlate, [s * 0.02, 0.17, 0]);
      addMesh(pauldron, createChamferBox(0.05, 0.14, 0.18, 0.008), M.armorRed, [s * 0.175, -0.02, 0]);
      registerExplodable(pauldron, new THREE.Vector3(s, 0.45, 0), 0.42);

      addMesh(shoulder, new THREE.CylinderGeometry(0.065, 0.065, 0.38, 12), M.gunmetal, [s * 0.08, -0.22, 0]);
      addMesh(shoulder, createChamferBox(0.17, 0.3, 0.18, 0.016), M.armorWhite, [s * 0.08, -0.22, 0], [0, 0, 0], [s, 0, 0], 0.28);

      const elbow = new THREE.Group();
      elbow.position.set(s * 0.08, -0.44, 0);
      shoulder.add(elbow);
      joints[isLeft ? 'leftElbow' : 'rightElbow'] = elbow;

      addMesh(elbow, new THREE.CylinderGeometry(0.075, 0.075, 0.18, 14), M.darkTitanium, [0, 0, 0], [0, 0, Math.PI / 2]);
      addMesh(elbow, createChamferBox(0.11, 0.36, 0.12, 0.012), M.gunmetal, [0, -0.2, 0]);
      addMesh(elbow, createChamferBox(0.19, 0.36, 0.21, 0.016), M.armorWhite, [0, -0.21, 0], [0, 0, 0], [s, 0, 0.3], 0.3);

      const hand = new THREE.Group();
      hand.position.set(0, -0.44, 0);
      elbow.add(hand);
      addMesh(hand, createChamferBox(0.11, 0.12, 0.12, 0.012), M.gunmetal, [0, -0.03, 0]);

      if (!isLeft) {
        const rifle = new THREE.Group();
        rifle.position.set(0, -0.06, 0.22);
        hand.add(rifle);
        addMesh(rifle, createChamferBox(0.09, 0.14, 0.56, 0.012), M.darkTitanium, [0, 0.04, 0.12]);
        addMesh(rifle, createChamferBox(0.11, 0.08, 0.32, 0.01), M.armorSlate, [0, 0.05, 0.18]);
        addMesh(rifle, new THREE.CylinderGeometry(0.026, 0.032, 0.52, 12), M.gunmetal, [0, 0.06, 0.58], [Math.PI / 2, 0, 0]);
        addMesh(rifle, new THREE.CylinderGeometry(0.038, 0.038, 0.09, 12), M.chrome, [0, 0.06, 0.84], [Math.PI / 2, 0, 0]);
        addMesh(rifle, createChamferBox(0.075, 0.16, 0.14, 0.01), M.armorNavy, [0, -0.08, 0.24], [0.15, 0, 0]);
        addMesh(rifle, new THREE.CylinderGeometry(0.042, 0.042, 0.18, 12), M.armorGold, [0, 0.15, 0.22], [Math.PI / 2, 0, 0]);
        addMesh(rifle, new THREE.CylinderGeometry(0.03, 0.03, 0.02, 12), M.sensorCyan, [0, 0.15, 0.315], [Math.PI / 2, 0, 0]);
        registerExplodable(rifle, new THREE.Vector3(0.4, 0, 1), 0.58);
      } else {
        const shield = new THREE.Group();
        shield.position.set(-0.17, -0.18, 0.04);
        shield.rotation.set(0, -Math.PI / 2, 0);
        elbow.add(shield);
        const shieldOuter = createBeveledPanel(
          [
            [-0.28, -0.58],
            [0.28, -0.58],
            [0.34, 0.42],
            [0.22, 0.58],
            [-0.22, 0.58],
            [-0.34, 0.42]
          ],
          0.045,
          0.014
        );
        addMesh(shield, shieldOuter, M.armorWhite);
        const shieldRed = createBeveledPanel(
          [
            [-0.22, -0.48],
            [0.22, -0.48],
            [0.27, 0.36],
            [0.16, 0.49],
            [-0.16, 0.49],
            [-0.27, 0.36]
          ],
          0.035,
          0.01
        );
        addMesh(shield, shieldRed, M.armorRed, [0, 0, 0.035]);
        addMesh(shield, createChamferBox(0.09, 0.44, 0.03, 0.008), M.armorSlate, [0, -0.06, 0.062]);
        addMesh(shield, createChamferBox(0.28, 0.09, 0.03, 0.008), M.armorSlate, [0, 0.04, 0.062]);
        registerExplodable(shield, new THREE.Vector3(-1, 0, 0.2), 0.6);
      }
    }
    buildArm('left');
    buildArm('right');

    // --- LEGS ---
    function buildLeg(side) {
      const isLeft = side === 'left';
      const s = isLeft ? -1 : 1;

      const hip = new THREE.Group();
      hip.position.set(s * 0.21, -0.06, 0);
      pelvis.add(hip);
      joints[isLeft ? 'leftHip' : 'rightHip'] = hip;

      addMesh(hip, new THREE.CylinderGeometry(0.075, 0.07, 0.62, 12), M.gunmetal, [0, -0.34, 0]);
      addMesh(hip, createChamferBox(0.24, 0.56, 0.27, 0.02), M.armorWhite, [0, -0.34, 0.01], [0, 0, 0], [s * 0.6, 0, 0.5], 0.34);
      addMesh(hip, createChamferBox(0.14, 0.36, 0.06, 0.01), M.armorSlate, [0, -0.32, 0.145], [0, 0, 0], [0, 0, 1], 0.4);

      const knee = new THREE.Group();
      knee.position.set(0, -0.68, 0);
      hip.add(knee);
      joints[isLeft ? 'leftKnee' : 'rightKnee'] = knee;

      addMesh(knee, new THREE.CylinderGeometry(0.09, 0.09, 0.22, 14), M.darkTitanium, [0, 0, 0], [0, 0, Math.PI / 2]);
      const kneeGuard = createBeveledPanel([[-0.08, -0.14], [0.08, -0.14], [0.1, 0.1], [0, 0.18], [-0.1, 0.1]], 0.08, 0.014);
      addMesh(knee, kneeGuard, M.armorWhite, [0, 0.02, 0.16], [0.08, 0, 0], [0, 0.15, 1], 0.44);
      addMesh(knee, createChamferBox(0.12, 0.66, 0.14, 0.012), M.gunmetal, [0, -0.38, -0.02]);

      const shinFront = createBeveledPanel([[-0.11, -0.36], [0.11, -0.36], [0.13, 0.32], [-0.13, 0.32]], 0.16, 0.018);
      addMesh(knee, shinFront, M.armorWhite, [0, -0.4, 0.06], [0, 0, 0], [0, 0, 1], 0.36);
      const calfRear = createBeveledPanel([[-0.12, -0.34], [0.12, -0.34], [0.15, 0.26], [-0.15, 0.26]], 0.16, 0.018);
      addMesh(knee, calfRear, M.armorWhite, [0, -0.4, -0.1], [0.08, 0, 0], [0, 0, -1], 0.38);
      addMesh(knee, createChamferBox(0.06, 0.52, 0.22, 0.012), M.armorSlate, [s * 0.14, -0.4, -0.02], [0, 0, 0], [s, 0, 0], 0.36);
      addMesh(knee, createChamferBox(0.24, 0.15, 0.26, 0.016), M.armorWhite, [0, -0.75, 0.02], [0, 0, 0], [0, 0.2, 0.8], 0.34);

      const foot = new THREE.Group();
      foot.position.set(0, -0.84, 0.02);
      knee.add(foot);
      joints[isLeft ? 'leftFoot' : 'rightFoot'] = foot;

      addMesh(foot, createChamferBox(0.24, 0.07, 0.48, 0.012), M.gunmetal, [0, -0.07, 0.04]);
      addMesh(foot, createChamferBox(0.22, 0.11, 0.28, 0.016), M.armorRed, [0, 0, 0.14], [0.1, 0, 0], [0, 0.2, 1], 0.32);
      addMesh(foot, createChamferBox(0.2, 0.12, 0.16, 0.014), M.armorRed, [0, 0, -0.12], [0, 0, 0], [0, 0.2, -1], 0.3);
      addMesh(foot, createChamferBox(0.16, 0.08, 0.14, 0.01), M.armorWhite, [0, 0.07, 0.09], [0.35, 0, 0], [0, 0.4, 0.8], 0.36);
    }
    buildLeg('left');
    buildLeg('right');

    return mechaRoot;
  }

  // ---------------------------------------------------------------------------
  // 4. DUSK SKY DOME, SUNSET SUN & 2-DRAW-CALL LOW-POLY JAPANESE CITYSCAPE
  // ---------------------------------------------------------------------------
  function buildDuskSkyAndSun(targetScene, sunPos) {
    const sunDir = sunPos.clone().normalize();

    // Custom lightweight shader sky dome:
    //   Zenith #0d0b1a -> Mid violet #3a1c3d -> Sunset vermilion #e85d3f -> Horizon amber #ff944d
    const skyGeo = new THREE.SphereGeometry(165, 32, 24);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uZenithColor: { value: new THREE.Color('#0d0b1a') },
        uVioletColor: { value: new THREE.Color('#3a1c3d') },
        uVermilionColor: { value: new THREE.Color('#e85d3f') },
        uHorizonColor: { value: new THREE.Color('#ff944d') },
        uAbyssColor: { value: new THREE.Color('#0d0914') },
        uSunDir: { value: sunDir }
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;

        uniform vec3 uZenithColor;
        uniform vec3 uVioletColor;
        uniform vec3 uVermilionColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uAbyssColor;
        uniform vec3 uSunDir;

        varying vec3 vWorldDir;

        void main() {
          vec3 dir = normalize(vWorldDir);
          // Calibrated to the hover camera FOV so zenith indigo, mid violet, and horizon vermilion/amber all frame cleanly
          float h = dir.y + 0.045;

          vec3 sky;
          if (h >= 0.0) {
            vec3 bandLow = mix(uHorizonColor, uVermilionColor, smoothstep(0.0, 0.065, h));
            vec3 bandMid = mix(bandLow, uVioletColor, smoothstep(0.055, 0.155, h));
            sky = mix(bandMid, uZenithColor, smoothstep(0.14, 0.28, h));
          } else {
            vec3 belowHorizon = mix(uVermilionColor * 0.72, uVioletColor * 0.45, smoothstep(0.0, -0.09, h));
            sky = mix(belowHorizon, uAbyssColor, smoothstep(-0.06, -0.26, h));
          }

          // Directional sunset scatter concentrated near the low-hanging sun & horizon
          float sunAlignment = max(dot(dir, uSunDir), 0.0);
          float horizonMask = smoothstep(-0.14, 0.02, h) * (1.0 - smoothstep(0.08, 0.24, h));
          sky += uVermilionColor * pow(sunAlignment, 6.0) * 0.34 * horizonMask;
          sky += uHorizonColor * pow(sunAlignment, 28.0) * 0.48;

          gl_FragColor = vec4(sky, 1.0);
        }
      `
    });

    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    skyDome.renderOrder = -2;
    targetScene.add(skyDome);

    // Glowing low-hanging Japanese sunset sun disc behind the skyline
    const sunGeo = new THREE.CircleGeometry(4.8, 40);
    const sunMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uCoreTop: { value: new THREE.Color('#fff2c6') },
        uCoreBottom: { value: new THREE.Color('#ff5526') }
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform vec3 uCoreTop;
        uniform vec3 uCoreBottom;
        varying vec2 vUv;

        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float disc = 1.0 - smoothstep(0.84, 1.0, r);
          if (disc <= 0.001) discard;

          vec3 grad = mix(uCoreBottom, uCoreTop, clamp(vUv.y, 0.0, 1.0));
          // HDR radiance (> 1.0) feeds the desktop 35mm halation pass naturally
          vec3 hdrSun = grad * mix(2.35, 1.65, r);
          gl_FragColor = vec4(hdrSun, disc);
        }
      `
    });

    const sunDisc = new THREE.Mesh(sunGeo, sunMat);
    sunDisc.position.copy(sunPos);
    sunDisc.lookAt(0, 2.0, 0);
    sunDisc.renderOrder = -1;
    targetScene.add(sunDisc);

    // Zero-cost additive sunset aura sprite (wide halation replacement on mobile, subtle atmospheric corona on desktop)
    const glowTex = createHalationGlowTexture();
    const sunGlowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff7844,
      transparent: true,
      opacity: isMobile ? 0.92 : 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });
    const sunGlowSprite = new THREE.Sprite(sunGlowMat);
    sunGlowSprite.position.copy(sunPos);
    const haloScale = isMobile ? 38 : 24;
    sunGlowSprite.scale.set(haloScale, haloScale * 0.86, 1);
    sunGlowSprite.renderOrder = -1;
    targetScene.add(sunGlowSprite);

    if (isMobile) {
      // Subtle warm rim aura behind RX-78V so mobile gets the 35mm halation warmth at zero fragment cost
      const mechaAuraMat = new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xff592b,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false
      });
      const mechaAura = new THREE.Sprite(mechaAuraMat);
      mechaAura.position.set(-0.2, 2.15, -0.9);
      mechaAura.scale.set(4.6, 5.2, 1);
      targetScene.add(mechaAura);
    }
  }

  function buildJapaneseDuskCity(targetScene) {
    const rand = createSeededRandom(7801);
    const structs = [];
    const windows = [];

    const addStruct = (px, py, pz, sx, sy, sz, hex, ry = 0, rx = 0, rz = 0) => {
      structs.push({ px, py, pz, sx, sy, sz, hex, ry, rx, rz });
    };
    const addWin = (px, py, pz, sx, sy, sz, hex, boost = 1.65, ry = 0) => {
      windows.push({ px, py, pz, sx, sy, sz, hex, boost, ry });
    };

    const GROUND_Y = -9.0;

    // 1. Dusk urban ground plane
    addStruct(0, GROUND_Y - 0.35, 0, 260, 0.35, 260, 0x110b1a);

    // Dusk Japanese concrete & steel palette
    const buildingPalette = [
      0x181326,
      0x1f172f,
      0x251b34,
      0x161829,
      0x2c1e36,
      0x21192c,
      0x332138
    ];
    const rooftopPalette = [0x141020, 0x2a1f36, 0x38263d];
    const warmWindowHexes = [0xffa947, 0xff8433, 0xffcf75, 0xff6e38];
    const cyanWindowHexes = [0x3ce8ff, 0x7af2ff];

    // 2. Concentric Japanese urban blocks (mansions, zakkyo pencil towers & stepped high-rises)
    const rings = isMobile
      ? [14, 19.5, 26, 34, 43, 54, 67]
      : [13.5, 18.5, 24.5, 31.5, 39.5, 48.5, 58.5, 70];

    rings.forEach((radius, rIdx) => {
      const circumference = Math.PI * 2 * radius;
      const count = Math.floor(circumference / (isMobile ? 7.2 : 5.6));

      for (let i = 0; i < count; i++) {
        const baseAngle = (i / count) * Math.PI * 2 + (rIdx % 2) * 0.19;
        const angle = baseAngle + (rand() - 0.5) * 0.08;
        const dist = radius + (rand() - 0.5) * 3.2;

        const bx = Math.sin(angle) * dist;
        const bz = Math.cos(angle) * dist;

        // Keep clear corridor directly around Tokyo Tower at (-35, -42)
        const dTower = Math.hypot(bx - -35, bz - -42);
        if (dTower < 6.2) continue;

        // Thinner density behind initial camera (+Z > 22) to save instances while preserving 360° orbit
        if (bz > 22 && rand() < 0.45) continue;

        // Street canyon gaps
        if (Math.abs(bz - -20) < 2.2 || Math.abs(bx - 15) < 2.1) continue;

        const w = 1.7 + rand() * 3.1;
        const d = 1.7 + rand() * 3.0;

        // Foreground rooftops stay well below the hovering RX-78V; far horizon rises into high-rise clusters
        let h;
        if (rIdx <= 1) {
          h = 3.2 + rand() * 3.5;
        } else if (rIdx <= 3) {
          h = 4.2 + rand() * 6.4;
        } else {
          const isClusterPeak = rand() < 0.26;
          h = isClusterPeak ? 9.5 + rand() * 6.8 : 4.8 + rand() * 6.6;
        }

        const bColor = buildingPalette[Math.floor(rand() * buildingPalette.length)];
        // Slight orthogonal urban grid alignment (0 or 90 deg with occasional angled avenue block)
        const rotY = rand() < 0.85 ? 0 : Math.PI * 0.25;

        addStruct(bx, GROUND_Y, bz, w, h, d, bColor, rotY);

        let topY = GROUND_Y + h;
        let topW = w;
        let topD = d;

        // Stepped Japanese setback upper tier on select mid/high-rises
        if (h > 6.8 && rand() < 0.44) {
          const tierW = w * (0.58 + rand() * 0.2);
          const tierD = d * (0.58 + rand() * 0.2);
          const tierH = 1.4 + rand() * 2.6;
          addStruct(bx, topY, bz, tierW, tierH, tierD, bColor, rotY);
          topY += tierH;
          topW = tierW;
          topD = tierD;
        }

        // Rooftop AC chiller units, elevator penthouses & elevated water-tank silhouettes
        if (rotY === 0 && rIdx < rings.length - 1 && rand() < 0.68) {
          const roofType = rand();
          const rCol = rooftopPalette[Math.floor(rand() * rooftopPalette.length)];
          if (roofType < 0.42) {
            // Twin rooftop HVAC condenser boxes
            const acW = Math.min(0.65, topW * 0.26);
            const acH = 0.38 + rand() * 0.28;
            addStruct(bx - acW * 0.8, topY, bz, acW, acH, acW * 1.3, rCol);
            addStruct(bx + acW * 0.8, topY, bz, acW, acH * 0.85, acW * 1.3, rCol);
          } else if (roofType < 0.78) {
            // Japanese elevated rooftop water tank + penthouse
            const tankS = Math.min(0.75, topW * 0.3);
            addStruct(bx - topW * 0.18, topY, bz + topD * 0.15, tankS * 0.55, 0.35, tankS * 0.55, rCol);
            addStruct(bx - topW * 0.18, topY + 0.32, bz + topD * 0.15, tankS, 0.68, tankS, 0x2f233b);
          } else {
            // Elevator bulkhead + slim antenna mast
            addStruct(bx, topY, bz, topW * 0.38, 0.62, topD * 0.38, rCol);
            addStruct(bx, topY + 0.62, bz, 0.08, 1.4 + rand() * 1.1, 0.08, 0x3b2842);
          }
        }

        // Red aviation warning beacon on tall horizon skyscrapers
        if (topY > 2.2 && rand() < 0.35) {
          addWin(bx, topY + 0.14, bz, 0.22, 0.22, 0.22, 0xff2644, 2.6);
        }

        // Subtle warm-amber & cyan emissive window clusters on orthogonal buildings facing inward
        if (rotY === 0 && rIdx <= 5 && rand() < 0.72) {
          const toOriginZ = -bz;
          const toOriginX = -bx;
          const faceZ = Math.abs(toOriginZ) >= Math.abs(toOriginX);
          const sign = faceZ ? Math.sign(toOriginZ || 1) : Math.sign(toOriginX || 1);

          const bands = Math.min(4, 1 + Math.floor(h / 2.6));
          for (let b = 0; b < bands; b++) {
            const wy = GROUND_Y + h - 0.85 - b * (1.15 + rand() * 0.65);
            if (wy < GROUND_Y + 1.4) break;

            const isCyan = rand() < 0.24;
            const wHex = isCyan
              ? cyanWindowHexes[Math.floor(rand() * cyanWindowHexes.length)]
              : warmWindowHexes[Math.floor(rand() * warmWindowHexes.length)];
            const boost = isCyan ? 1.55 : 1.45 + rand() * 0.65;

            if (faceZ) {
              const stripW = w * (0.28 + rand() * 0.42);
              const offsetX = (rand() - 0.5) * (w - stripW) * 0.7;
              addWin(bx + offsetX, wy, bz + sign * (d * 0.5 + 0.03), stripW, 0.16, 0.05, wHex, boost);
            } else {
              const stripD = d * (0.28 + rand() * 0.42);
              const offsetZ = (rand() - 0.5) * (d - stripD) * 0.7;
              addWin(bx + sign * (w * 0.5 + 0.03), wy, bz + offsetZ, 0.05, 0.16, stripD, wHex, boost);
            }
          }

          // Occasional vertical zakkyo signage strip on narrow commercial blocks
          if (w < 2.8 && h > 5.0 && rand() < 0.28) {
            const signHex = rand() < 0.45 ? 0x3ce8ff : 0xff7b38;
            const signH = Math.min(2.4, h * 0.36);
            addWin(
              bx + (w * 0.36),
              GROUND_Y + h - signH - 0.5,
              bz + Math.sign(-bz || 1) * (d * 0.5 + 0.04),
              0.18,
              signH,
              0.06,
              signHex,
              1.85
            );
          }
        }
      }
    });

    // 3. Elevated Japanese Expressway Overpasses (Shuto-style viaduct ribbons + piers)
    const overpassDeckHex = 0x261c34;
    const overpassRailHex = 0x382742;
    const overpassPierHex = 0x1b1428;

    // Viaduct A: East-West elevated expressway across z = -20
    const viaZ = -20.0;
    const viaY = -4.3;
    for (let x = -56; x <= 48; x += 6.5) {
      addStruct(x, viaY, viaZ, 6.65, 0.28, 1.85, overpassDeckHex);
      addStruct(x, viaY + 0.28, viaZ - 0.86, 6.65, 0.18, 0.12, overpassRailHex);
      addStruct(x, viaY + 0.28, viaZ + 0.86, 6.65, 0.18, 0.12, overpassRailHex);
      addStruct(x, GROUND_Y, viaZ, 0.52, viaY - GROUND_Y, 0.85, overpassPierHex);

      if (Math.abs(x) < 46 && rand() < 0.65) {
        const isTailLight = rand() < 0.35;
        addWin(
          x + (rand() - 0.5) * 2.4,
          viaY + 0.34,
          viaZ + (isTailLight ? -0.38 : 0.38),
          1.15,
          0.09,
          0.12,
          isTailLight ? 0xff3b3b : 0xffb347,
          2.0
        );
      }
    }

    // Viaduct B: North-South lower cross-overpass along x = 15 (staying outside r = 13 exclusion)
    const viaX = 15.0;
    const viaBY = -5.35;
    for (let z = -62; z <= -14; z += 6.5) {
      addStruct(viaX, viaBY, z, 1.65, 0.26, 6.65, overpassDeckHex);
      addStruct(viaX - 0.76, viaBY + 0.26, z, 0.11, 0.16, 6.65, overpassRailHex);
      addStruct(viaX + 0.76, viaBY + 0.26, z, 0.11, 0.16, 6.65, overpassRailHex);
      addStruct(viaX, GROUND_Y, z, 0.75, viaBY - GROUND_Y, 0.5, overpassPierHex);

      if (rand() < 0.55) {
        addWin(viaX - 0.32, viaBY + 0.32, z, 0.12, 0.08, 1.05, 0xffaa44, 1.8);
      }
    }

    // 4. Distant Minimalist Lattice Radio Tower (Tokyo Tower-inspired silhouette)
    const tx = -35.0;
    const tz = -42.0;
    const towerBaseY = GROUND_Y;
    const towerTotalH = 24.0;
    const tiers = 7;
    const vermilionTower = 0x8f2c2b;
    const whiteBandTower = 0x9c8688;

    const getSpread = (tNorm) => 3.35 * Math.pow(1.0 - tNorm * 0.86, 1.48);

    for (let t = 0; t < tiers; t++) {
      const t0 = t / tiers;
      const t1 = (t + 1) / tiers;
      const y0 = towerBaseY + t0 * (towerTotalH * 0.68);
      const y1 = towerBaseY + t1 * (towerTotalH * 0.68);
      const segH = y1 - y0;
      const s0 = getSpread(t0);
      const s1 = getSpread(t1);
      const sm = (s0 + s1) * 0.5;
      const slope = Math.atan2(s0 - s1, segH);
      const legThick = Math.max(0.14, 0.34 - t0 * 0.18);
      const bandCol = t % 2 === 0 ? vermilionTower : whiteBandTower;

      // 4 inward-curving corner lattice legs
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1]
      ].forEach(([sx, sz]) => {
        addStruct(
          tx + sx * sm,
          y0,
          tz + sz * sm,
          legThick,
          segH * 1.04,
          legThick,
          bandCol,
          0,
          sz * slope * 0.72,
          -sx * slope * 0.72
        );
      });

      // Horizontal lattice ring beams at top of each tier
      const ringW = s1 * 2 + legThick;
      const beamH = Math.max(0.12, 0.22 - t0 * 0.08);
      addStruct(tx, y1 - beamH * 0.5, tz - s1, ringW, beamH, beamH, bandCol);
      addStruct(tx, y1 - beamH * 0.5, tz + s1, ringW, beamH, beamH, bandCol);
      addStruct(tx - s1, y1 - beamH * 0.5, tz, beamH, beamH, ringW, bandCol);
      addStruct(tx + s1, y1 - beamH * 0.5, tz, beamH, beamH, ringW, bandCol);
    }

    // Iconic Lower Main Observatory Deck
    const mainDeckY = towerBaseY + towerTotalH * 0.31;
    addStruct(tx, mainDeckY, tz, 3.6, 0.72, 3.6, 0x2c1f35);
    addWin(tx, mainDeckY + 0.28, tz + 1.82, 2.9, 0.18, 0.08, 0xffb65c, 2.1);
    addWin(tx + 1.82, mainDeckY + 0.28, tz, 0.08, 0.18, 2.9, 0xffb65c, 2.1);

    // Upper Special Observatory Deck
    const topDeckY = towerBaseY + towerTotalH * 0.68;
    addStruct(tx, topDeckY, tz, 1.45, 0.56, 1.45, 0x33223a);
    addWin(tx, topDeckY + 0.2, tz + 0.75, 1.05, 0.15, 0.06, 0xffca7a, 2.2);

    // Stepped red-and-white broadcast antenna spire
    const spireBase = topDeckY + 0.56;
    const spireSegs = 5;
    const spireTotal = towerTotalH * 0.32;
    for (let k = 0; k < spireSegs; k++) {
      const sy = spireBase + (k / spireSegs) * spireTotal;
      const sh = spireTotal / spireSegs;
      const sw = Math.max(0.1, 0.42 * (1 - k * 0.17));
      addStruct(tx, sy, tz, sw, sh + 0.05, sw, k % 2 === 0 ? vermilionTower : whiteBandTower);
    }

    // Aviation warning beacons on Tokyo Tower peak & mid-spire
    const spireTipY = spireBase + spireTotal;
    addWin(tx, spireTipY + 0.12, tz, 0.32, 0.32, 0.32, 0xff2244, 3.4);
    addWin(tx, spireBase + spireTotal * 0.5, tz, 0.26, 0.26, 0.26, 0xff2244, 2.8);
    addWin(tx - 1.85, mainDeckY + 0.76, tz + 1.85, 0.22, 0.22, 0.22, 0xff2244, 2.4);
    addWin(tx + 1.85, mainDeckY + 0.76, tz + 1.85, 0.22, 0.22, 0.22, 0xff2244, 2.4);

    // --- Assemble Draw Call #1: All City Structures (1 InstancedMesh) ---
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    unitBox.translate(0, 0.5, 0);

    const structMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.18
    });
    const cityStructuresMesh = new THREE.InstancedMesh(unitBox, structMat, structs.length);
    cityStructuresMesh.castShadow = false;
    cityStructuresMesh.receiveShadow = false;

    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();

    for (let i = 0; i < structs.length; i++) {
      const item = structs[i];
      dummy.position.set(item.px, item.py, item.pz);
      dummy.rotation.set(item.rx, item.ry, item.rz);
      dummy.scale.set(item.sx, item.sy, item.sz);
      dummy.updateMatrix();
      cityStructuresMesh.setMatrixAt(i, dummy.matrix);
      tmpColor.setHex(item.hex);
      cityStructuresMesh.setColorAt(i, tmpColor);
    }
    cityStructuresMesh.instanceMatrix.needsUpdate = true;
    if (cityStructuresMesh.instanceColor) cityStructuresMesh.instanceColor.needsUpdate = true;
    targetScene.add(cityStructuresMesh);

    // --- Assemble Draw Call #2: Emissive Windows, Overpass Streaks & Beacons (1 InstancedMesh) ---
    const winBox = new THREE.BoxGeometry(1, 1, 1);
    winBox.translate(0, 0.5, 0);

    const winMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      fog: true
    });
    const cityWindowsMesh = new THREE.InstancedMesh(winBox, winMat, windows.length);

    for (let i = 0; i < windows.length; i++) {
      const item = windows[i];
      dummy.position.set(item.px, item.py, item.pz);
      dummy.rotation.set(0, item.ry, 0);
      dummy.scale.set(item.sx, item.sy, item.sz);
      dummy.updateMatrix();
      cityWindowsMesh.setMatrixAt(i, dummy.matrix);
      tmpColor.setHex(item.hex).multiplyScalar(item.boost);
      cityWindowsMesh.setColorAt(i, tmpColor);
    }
    cityWindowsMesh.instanceMatrix.needsUpdate = true;
    if (cityWindowsMesh.instanceColor) cityWindowsMesh.instanceColor.needsUpdate = true;
    targetScene.add(cityWindowsMesh);
  }

  // ---------------------------------------------------------------------------
  // 5. SCENE, RENDERER, DUSK LIGHTING & POST-PROCESSING
  // ---------------------------------------------------------------------------
  const scene = new THREE.Scene();
  // Matching Japanese twilight haze so distant blocks melt seamlessly into the horizon
  scene.fog = new THREE.FogExp2(0x2f162a, 0.0112);

  const width = container.clientWidth || 500;
  const height = container.clientHeight || 500;
  const initialPixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);

  const BASE_FOV = 40;
  const getResponsiveFov = (aspect) =>
    aspect < 1 ? Math.min(58, BASE_FOV / Math.pow(Math.max(aspect, 0.35), 0.44)) : BASE_FOV;

  const camera = new THREE.PerspectiveCamera(getResponsiveFov(width / height), width / height, 0.15, 260);
  camera.position.set(4.15, 2.68, 6.1);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isMobile,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setClearColor(0x0d0b1a, 1);
  renderer.setPixelRatio(initialPixelRatio);
  renderer.setSize(width, height);
  renderer.toneMapping = isMobile ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !isMobile;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  container.appendChild(renderer.domElement);

  // Subtle IBL reflections toned down so dusk directional lights lead the mood
  let envRT = null;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.46;
    roomEnv.dispose();
    pmrem.dispose();
  } catch (err) {
    console.warn('[mecha-hero] PMREM skipped:', err);
  }

  // Physically matched Japanese dusk lighting on the RX-78V Vanguard
  const hemiLight = new THREE.HemisphereLight(0x9a6488, 0x2c1422, 0.95);
  scene.add(hemiLight);

  // Warm sunset golden-apricot key light
  const keyLight = new THREE.DirectionalLight(0xffcda6, 2.35);
  keyLight.position.set(4.2, 6.8, 4.8);
  if (!isMobile) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    const d = 2.4;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d + 1.2;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
  }
  scene.add(keyLight);

  // Cool twilight indigo sky fill on shadowed armor facets
  const twilightFill = new THREE.DirectionalLight(0x5c6fe6, 0.72);
  twilightFill.position.set(3.5, 4.0, -3.5);
  scene.add(twilightFill);

  // Warm sunset vermilion/gold rim light from the low-hanging sun direction (boosted on mobile)
  const rimLight = new THREE.DirectionalLight(config.rimLightColor, isMobile ? 3.25 : 2.75);
  rimLight.position.set(-4.8, 3.2, -5.8);
  scene.add(rimLight);

  // Build Dusk Sky, Sunset Disc & Low-Poly Japanese Cityscape inside the same single scene
  const sunPosition = new THREE.Vector3(-25, 4.4, -58);
  buildDuskSkyAndSun(scene, sunPosition);
  buildJapaneseDuskCity(scene);

  const materials = createMaterials();
  const mechaRoot = buildMecha(materials);
  scene.add(mechaRoot);

  // Desktop-only lightweight single-pass 35mm Halation EffectComposer (pixelRatio <= 1.5)
  let composer = null;
  let halationPass = null;
  if (!isMobile) {
    const rtWidth = Math.max(1, Math.floor(width * initialPixelRatio));
    const rtHeight = Math.max(1, Math.floor(height * initialPixelRatio));
    const msaaTarget = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
      type: THREE.HalfFloatType,
      samples: 4
    });

    composer = new EffectComposer(renderer, msaaTarget);
    composer.setPixelRatio(initialPixelRatio);
    composer.setSize(width, height);

    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    halationPass = new ShaderPass(Halation35mmShader);
    halationPass.uniforms.uResolution.value.set(rtWidth, rtHeight);
    composer.addPass(halationPass);
  }

  // Scroll-Friendly OrbitControls
  const controls = new OrbitControls(camera, renderer.domElement);
  renderer.domElement.style.touchAction = 'pan-y';
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enableZoom = config.enableZoom;
  controls.enablePan = false;
  controls.autoRotate = config.autoRotate;
  controls.autoRotateSpeed = config.autoRotateSpeed;
  controls.minPolarAngle = Math.PI / 4;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.target.set(0, 1.92, 0);

  // ---------------------------------------------------------------------------
  // 6. ANIMATION & AUTO-PAUSE LIFECYCLE
  // ---------------------------------------------------------------------------
  function updatePose(time, dt) {
    const s = Math.min(1, dt * 5.5);
    const target = {
      rootY: -0.03,
      pelvisY: 1.72 + Math.sin(time * 1.8) * 0.012,
      pelvisRotY: 0,
      torsoRotX: Math.sin(time * 1.8) * 0.015,
      torsoRotY: 0,
      headRotY: Math.sin(time * 0.7) * 0.14,
      headRotX: 0.02,
      rShoulderX: -0.18,
      rShoulderZ: 0.08,
      rElbowX: -0.42,
      lShoulderX: -0.12,
      lShoulderZ: -0.12,
      lElbowX: -0.35,
      lHipX: -0.04,
      lHipZ: -0.07,
      lKneeX: 0.08,
      lFootX: 0,
      rHipX: -0.04,
      rHipZ: 0.07,
      rKneeX: 0.08,
      rFootX: 0,
      thrusterScale: 1.0 + Math.sin(time * 9.0) * 0.12
    };

    if (currentPose === 'combat') {
      target.pelvisY = 1.62 + Math.sin(time * 2.2) * 0.01;
      target.pelvisRotY = -0.28;
      target.torsoRotX = 0.08;
      target.torsoRotY = 0.34;
      target.headRotY = -0.12;
      target.rShoulderX = -1.32;
      target.rShoulderZ = 0.12;
      target.rElbowX = -0.22;
      target.lShoulderX = -0.78;
      target.lShoulderZ = -0.45;
      target.lElbowX = -0.95;
      target.lHipX = -0.28;
      target.lHipZ = -0.18;
      target.lKneeX = 0.42;
      target.rHipX = 0.22;
      target.rHipZ = 0.14;
      target.rKneeX = 0.25;
    } else if (currentPose === 'hover') {
      target.rootY = 0.35 + Math.sin(time * 2.4) * 0.07;
      target.torsoRotX = 0.16;
      target.headRotX = -0.12;
      target.rShoulderX = -0.45;
      target.rShoulderZ = 0.22;
      target.rElbowX = -0.55;
      target.lShoulderX = -0.35;
      target.lShoulderZ = -0.26;
      target.lElbowX = -0.65;
      target.lHipX = -0.22;
      target.lHipZ = -0.12;
      target.lKneeX = 0.52;
      target.lFootX = 0.38;
      target.rHipX = 0.16;
      target.rHipZ = 0.12;
      target.rKneeX = 0.34;
      target.rFootX = 0.42;
      target.thrusterScale = 1.48 + Math.sin(time * 16.0) * 0.22;
    }

    mechaRoot.position.y = THREE.MathUtils.lerp(mechaRoot.position.y, target.rootY, s);
    joints.pelvis.position.y = THREE.MathUtils.lerp(joints.pelvis.position.y, target.pelvisY, s);
    joints.pelvis.rotation.y = THREE.MathUtils.lerp(joints.pelvis.rotation.y, target.pelvisRotY, s);
    joints.torso.rotation.x = THREE.MathUtils.lerp(joints.torso.rotation.x, target.torsoRotX, s);
    joints.torso.rotation.y = THREE.MathUtils.lerp(joints.torso.rotation.y, target.torsoRotY, s);
    joints.head.rotation.y = THREE.MathUtils.lerp(joints.head.rotation.y, target.headRotY, s);
    joints.head.rotation.x = THREE.MathUtils.lerp(joints.head.rotation.x, target.headRotX, s);

    joints.rightShoulder.rotation.x = THREE.MathUtils.lerp(joints.rightShoulder.rotation.x, target.rShoulderX, s);
    joints.rightShoulder.rotation.z = THREE.MathUtils.lerp(joints.rightShoulder.rotation.z, target.rShoulderZ, s);
    joints.rightElbow.rotation.x = THREE.MathUtils.lerp(joints.rightElbow.rotation.x, target.rElbowX, s);
    joints.leftShoulder.rotation.x = THREE.MathUtils.lerp(joints.leftShoulder.rotation.x, target.lShoulderX, s);
    joints.leftShoulder.rotation.z = THREE.MathUtils.lerp(joints.leftShoulder.rotation.z, target.lShoulderZ, s);
    joints.leftElbow.rotation.x = THREE.MathUtils.lerp(joints.leftElbow.rotation.x, target.lElbowX, s);

    joints.leftHip.rotation.x = THREE.MathUtils.lerp(joints.leftHip.rotation.x, target.lHipX, s);
    joints.leftHip.rotation.z = THREE.MathUtils.lerp(joints.leftHip.rotation.z, target.lHipZ, s);
    joints.leftKnee.rotation.x = THREE.MathUtils.lerp(joints.leftKnee.rotation.x, target.lKneeX, s);
    joints.leftFoot.rotation.x = THREE.MathUtils.lerp(joints.leftFoot.rotation.x, target.lFootX, s);
    joints.rightHip.rotation.x = THREE.MathUtils.lerp(joints.rightHip.rotation.x, target.rHipX, s);
    joints.rightHip.rotation.z = THREE.MathUtils.lerp(joints.rightHip.rotation.z, target.rHipZ, s);
    joints.rightKnee.rotation.x = THREE.MathUtils.lerp(joints.rightKnee.rotation.x, target.rKneeX, s);
    joints.rightFoot.rotation.x = THREE.MathUtils.lerp(joints.rightFoot.rotation.x, target.rFootX, s);

    thrusterCones.forEach((c) => c.scale.set(1, target.thrusterScale, 1));

    if (Math.abs(explodeCurrent - explodeTarget) > 0.0005) {
      explodeCurrent = THREE.MathUtils.lerp(explodeCurrent, explodeTarget, Math.min(1, dt * 7));
      explodableParts.forEach((part) => {
        part.position.copy(part.userData.basePos).addScaledVector(part.userData.explodeVec, explodeCurrent);
      });
    }
  }

  function animate() {
    if (isDisposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    updatePose(clock.elapsedTime, dt);
    controls.update();
    if (composer) {
      composer.render(dt);
    } else {
      renderer.render(scene, camera);
    }
  }

  function updateRenderState() {
    if (isDisposed) return;
    const shouldRun = isInViewport && isTabVisible;

    if (shouldRun && !rafId) {
      clock.getDelta();
      animate();
      if (config.onRenderStateChange) config.onRenderStateChange(true);
    } else if (!shouldRun && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
      if (config.onRenderStateChange) config.onRenderStateChange(false);
    }
  }

  // Responsive container observer (pixelRatio strictly capped at 1.5)
  const resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const w = entry.contentRect.width;
      const h = entry.contentRect.height;
      if (w > 0 && h > 0) {
        const aspect = w / h;
        const pr = Math.min(window.devicePixelRatio || 1, 1.5);
        camera.aspect = aspect;
        camera.fov = getResponsiveFov(aspect);
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(pr);
        renderer.setSize(w, h);
        if (composer && halationPass) {
          composer.setPixelRatio(pr);
          composer.setSize(w, h);
          halationPass.uniforms.uResolution.value.set(
            Math.max(1, Math.floor(w * pr)),
            Math.max(1, Math.floor(h * pr))
          );
        }
      }
    }
  });
  resizeObserver.observe(container);

  // Auto-pause when scrolled off-screen
  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      isInViewport = entries[0].isIntersecting;
      updateRenderState();
    },
    { threshold: 0.05 }
  );
  intersectionObserver.observe(container);

  // Auto-pause when tab is hidden
  const onVisibilityChange = () => {
    isTabVisible = !document.hidden;
    updateRenderState();
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  // Start rendering
  updateRenderState();

  // ---------------------------------------------------------------------------
  // 7. PUBLIC CONTROLLER API
  // ---------------------------------------------------------------------------
  return {
    /** Switch pose: 'ready' | 'combat' | 'hover' */
    setPose(pose) {
      if (['ready', 'combat', 'hover'].includes(pose)) {
        currentPose = pose;
      }
    },

    /** Set exploded armor factor (0 = normal, 1 = fully exploded) */
    setExplode(amount) {
      explodeTarget = THREE.MathUtils.clamp(Number(amount) || 0, 0, 1);
    },

    /** Toggle turntable auto-rotation */
    setAutoRotate(enabled) {
      controls.autoRotate = Boolean(enabled);
    },

    /** Clean up WebGL context, post-processing targets, observers, and DOM canvas */
    destroy() {
      isDisposed = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      controls.dispose();

      if (composer) {
        composer.passes.forEach((pass) => {
          if (typeof pass.dispose === 'function') pass.dispose();
        });
        composer.renderTarget1?.dispose();
        composer.renderTarget2?.dispose();
        composer.copyPass?.dispose?.();
      }

      scene.traverse((obj) => {
        if (obj.isMesh || obj.isSprite) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      disposableTextures.forEach((t) => t.dispose());
      if (envRT) envRT.dispose();

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    }
  };
}
