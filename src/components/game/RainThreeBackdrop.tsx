import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';

export interface RainThreeBackdropHandle {
  pulseCloudAt: (xPercent: number) => void;
  spawnWordSplashAt: (xPercent: number, yPercent: number) => void;
  spawnLakeImpactAt: (xPercent: number) => void;
}

interface RainThreeBackdropProps {
  wave: number;
  isPaused: boolean;
}

interface CloudActor {
  group: THREE.Group;
  material: THREE.MeshStandardMaterial;
  baseScale: number;
  driftSpeed: number;
  phase: number;
  flash: number;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  r: number;
  g: number;
  b: number;
}

interface LakeRipple {
  wx: number;
  wy: number;
  age: number;
  maxAge: number;
}

const RAIN_STREAK_COUNT = 320;
const MAX_PARTICLES = 260;

function createGlowParticleTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.4, 'rgba(165, 243, 252, 0.85)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export const RainThreeBackdrop = forwardRef<RainThreeBackdropHandle, RainThreeBackdropProps>(
  ({ wave, isPaused }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const waveRef = useRef(wave);
    const pausedRef = useRef(isPaused);

    useEffect(() => {
      waveRef.current = wave;
    }, [wave]);

    useEffect(() => {
      pausedRef.current = isPaused;
    }, [isPaused]);

    // Simulation bridges for imperative calls without triggering React re-renders
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const cloudsRef = useRef<CloudActor[]>([]);
    const flashLightRef = useRef<THREE.PointLight | null>(null);
    const flashDecayRef = useRef(0);
    const popLightRef = useRef<THREE.PointLight | null>(null);
    const popDecayRef = useRef(0);
    const particlesRef = useRef<ParticleSlot[]>([]);
    const ripplesRef = useRef<LakeRipple[]>([]);

    const percentToWorld = (xPct: number, yPct: number, z = 0): { x: number; y: number } => {
      const cam = cameraRef.current;
      if (!cam) {
        return { x: ((xPct / 100) * 2 - 1) * 14, y: (1 - (yPct / 100) * 2) * 6 };
      }
      const dist = cam.position.z - z;
      const halfH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * dist;
      const halfW = halfH * cam.aspect;
      return {
        x: ((xPct / 100) * 2 - 1) * halfW,
        y: (1 - (yPct / 100) * 2) * halfH,
      };
    };

    const emitParticles = (
      wx: number,
      wy: number,
      wz: number,
      count: number,
      mode: 'pop' | 'splash'
    ) => {
      const pool = particlesRef.current;
      let spawned = 0;

      for (let i = 0; i < pool.length && spawned < count; i++) {
        const slot = pool[i]!;
        if (slot.active) continue;

        slot.active = true;
        slot.x = wx + (Math.random() - 0.5) * 0.4;
        slot.y = wy + (Math.random() - 0.5) * 0.3;
        slot.z = wz + (Math.random() - 0.5) * 0.6;
        slot.age = 0;
        slot.life = mode === 'pop' ? 0.55 + Math.random() * 0.3 : 0.65 + Math.random() * 0.3;

        if (mode === 'pop') {
          const angle = Math.random() * Math.PI * 2;
          const speed = 2.8 + Math.random() * 4.5;
          slot.vx = Math.cos(angle) * speed;
          slot.vy = Math.sin(angle) * speed + 1.2;
          slot.vz = (Math.random() - 0.5) * 2.5;
          const isSparkle = Math.random() > 0.65;
          slot.r = isSparkle ? 1.0 : 0.45;
          slot.g = isSparkle ? 0.92 : 0.92;
          slot.b = isSparkle ? 0.55 : 1.0;
        } else {
          // Upward water droplet splash from lake surface
          slot.vx = (Math.random() - 0.5) * 3.8;
          slot.vy = 3.2 + Math.random() * 4.2;
          slot.vz = (Math.random() - 0.5) * 2.0;
          slot.r = 0.55;
          slot.g = 0.9;
          slot.b = 1.0;
        }
        spawned += 1;
      }
    };

    useImperativeHandle(ref, () => ({
      pulseCloudAt: (xPercent: number) => {
        const pos = percentToWorld(xPercent, 14, 0.5);
        if (flashLightRef.current) {
          flashLightRef.current.position.set(pos.x, 4.3, 1.0);
          flashLightRef.current.intensity = 5.5;
          flashDecayRef.current = 1.0;
        }
        // Highlight nearest cloud
        let nearest: CloudActor | null = null;
        let minDist = Infinity;
        for (const c of cloudsRef.current) {
          const d = Math.abs(c.group.position.x - pos.x);
          if (d < minDist) {
            minDist = d;
            nearest = c;
          }
        }
        if (nearest) {
          nearest.flash = 1.0;
        }
      },

      spawnWordSplashAt: (xPercent: number, yPercent: number) => {
        const pos = percentToWorld(xPercent, yPercent, 0.5);
        emitParticles(pos.x, pos.y, 0.6, 28, 'pop');
        if (popLightRef.current) {
          popLightRef.current.position.set(pos.x, pos.y, 1.5);
          popLightRef.current.intensity = 4.2;
          popDecayRef.current = 1.0;
        }
      },

      spawnLakeImpactAt: (xPercent: number) => {
        const pos = percentToWorld(xPercent, 85, 0);
        emitParticles(pos.x, -4.3, 0.4, 26, 'splash');
        ripplesRef.current.push({
          wx: pos.x,
          wy: 0.4, // relative center on lake plane
          age: 0,
          maxAge: 1.4,
        });
        if (ripplesRef.current.length > 6) {
          ripplesRef.current.shift();
        }
      },
    }));

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
        });
      } catch {
        // Fallback smoothly if WebGL is unavailable in headless browser environment
        return;
      }

      const initW = Math.max(1, container.clientWidth);
      const initH = Math.max(1, container.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(initW, initH);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x0b1d3a, 0.022);

      const camera = new THREE.PerspectiveCamera(48, initW / initH, 0.1, 100);
      camera.position.set(0, 0, 14);
      camera.lookAt(0, 0, 0);
      cameraRef.current = camera;

      // Atmospheric Lighting
      const ambient = new THREE.AmbientLight(0x7dd3fc, 0.85);
      scene.add(ambient);

      const moonDir = new THREE.DirectionalLight(0xbae6fd, 1.25);
      moonDir.position.set(4, 9, 6);
      scene.add(moonDir);

      const cloudFlashLight = new THREE.PointLight(0x67e8f9, 0, 18, 1.5);
      scene.add(cloudFlashLight);
      flashLightRef.current = cloudFlashLight;

      const popLight = new THREE.PointLight(0xfde047, 0, 10, 1.6);
      scene.add(popLight);
      popLightRef.current = popLight;

      // ==========================================
      // 1. LAYERED 3D CLOUDS (Volumetric / Stylized)
      // ==========================================
      const cloudPuffGeom = new THREE.IcosahedronGeometry(1, 1);
      const cloudConfigs = [
        { x: -12, y: 4.9, z: -2.2, scale: 1.35, drift: 0.28, color: 0x334e73 },
        { x: -5, y: 5.2, z: -0.4, scale: 1.5, drift: 0.36, color: 0x3d5c86 },
        { x: 3, y: 4.8, z: -1.6, scale: 1.4, drift: 0.31, color: 0x355178 },
        { x: 11, y: 5.1, z: 0.6, scale: 1.25, drift: 0.42, color: 0x456896 },
        { x: -16, y: 5.3, z: -3.2, scale: 1.6, drift: 0.22, color: 0x2a4263 },
        { x: 16, y: 4.9, z: -2.5, scale: 1.3, drift: 0.25, color: 0x2f496e },
      ];

      const clouds: CloudActor[] = cloudConfigs.map((cfg, idx) => {
        const group = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({
          color: cfg.color,
          emissive: 0x0f2744,
          emissiveIntensity: 0.35,
          roughness: 0.88,
          metalness: 0.04,
          flatShading: true,
        });

        const puffs = [
          { px: 0, py: 0.15, pz: 0, s: 1.15 },
          { px: -1.1, py: -0.1, pz: 0.15, s: 0.85 },
          { px: 1.1, py: -0.05, pz: -0.1, s: 0.92 },
          { px: -0.5, py: 0.4, pz: 0.2, s: 0.78 },
          { px: 0.55, py: 0.38, pz: -0.15, s: 0.82 },
        ];
        for (const p of puffs) {
          const m = new THREE.Mesh(cloudPuffGeom, mat);
          m.position.set(p.px, p.py, p.pz);
          m.scale.set(p.s * 1.15, p.s * 0.72, p.s * 0.85);
          group.add(m);
        }

        group.position.set(cfg.x, cfg.y, cfg.z);
        group.scale.setScalar(cfg.scale);
        scene.add(group);

        return {
          group,
          material: mat,
          baseScale: cfg.scale,
          driftSpeed: cfg.drift,
          phase: idx * 1.3,
          flash: 0,
        };
      });
      cloudsRef.current = clouds;

      // ==========================================
      // 2. 3D AMBIENT RAIN STREAKS
      // ==========================================
      const rainPositions = new Float32Array(RAIN_STREAK_COUNT * 2 * 3);
      const rainSpeeds = new Float32Array(RAIN_STREAK_COUNT);
      const rainLengths = new Float32Array(RAIN_STREAK_COUNT);

      const resetStreak = (idx: number, randomY = false) => {
        const x = (Math.random() - 0.5) * 38;
        const y = randomY ? (Math.random() - 0.5) * 14 : 6.2 + Math.random() * 2.0;
        const z = -4.5 + Math.random() * 7.5; // spans behind & in front of clouds
        const len = 0.45 + Math.random() * 0.45;
        rainSpeeds[idx] = 10 + Math.random() * 7;
        rainLengths[idx] = len;

        const base = idx * 6;
        rainPositions[base] = x;
        rainPositions[base + 1] = y;
        rainPositions[base + 2] = z;
        rainPositions[base + 3] = x + 0.09; // gentle wind tilt
        rainPositions[base + 4] = y + len;
        rainPositions[base + 5] = z;
      };

      for (let i = 0; i < RAIN_STREAK_COUNT; i++) {
        resetStreak(i, true);
      }

      const rainGeom = new THREE.BufferGeometry();
      rainGeom.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
      const rainMat = new THREE.LineBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.34,
      });
      const rainLines = new THREE.LineSegments(rainGeom, rainMat);
      scene.add(rainLines);

      // ==========================================
      // 3. 3D ANIMATED LAKE WATER SURFACE
      // ==========================================
      const lakeGeom = new THREE.PlaneGeometry(44, 10, 48, 16);
      const lakePosAttr = lakeGeom.attributes.position as THREE.BufferAttribute;
      const lakeBaseZ = new Float32Array(lakePosAttr.count);
      for (let i = 0; i < lakePosAttr.count; i++) {
        lakeBaseZ[i] = lakePosAttr.getZ(i);
      }

      const lakeMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        emissive: 0x0c4a6e,
        emissiveIntensity: 0.45,
        roughness: 0.22,
        metalness: 0.68,
        transparent: true,
        opacity: 0.86,
        flatShading: true,
      });
      const lakeMesh = new THREE.Mesh(lakeGeom, lakeMat);
      lakeMesh.rotation.x = -Math.PI / 2.3;
      lakeMesh.position.set(0, -4.85, -0.8);
      scene.add(lakeMesh);

      // ==========================================
      // 4. 3D PARTICLE POOL (Word Pop & Lake Splash)
      // ==========================================
      const particleSlots: ParticleSlot[] = Array.from({ length: MAX_PARTICLES }, () => ({
        active: false,
        x: 0,
        y: -99,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        life: 0.6,
        r: 0.5,
        g: 0.9,
        b: 1.0,
      }));
      particlesRef.current = particleSlots;

      const pPosArr = new Float32Array(MAX_PARTICLES * 3);
      const pColArr = new Float32Array(MAX_PARTICLES * 3);
      for (let i = 0; i < MAX_PARTICLES; i++) {
        pPosArr[i * 3 + 1] = -99;
      }

      const particleGeom = new THREE.BufferGeometry();
      particleGeom.setAttribute('position', new THREE.BufferAttribute(pPosArr, 3));
      particleGeom.setAttribute('color', new THREE.BufferAttribute(pColArr, 3));

      const particleTex = createGlowParticleTexture();
      const particleMat = new THREE.PointsMaterial({
        size: 0.42,
        map: particleTex ?? undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const particlePoints = new THREE.Points(particleGeom, particleMat);
      scene.add(particlePoints);

      // Resize Handling
      const handleResize = () => {
        if (!container) return;
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };

      const resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);

      // Animation Loop
      let rafId = 0;
      let prevTime = performance.now();
      let elapsed = 0;

      const animate = (now: number) => {
        const dt = Math.min(0.05, Math.max(0, (now - prevTime) / 1000));
        prevTime = now;

        if (!pausedRef.current) {
          elapsed += dt;

          // Update Clouds (parallax drift, organic breathing, lightning flash decay)
          const wrapLimit = Math.max(18, camera.aspect * 8.5 + 4);
          for (const c of clouds) {
            c.group.position.x += c.driftSpeed * dt;
            if (c.group.position.x > wrapLimit) {
              c.group.position.x = -wrapLimit;
            }
            const breathe = 1 + 0.045 * Math.sin(elapsed * 0.85 + c.phase);
            c.group.scale.setScalar(c.baseScale * breathe);

            if (c.flash > 0) {
              c.flash = Math.max(0, c.flash - dt * 3.2);
              c.material.emissive.setHex(c.flash > 0.1 ? 0x38bdf8 : 0x0f2744);
              c.material.emissiveIntensity = 0.35 + c.flash * 1.1;
            }
          }

          if (flashDecayRef.current > 0) {
            flashDecayRef.current = Math.max(0, flashDecayRef.current - dt * 3.5);
            cloudFlashLight.intensity = 5.5 * flashDecayRef.current;
          }
          if (popDecayRef.current > 0) {
            popDecayRef.current = Math.max(0, popDecayRef.current - dt * 4.2);
            popLight.intensity = 4.2 * popDecayRef.current;
          }

          // Update Ambient 3D Rain Streaks
          const rainSpeedFactor = 1 + (waveRef.current - 1) * 0.12;
          const posAttr = rainGeom.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < RAIN_STREAK_COUNT; i++) {
            const base = i * 6;
            const dy = rainSpeeds[i]! * rainSpeedFactor * dt;
            const dx = -dy * 0.13; // gentle wind slant
            const newY = rainPositions[base + 1]! - dy;
            const newX = rainPositions[base]! + dx;

            if (newY < -5.2) {
              resetStreak(i, false);
            } else {
              const len = rainLengths[i]!;
              rainPositions[base] = newX;
              rainPositions[base + 1] = newY;
              rainPositions[base + 3] = newX + 0.09;
              rainPositions[base + 4] = newY + len;
            }
          }
          posAttr.needsUpdate = true;

          // Update Lake Ripples & Ambient Surface Waves
          const activeRipples = ripplesRef.current;
          for (let rIdx = activeRipples.length - 1; rIdx >= 0; rIdx--) {
            const r = activeRipples[rIdx]!;
            r.age += dt;
            if (r.age >= r.maxAge) {
              activeRipples.splice(rIdx, 1);
            }
          }

          for (let i = 0; i < lakePosAttr.count; i++) {
            const vx = lakePosAttr.getX(i);
            const vy = lakePosAttr.getY(i);
            let hOffset =
              Math.sin(vx * 0.45 + elapsed * 2.1) * 0.12 +
              Math.cos(vy * 0.6 + elapsed * 1.7) * 0.09;

            for (const r of activeRipples) {
              const dx = vx - r.wx;
              const dy = vy - r.wy;
              const dist = Math.sqrt(dx * dx + dy * dy);
              const waveFront = r.age * 7.5;
              const envelope = Math.exp(-Math.abs(dist - waveFront) * 0.9) * (1 - r.age / r.maxAge);
              hOffset += Math.sin((dist - waveFront) * 4.5) * 0.42 * envelope;
            }
            lakePosAttr.setZ(i, lakeBaseZ[i]! + hOffset);
          }
          lakePosAttr.needsUpdate = true;
          lakeGeom.computeVertexNormals();

          // Update 3D Particle Pool
          const pAttr = particleGeom.attributes.position as THREE.BufferAttribute;
          const cAttr = particleGeom.attributes.color as THREE.BufferAttribute;
          let anyParticleUpdated = false;

          for (let i = 0; i < MAX_PARTICLES; i++) {
            const slot = particleSlots[i]!;
            if (!slot.active) continue;
            anyParticleUpdated = true;
            slot.age += dt;
            if (slot.age >= slot.life) {
              slot.active = false;
              pPosArr[i * 3 + 1] = -99;
              continue;
            }
            slot.vy -= 9.2 * dt; // gravity
            slot.x += slot.vx * dt;
            slot.y += slot.vy * dt;
            slot.z += slot.vz * dt;

            const fade = Math.max(0, 1 - slot.age / slot.life);
            pPosArr[i * 3] = slot.x;
            pPosArr[i * 3 + 1] = slot.y;
            pPosArr[i * 3 + 2] = slot.z;
            cAttr.setXYZ(i, slot.r * fade, slot.g * fade, slot.b * fade);
          }

          if (anyParticleUpdated) {
            pAttr.needsUpdate = true;
            cAttr.needsUpdate = true;
          }
        }

        renderer.render(scene, camera);
        rafId = window.requestAnimationFrame(animate);
      };

      rafId = window.requestAnimationFrame(animate);

      // Strict Memory & WebGL Cleanup on Unmount
      return () => {
        window.cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        cameraRef.current = null;
        cloudsRef.current = [];
        flashLightRef.current = null;
        popLightRef.current = null;

        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments || obj instanceof THREE.Points) {
            obj.geometry?.dispose();
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose());
            } else {
              obj.material?.dispose();
            }
          }
        });

        particleTex?.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    return (
      <div
        ref={containerRef}
        data-testid="rain-three-canvas-container"
        className="absolute inset-0 pointer-events-none z-0"
        aria-hidden="true"
      />
    );
  }
);

RainThreeBackdrop.displayName = 'RainThreeBackdrop';
