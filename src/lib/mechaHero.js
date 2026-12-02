/**
 * ============================================================================
 * RX-78V VANGUARD — REUSABLE 3D HERO MODULE (OPSI A: OPTIMIZED EMBED)
 * ============================================================================
 * Kompatibel dengan:
 *   1. Vanilla HTML / GitHub Pages (cukup tambahkan importmap Three.js di <head>)
 *   2. Bundler modern (Vite / React / Next.js / Astro — cukup `npm install three`)
 *
 * Contoh Import Map untuk Vanilla HTML (taruh di <head>):
 *   <script type="importmap">
 *     {
 *       "imports": {
 *         "three": "https://unpkg.com/three@0.160.0/build/three.module.js",
 *         "three/addons/": "https://unpkg.com/three@0.160.0/examples/jsm/"
 *       }
 *     }
 *   </script>
 *
 * Cara Pakai:
 *   import { mountMechaHero } from './mecha-hero.js';
 *
 *   const mecha = mountMechaHero('#mecha-canvas-container', {
 *     initialPose: 'ready',        // 'ready' | 'combat' | 'hover'
 *     autoRotate: true,            // Putar pelan otomatis
 *     rimLightColor: 0x00e5ff,     // Sesuaikan dengan warna aksen website
 *     enableZoom: false,           // False agar scroll halaman tidak nyangkut
 *     onRenderStateChange: (active) => {
 *       console.log('3D Engine:', active ? 'ACTIVE' : 'PAUSED');
 *     }
 *   });
 *
 *   // Kontrol dari UI website (opsional):
 *   mecha.setPose('combat');       // 'ready' | 'combat' | 'hover'
 *   mecha.setExplode(0.75);        // 0.0 (normal) s/d 1.0 (exploded armor)
 *   mecha.setAutoRotate(false);
 *   mecha.destroy();               // Cleanup (penting untuk React useEffect)
 * ============================================================================
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Mounts the procedural RX-78V Vanguard 3D Mecha into a target DOM container.
 * @param {string | HTMLElement} containerOrSelector - CSS selector or DOM element
 * @param {Object} [options] - Configuration options
 * @param {'ready'|'combat'|'hover'} [options.initialPose='ready'] - Initial mecha pose
 * @param {boolean} [options.autoRotate=true] - Enable gentle turntable orbit
 * @param {number} [options.autoRotateSpeed=1.1] - Orbit auto-rotation speed
 * @param {boolean} [options.enableZoom=false] - Allow mouse wheel zoom (keep false for scrollable pages)
 * @param {number} [options.rimLightColor=0x00e5ff] - Hex color for the rim light accent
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
    rimLightColor: options.rimLightColor ?? 0x00e5ff,
    onRenderStateChange: options.onRenderStateChange ?? null
  };

  // Detect mobile to scale down shadow map, textures, and bevel segments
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
    mesh.castShadow = true;
    mesh.receiveShadow = !isMobile;
    parent.add(mesh);
    if (explodeDir) {
      registerExplodable(mesh, new THREE.Vector3(...explodeDir), explodeDist);
    }
    return mesh;
  }

  function createMaterials() {
    const whiteMap = createArmorTexture('#e5e7eb', 1.2);
    const slateMap = createArmorTexture('#9aa3b2', 1.0);
    const navyMap = createArmorTexture('#1e3a63', 0.85);
    const redMap = createArmorTexture('#a32229', 0.85);
    const stencilL = createShoulderStencilTexture('RX-78V', '01');
    const stencilR = createShoulderStencilTexture('V-TYPE', '01');

    const ArmorMat = isMobile ? THREE.MeshStandardMaterial : THREE.MeshPhysicalMaterial;
    const coat = isMobile ? {} : { clearcoat: 0.28, clearcoatRoughness: 0.28 };

    return {
      armorWhite: new ArmorMat({ color: 0xffffff, map: whiteMap, roughness: 0.42, metalness: 0.08, ...coat }),
      armorSlate: new ArmorMat({ color: 0xffffff, map: slateMap, roughness: 0.46, metalness: 0.16, ...coat }),
      armorNavy: new ArmorMat({ color: 0xffffff, map: navyMap, roughness: 0.38, metalness: 0.18, ...coat }),
      armorRed: new ArmorMat({ color: 0xffffff, map: redMap, roughness: 0.38, metalness: 0.14, ...coat }),
      armorGold: new ArmorMat({ color: 0xd4a038, roughness: 0.26, metalness: 0.82, ...coat }),
      shoulderStencilLeft: new ArmorMat({ color: 0xffffff, map: stencilL, roughness: 0.42, metalness: 0.08, ...coat }),
      shoulderStencilRight: new ArmorMat({ color: 0xffffff, map: stencilR, roughness: 0.42, metalness: 0.08, ...coat }),
      gunmetal: new THREE.MeshStandardMaterial({ color: 0x2a303b, metalness: 0.86, roughness: 0.36 }),
      darkTitanium: new THREE.MeshStandardMaterial({ color: 0x353c48, metalness: 0.88, roughness: 0.28 }),
      chrome: new THREE.MeshStandardMaterial({ color: 0xc8d0dc, metalness: 0.96, roughness: 0.14 }),
      sensorCyan: new THREE.MeshStandardMaterial({
        color: 0x00e5ff,
        emissive: 0x00e5ff,
        emissiveIntensity: 2.2,
        roughness: 0.15
      }),
      thrusterGlow: new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x38bdf8,
        emissiveIntensity: 2.6,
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
    bladeL.castShadow = true;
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
  // 4. SCENE, RENDERER & LIGHTING (TRANSPARENT BACKGROUND)
  // ---------------------------------------------------------------------------
  const scene = new THREE.Scene();
  const width = container.clientWidth || 500;
  const height = container.clientHeight || 500;

  const BASE_FOV = 40;
  const getResponsiveFov = (aspect) =>
    aspect < 1 ? Math.min(58, BASE_FOV / Math.pow(Math.max(aspect, 0.35), 0.44)) : BASE_FOV;

  const camera = new THREE.PerspectiveCamera(getResponsiveFov(width / height), width / height, 0.1, 50);
  camera.position.set(4.15, 2.68, 6.1);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isMobile,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  container.appendChild(renderer.domElement);

  // Studio IBL Reflections
  let envRT = null;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.82;
    roomEnv.dispose();
    pmrem.dispose();
  } catch (err) {
    console.warn('[mecha-hero] PMREM skipped:', err);
  }

  // Three-Point Lighting
  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.55);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff8f0, 2.6);
  keyLight.position.set(5, 8, 5);
  keyLight.castShadow = true;
  const shadowRes = isMobile ? 512 : 1024;
  keyLight.shadow.mapSize.set(shadowRes, shadowRes);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 18;
  const d = 2.6;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d + 1.2;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(config.rimLightColor, 2.2);
  rimLight.position.set(-4.5, 4.8, -4.2);
  scene.add(rimLight);

  // Invisible Shadow Catcher Plane
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 8),
    new THREE.ShadowMaterial({ opacity: 0.42 })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0;
  shadowPlane.receiveShadow = true;
  scene.add(shadowPlane);

  const materials = createMaterials();
  const mechaRoot = buildMecha(materials);
  scene.add(mechaRoot);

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
  // 5. ANIMATION & AUTO-PAUSE LIFECYCLE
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
    renderer.render(scene, camera);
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

  // Responsive container observer
  const resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const w = entry.contentRect.width;
      const h = entry.contentRect.height;
      if (w > 0 && h > 0) {
        const aspect = w / h;
        camera.aspect = aspect;
        camera.fov = getResponsiveFov(aspect);
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        renderer.setSize(w, h);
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
  // 6. PUBLIC CONTROLLER API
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

    /** Clean up WebGL context, observers, and DOM canvas */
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

      scene.traverse((obj) => {
        if (obj.isMesh) {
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