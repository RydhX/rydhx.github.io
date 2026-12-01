import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { getScrollVelocity } from '../lib/lenis';

export default function TopographicCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let cleanupWebGL: (() => void) | null = null;

    const initWebGL = () => {
      if (disposed || !container) return;

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x0e0e0e, 0.048);

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
      camera.position.set(0, -10.2, 7.6);
      camera.lookAt(0, 1.4, 0);

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height);
      renderer.setClearColor(0x0e0e0e, 0);
      renderer.domElement.style.opacity = '0';
      renderer.domElement.style.transition = 'opacity 450ms ease-out';
      container.appendChild(renderer.domElement);

      const segX = 72;
      const segY = 50;
      const geometry = new THREE.PlaneGeometry(30, 21, segX, segY);

      const posAttr = geometry.attributes.position as THREE.BufferAttribute;
      const vertexCount = posAttr.count;
      const baseXY = new Float32Array(vertexCount * 2);
      const colors = new Float32Array(vertexCount * 3);

      for (let i = 0; i < vertexCount; i++) {
        baseXY[i * 2] = posAttr.getX(i);
        baseXY[i * 2 + 1] = posAttr.getY(i);
      }

      const colorAttr = new THREE.BufferAttribute(colors, 3);
      geometry.setAttribute('color', colorAttr);

      // Solid dark occlusion surface slightly offset below wireframe so rear lines hide cleanly like a true DEM
      const occlusionMat = new THREE.MeshBasicMaterial({
        color: 0x0e0e0e,
        polygonOffset: true,
        polygonOffsetFactor: 1.5,
        polygonOffsetUnits: 1.5,
        transparent: true,
        opacity: 0.94,
      });
      const occlusionMesh = new THREE.Mesh(geometry, occlusionMat);

      const wireframeMat = new THREE.MeshBasicMaterial({
        wireframe: true,
        vertexColors: true,
        transparent: true,
        opacity: 0.82,
      });
      const wireframeMesh = new THREE.Mesh(geometry, wireframeMat);

      // Sparse Signal Pulse (#FF1675) survey nodes on highest DEM ridge peaks
      const sampleIndices: number[] = [];
      const cols = segX + 1;
      const rows = segY + 1;
      for (let ry = 3; ry < rows - 3; ry += 5) {
        for (let cx = 4; cx < cols - 3; cx += 6) {
          const idx = ry * cols + cx;
          if (baseXY[idx * 2] > -6.5) {
            sampleIndices.push(idx);
          }
        }
      }
      const peakPositions = new Float32Array(sampleIndices.length * 3);
      const peakColors = new Float32Array(sampleIndices.length * 3);
      const peakGeometry = new THREE.BufferGeometry();
      peakGeometry.setAttribute('position', new THREE.BufferAttribute(peakPositions, 3));
      peakGeometry.setAttribute('color', new THREE.BufferAttribute(peakColors, 3));
      const peakMat = new THREE.PointsMaterial({
        size: 4,
        sizeAttenuation: false,
        vertexColors: true,
        transparent: true,
        opacity: 0.92,
      });
      const peakPoints = new THREE.Points(peakGeometry, peakMat);

      const terrainGroup = new THREE.Group();
      terrainGroup.add(occlusionMesh);
      terrainGroup.add(wireframeMesh);
      terrainGroup.add(peakPoints);
      terrainGroup.position.set(1.2, 0.4, -0.8);
      scene.add(terrainGroup);

      // Base charcoal (#2c2c2c), sparse Acid Volt (#B8F200), and Signal Pulse (#FF1675) crest nodes
      const baseR = 0.19;
      const baseG = 0.19;
      const baseB = 0.18;
      const voltR = 184 / 255;
      const voltG = 242 / 255;
      const voltB = 0;
      const pulseR = 1;
      const pulseG = 22 / 255;
      const pulseB = 117 / 255;

      const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
      let scrollProgress = 0;
      let velocity = 0;
      let flowOffset = 0;
      let isVisible = true;
      let rafId = 0;
      let revealed = false;

      const computeElevation = (x: number, y: number, t: number) => {
        const flowY = y + scrollProgress * 3.4 + flowOffset;
        const ridgeA = Math.sin(x * 0.31 + t * 0.32) * Math.cos(flowY * 0.29 - t * 0.18) * 1.45;
        const ridgeB = Math.sin((x * 0.62 - flowY * 0.48) + t * 0.24) * 0.68;
        const detail = Math.cos(x * 1.15 + flowY * 0.95 - t * 0.4) * 0.22;

        // Subtle cursor ripple in terrain space
        const dx = x - pointer.x * 7.5;
        const dy = y - pointer.y * 5.0;
        const distSq = dx * dx + dy * dy;
        const cursorLift = Math.exp(-distSq * 0.11) * 0.72;

        // Architectural basin falloff near left headline zone for clean legibility
        const edgeMask = THREE.MathUtils.clamp((x + 11.5) / 14.0, 0.38, 1.08);
        return (ridgeA + ridgeB + detail) * edgeMask + cursorLift;
      };

      const posArr = posAttr.array as Float32Array;
      const pPos = peakGeometry.attributes.position as THREE.BufferAttribute;
      const pCol = peakGeometry.attributes.color as THREE.BufferAttribute;

      const updateTerrain = (timeSec: number) => {
        for (let i = 0; i < vertexCount; i++) {
          const x = baseXY[i * 2];
          const y = baseXY[i * 2 + 1];
          const z = computeElevation(x, y, timeSec);
          const i3 = i * 3;
          posArr[i3 + 2] = z;

          // Sparse Acid Volt peak highlights only on sharp ridge crests
          const peakRatio = THREE.MathUtils.smoothstep(z, 1.28, 2.05);
          const contourBand = Math.abs(Math.sin(z * 4.2)) > 0.92 && z > 0.85 ? 0.45 : 0;
          const mix = Math.min(1, peakRatio * 0.95 + contourBand * peakRatio);

          colors[i3] = baseR + (voltR - baseR) * mix;
          colors[i3 + 1] = baseG + (voltG - baseG) * mix;
          colors[i3 + 2] = baseB + (voltB - baseB) * mix;
        }

        for (let s = 0; s < sampleIndices.length; s++) {
          const vIdx = sampleIndices[s];
          const x = baseXY[vIdx * 2];
          const y = baseXY[vIdx * 2 + 1];
          const z = posArr[vIdx * 3 + 2];
          const strength = THREE.MathUtils.smoothstep(z, 1.22, 1.85);
          const s3 = s * 3;

          // Sink inactive nodes beneath the occlusion mesh so only high crests show Signal Pulse dots
          peakPositions[s3] = x;
          peakPositions[s3 + 1] = y;
          peakPositions[s3 + 2] = strength > 0.05 ? z + 0.07 : z - 0.8;

          peakColors[s3] = 0.06 + (pulseR - 0.06) * strength;
          peakColors[s3 + 1] = 0.06 + (pulseG - 0.06) * strength;
          peakColors[s3 + 2] = 0.06 + (pulseB - 0.06) * strength;
        }

        posAttr.needsUpdate = true;
        colorAttr.needsUpdate = true;
        pPos.needsUpdate = true;
        pCol.needsUpdate = true;
      };

      const onMouseMove = (e: MouseEvent) => {
        if (!isVisible) return;
        pointer.targetX = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.targetY = -((e.clientY / window.innerHeight) * 2 - 1);
      };

      const onScroll = () => {
        if (!isVisible) return;
        scrollProgress = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1.5);
      };

      const onResize = () => {
        if (!container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(w, h);
      };

      let elapsed = 0;
      let lastTick = performance.now();

      const stopLoop = () => {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      };

      const animate = (now: number) => {
        if (!isVisible || disposed || document.hidden) {
          rafId = 0;
          return;
        }
        rafId = window.requestAnimationFrame(animate);

        const dt = Math.min(0.1, Math.max(0, (now - lastTick) * 0.001));
        lastTick = now;
        elapsed += dt;

        pointer.x += (pointer.targetX - pointer.x) * 0.055;
        pointer.y += (pointer.targetY - pointer.y) * 0.055;

        // Lenis velocity (px/frame) → smoothed kinetic energy for the camera rig
        const rawVel = gsap.utils.clamp(-80, 80, getScrollVelocity());
        velocity += (rawVel - velocity) * 0.08;
        const energy = Math.min(Math.abs(velocity) / 40, 1);
        flowOffset += velocity * 0.0016;

        updateTerrain(elapsed);

        // Leaving the hero: terrain pitches forward, camera dives & rolls with velocity
        const exit = THREE.MathUtils.smoothstep(scrollProgress, 0, 1.2);
        terrainGroup.rotation.z = -0.14 + pointer.x * 0.045 + velocity * 0.0024;
        terrainGroup.rotation.x = pointer.y * 0.035 - exit * 0.32;

        const nextFov = 42 + exit * 9 + energy * 7;
        if (Math.abs(nextFov - camera.fov) > 0.01) {
          camera.fov = nextFov;
          camera.updateProjectionMatrix();
        }
        camera.position.x = pointer.x * 0.55 + velocity * 0.012;
        camera.position.y = -10.2 + exit * 2.6;
        camera.position.z = 7.6 - exit * 2.4 - energy * 0.6;
        camera.lookAt(0, 1.4 + exit * 1.6, 0);
        // Banking roll proportional to scroll speed
        camera.rotateZ(gsap.utils.clamp(-0.09, 0.09, velocity * -0.0022));

        renderer.render(scene, camera);
        if (!revealed) {
          revealed = true;
          renderer.domElement.style.opacity = '1';
        }
      };

      const startLoop = () => {
        if (!rafId && isVisible && !disposed && !document.hidden) {
          lastTick = performance.now();
          scrollProgress = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1.5);
          rafId = window.requestAnimationFrame(animate);
        }
      };

      const onVisibilityChange = () => {
        if (document.hidden) {
          stopLoop();
        } else {
          startLoop();
        }
      };

      const observer = new IntersectionObserver(
        ([entry]) => {
          isVisible = entry.isIntersecting;
          if (isVisible) {
            startLoop();
          } else {
            stopLoop();
          }
        },
        { threshold: 0 }
      );
      observer.observe(container);

      window.addEventListener('mousemove', onMouseMove, { passive: true });
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onResize);
      document.addEventListener('visibilitychange', onVisibilityChange);

      startLoop();

      cleanupWebGL = () => {
        stopLoop();
        observer.disconnect();
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        geometry.dispose();
        peakGeometry.dispose();
        occlusionMat.dispose();
        wireframeMat.dispose();
        peakMat.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    };

    // Defer WebGL initialization ~180ms so Preloader paints & animates smoothly at 60fps first
    let idleId: number | null = null;
    const timerId = window.setTimeout(() => {
      if ('requestIdleCallback' in window) {
        idleId = window.requestIdleCallback(initWebGL, { timeout: 100 });
      } else {
        initWebGL();
      }
    }, 180);

    return () => {
      disposed = true;
      window.clearTimeout(timerId);
      if (idleId !== null && 'cancelIdleCallback' in window) {
        window.cancelIdleCallback(idleId);
      }
      cleanupWebGL?.();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    />
  );
}
