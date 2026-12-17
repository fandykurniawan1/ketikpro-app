import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';

export interface WordBubbleRenderItem {
  id: number;
  xPct: number; // 0..100
  yPct: number; // 0..100
  scaleRatio: number; // based on word length
  paletteIndex: number;
  isLocked: boolean;
  ageSec: number;
}

export interface WordBubblesThreeArenaHandle {
  syncBubbles: (bubbles: WordBubbleRenderItem[]) => void;
  triggerPopBubble: (id: number) => void;
  triggerEscapePop: (id: number) => void;
}

interface WordBubblesThreeArenaProps {
  isPaused: boolean;
}

interface ParticleSlot {
  active: boolean;
  kind: 'ambient' | 'pop' | 'escape';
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

interface CloudActor {
  group: THREE.Group;
  speed: number;
  baseY: number;
  phase: number;
}

interface PopGhost {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  life: number;
}

const MAX_PARTICLES = 240;
const AMBIENT_COUNT = 28;
const BUBBLE_HEX_COLORS = [0x38bdf8, 0xf472b6, 0xfde047, 0xa78bfa, 0x34d399];

function createBubbleSparkleTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.78)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createSkyBackdropTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#c4b5fd'); // Soft lavender sky top
  grad.addColorStop(0.45, '#93c5fd'); // Pastel periwinkle-blue
  grad.addColorStop(1, '#bae6fd'); // Bright warm horizon cyan
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const WordBubblesThreeArena = forwardRef<
  WordBubblesThreeArenaHandle,
  WordBubblesThreeArenaProps
>(({ isPaused }, ref) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;

  const apiRef = useRef<WordBubblesThreeArenaHandle>({
    syncBubbles: () => {},
    triggerPopBubble: () => {},
    triggerEscapePop: () => {},
  });

  useImperativeHandle(ref, () => ({
    syncBubbles: (bubbles) => apiRef.current.syncBubbles(bubbles),
    triggerPopBubble: (id) => apiRef.current.triggerPopBubble(id),
    triggerEscapePop: (id) => apiRef.current.triggerEscapePop(id),
  }));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let width = container.clientWidth || 720;
    let height = container.clientHeight || 380;

    const scene = new THREE.Scene();
    const skyTex = createSkyBackdropTexture();
    scene.background = skyTex ?? new THREE.Color(0xbae6fd);

    const FOV_DEG = 44;
    const CAM_Z = 10;
    const camera = new THREE.PerspectiveCamera(FOV_DEG, width / height, 0.1, 80);
    camera.position.set(0, 0, CAM_Z);
    camera.lookAt(0, 0, 0);

    const getVisibleHalfExtents = () => {
      const halfH = Math.tan((FOV_DEG * Math.PI) / 360) * CAM_Z;
      const halfW = halfH * (width / Math.max(1, height));
      return { halfW, halfH };
    };

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Sunny Pastel Lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0xddd6fe, 1.35);
    scene.add(hemi);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.4);
    sunLight.position.set(5, 8, 9);
    scene.add(sunLight);

    const fillLight = new THREE.PointLight(0xf9a8d4, 1.1, 30);
    fillLight.position.set(-6, -3, 5);
    scene.add(fillLight);

    // Fluffy Low-Poly 3D Clouds drifting horizontally
    const clouds: CloudActor[] = [];
    const cloudPuffGeo = new THREE.SphereGeometry(0.85, 14, 12);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      transparent: true,
      opacity: 0.9,
    });

    for (let c = 0; c < 7; c++) {
      const group = new THREE.Group();
      const puffs = [
        { x: 0, y: 0.15, s: 1.05 },
        { x: -0.75, y: -0.05, s: 0.78 },
        { x: 0.78, y: -0.04, s: 0.82 },
        { x: 0.28, y: 0.32, s: 0.7 },
      ];
      puffs.forEach((pf) => {
        const m = new THREE.Mesh(cloudPuffGeo, cloudMat);
        m.position.set(pf.x, pf.y, 0);
        m.scale.set(pf.s * 1.15, pf.s * 0.85, pf.s);
        group.add(m);
      });

      const zDepth = -4.5 - (c % 3) * 2.2;
      const baseY = -1.6 + (c % 4) * 1.35;
      group.position.set(-10 + c * 3.4, baseY, zDepth);
      const baseScale = 0.75 + (c % 3) * 0.25;
      group.scale.setScalar(baseScale);
      scene.add(group);
      clouds.push({
        group,
        speed: 0.24 + (c % 3) * 0.12,
        baseY,
        phase: c * 1.1,
      });
    }

    // Shared Bubble Geometries & Materials
    const sphereGeo = new THREE.SphereGeometry(0.76, 26, 20);
    const highlightGeo = new THREE.SphereGeometry(0.16, 10, 8);
    const lockRingGeo = new THREE.TorusGeometry(0.88, 0.048, 10, 32);
    const ghostRingGeo = new THREE.RingGeometry(0.65, 0.9, 28);

    const bubbleMaterials = BUBBLE_HEX_COLORS.map(
      (hex) =>
        new THREE.MeshPhysicalMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.16,
          roughness: 0.08,
          metalness: 0.05,
          transparent: true,
          opacity: 0.5,
          clearcoat: 1.0,
          clearcoatRoughness: 0.06,
          iridescence: 0.92,
          ior: 1.38,
        })
    );
    const highlightMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
    });
    const lockRingMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.92,
    });

    interface BubbleVisual {
      root: THREE.Group;
      sphere: THREE.Mesh;
      lockRing: THREE.Mesh;
      colorHex: number;
      worldX: number;
      worldY: number;
    }
    const bubbleVisuals = new Map<number, BubbleVisual>();
    const popGhosts: PopGhost[] = [];

    // Particles (Ambient sky sparkles + Soap bubble pop bursts)
    const particles: ParticleSlot[] = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      kind: 'ambient',
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      life: 1,
      r: 1,
      g: 1,
      b: 1,
    }));

    for (let i = 0; i < AMBIENT_COUNT; i++) {
      const s = particles[i]!;
      s.active = true;
      s.kind = 'ambient';
      s.x = (Math.random() - 0.5) * 14;
      s.y = (Math.random() - 0.5) * 7.5;
      s.z = -1.5 - Math.random() * 4;
      s.vx = (Math.random() - 0.5) * 0.14;
      s.vy = 0.08 + Math.random() * 0.12;
      s.vz = 0;
      s.age = Math.random() * 6;
      s.life = 999;
      s.r = 1.0;
      s.g = 0.98;
      s.b = 0.85;
    }

    const pPos = new Float32Array(MAX_PARTICLES * 3);
    const pCol = new Float32Array(MAX_PARTICLES * 3);
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    const sparkleTex = createBubbleSparkleTexture();
    const pMat = new THREE.PointsMaterial({
      size: 0.28,
      map: sparkleTex ?? undefined,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const pointsMesh = new THREE.Points(pGeo, pMat);
    scene.add(pointsMesh);

    const spawnPopBurst = (
      wx: number,
      wy: number,
      colorHex: number,
      kind: 'pop' | 'escape',
      count: number
    ) => {
      const col = new THREE.Color(colorHex);
      let spawned = 0;
      for (let i = AMBIENT_COUNT; i < MAX_PARTICLES && spawned < count; i++) {
        const s = particles[i]!;
        if (s.active) continue;
        const angle = Math.random() * Math.PI * 2;
        const speed = kind === 'pop' ? 1.8 + Math.random() * 3.2 : 1.0 + Math.random() * 1.8;
        s.active = true;
        s.kind = kind;
        s.age = 0;
        s.life = kind === 'pop' ? 0.55 + Math.random() * 0.35 : 0.4 + Math.random() * 0.2;
        s.x = wx;
        s.y = wy;
        s.z = 0.1;
        s.vx = Math.cos(angle) * speed;
        s.vy = Math.sin(angle) * speed + (kind === 'pop' ? 0.8 : -0.8);
        s.vz = (Math.random() - 0.5) * 1.6;
        if (kind === 'escape') {
          s.r = 0.98;
          s.g = 0.45;
          s.b = 0.55;
        } else {
          s.r = spawned % 3 === 0 ? 1.0 : col.r;
          s.g = spawned % 3 === 0 ? 0.95 : col.g;
          s.b = spawned % 3 === 0 ? 0.45 : col.b;
        }
        spawned++;
      }

      // Micro-expand expanding bubble shockwave ring
      const gMat = new THREE.MeshBasicMaterial({
        color: kind === 'pop' ? colorHex : 0xf43f5e,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      });
      const gMesh = new THREE.Mesh(ghostRingGeo, gMat);
      gMesh.position.set(wx, wy, 0.05);
      scene.add(gMesh);
      popGhosts.push({ mesh: gMesh, mat: gMat, age: 0, life: 0.34 });
    };

    apiRef.current = {
      syncBubbles: (bubbles) => {
        const { halfW, halfH } = getVisibleHalfExtents();
        const seen = new Set<number>();

        for (const b of bubbles) {
          seen.add(b.id);
          const colorHex = BUBBLE_HEX_COLORS[b.paletteIndex % BUBBLE_HEX_COLORS.length]!;
          let entry = bubbleVisuals.get(b.id);
          if (!entry) {
            const root = new THREE.Group();
            const mat = bubbleMaterials[b.paletteIndex % bubbleMaterials.length]!;
            const sphere = new THREE.Mesh(sphereGeo, mat);
            root.add(sphere);

            const hl = new THREE.Mesh(highlightGeo, highlightMat);
            hl.position.set(-0.3, 0.34, 0.58);
            hl.scale.set(1.2, 0.75, 0.6);
            root.add(hl);

            const lockRing = new THREE.Mesh(lockRingGeo, lockRingMat);
            lockRing.visible = b.isLocked;
            root.add(lockRing);

            scene.add(root);
            entry = { root, sphere, lockRing, colorHex, worldX: 0, worldY: -halfH };
            bubbleVisuals.set(b.id, entry);
          }

          const wx = ((b.xPct / 100) * 2 - 1) * halfW;
          const wy = (1 - (b.yPct / 100) * 2) * halfH;
          entry.worldX = wx;
          entry.worldY = wy;
          entry.root.position.set(wx, wy, 0);

          const spawnIn = Math.min(1, b.ageSec / 0.28);
          const wobble = 1 + Math.sin(b.ageSec * 4.5 + b.id) * 0.04;
          const lockBoost = b.isLocked ? 1.12 : 1.0;
          entry.root.scale.set(
            b.scaleRatio * spawnIn * wobble * lockBoost,
            b.scaleRatio * spawnIn * (2 - wobble) * lockBoost,
            b.scaleRatio * spawnIn * lockBoost
          );
          entry.lockRing.visible = b.isLocked;
          if (b.isLocked) {
            entry.lockRing.rotation.z = b.ageSec * 2.2;
          }
        }

        bubbleVisuals.forEach((entry, id) => {
          if (!seen.has(id)) {
            scene.remove(entry.root);
            bubbleVisuals.delete(id);
          }
        });
      },
      triggerPopBubble: (id) => {
        const entry = bubbleVisuals.get(id);
        if (!entry) return;
        spawnPopBurst(entry.worldX, entry.worldY, entry.colorHex, 'pop', 32);
      },
      triggerEscapePop: (id) => {
        const entry = bubbleVisuals.get(id);
        const { halfH } = getVisibleHalfExtents();
        const wx = entry?.worldX ?? 0;
        const wy = halfH * 0.86;
        spawnPopBurst(wx, wy, 0xf43f5e, 'escape', 18);
      },
    };

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      width = container.clientWidth || 720;
      height = container.clientHeight || 380;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let prevTime = performance.now();
    let totalTime = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      if (!isPausedRef.current) {
        totalTime += dt;

        // Clouds parallax drift
        clouds.forEach((c) => {
          c.group.position.x += c.speed * dt;
          c.group.position.y = c.baseY + Math.sin(totalTime * 0.7 + c.phase) * 0.14;
          if (c.group.position.x > 12) c.group.position.x = -12;
        });

        // Expanding pop shockwaves
        for (let i = popGhosts.length - 1; i >= 0; i--) {
          const g = popGhosts[i]!;
          g.age += dt;
          if (g.age >= g.life) {
            scene.remove(g.mesh);
            g.mat.dispose();
            popGhosts.splice(i, 1);
          } else {
            const p = g.age / g.life;
            g.mesh.scale.setScalar(1 + p * 1.45);
            g.mat.opacity = (1 - p) * 0.85;
          }
        }

        // Particles update
        for (let i = 0; i < MAX_PARTICLES; i++) {
          const p = particles[i]!;
          if (!p.active) {
            pPos[i * 3 + 1] = -30;
            continue;
          }
          if (p.kind === 'ambient') {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (p.y > 4.2) p.y = -4.0;
          } else {
            p.age += dt;
            if (p.age >= p.life) {
              p.active = false;
              pPos[i * 3 + 1] = -30;
              continue;
            }
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            p.vy -= 4.2 * dt;
          }
          pPos[i * 3] = p.x;
          pPos[i * 3 + 1] = p.y;
          pPos[i * 3 + 2] = p.z;
          pCol[i * 3] = p.r;
          pCol[i * 3 + 1] = p.g;
          pCol[i * 3 + 2] = p.b;
        }
        pGeo.attributes.position!.needsUpdate = true;
        pGeo.attributes.color!.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      bubbleVisuals.clear();
      popGhosts.forEach((g) => {
        scene.remove(g.mesh);
        g.mat.dispose();
      });
      skyTex?.dispose();
      sparkleTex?.dispose();
      sphereGeo.dispose();
      highlightGeo.dispose();
      lockRingGeo.dispose();
      ghostRingGeo.dispose();
      bubbleMaterials.forEach((m) => m.dispose());
      highlightMat.dispose();
      lockRingMat.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="word-bubbles-three-canvas"
      className="w-full h-[355px] sm:h-[395px] rounded-2xl overflow-hidden bg-gradient-to-b from-violet-200 via-sky-200 to-cyan-100"
    />
  );
});

WordBubblesThreeArena.displayName = 'WordBubblesThreeArena';
