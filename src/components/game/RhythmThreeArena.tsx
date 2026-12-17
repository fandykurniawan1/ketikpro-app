import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';

export interface RhythmRenderNote {
  id: number;
  lane: number;
  char: string;
  y: number; // 0 = horizon, 1.0 = hit line, >1.0 = past hit line
}

export interface RhythmThreeArenaHandle {
  syncNotes: (notes: RhythmRenderNote[]) => void;
  triggerBeatPulse: (combo: number) => void;
  triggerHitEffect: (
    laneIndex: number,
    judgment: 'perfect' | 'good',
    combo: number
  ) => { xPct: number; yPct: number };
  triggerMissEffect: (laneIndex: number) => { xPct: number; yPct: number };
}

interface RhythmThreeArenaProps {
  laneLabels: string[];
  laneColorsHex: number[];
  bpm: number;
  isPaused: boolean;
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

const MAX_PARTICLES = 220;
const HIT_LINE_Z = 2.0;
const HORIZON_Z = -17.5;

const HEX_CSS_MAP = (hex: number): string => `#${hex.toString(16).padStart(6, '0')}`;

function createNoteEmblemTexture(char: string, hexColor: number): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const accent = HEX_CSS_MAP(hexColor);
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, 234, 234);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, 204, 204);

  const displayChar = char === ' ' ? '␣' : char.toUpperCase();
  ctx.shadowColor = accent;
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 150px "JetBrains Mono", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(displayChar, 128, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createPadLabelTexture(label: string, hexColor: number): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const accent = HEX_CSS_MAP(hexColor);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(0, 0, 192, 192);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 172, 172);

  ctx.fillStyle = '#f8fafc';
  ctx.font = label.length > 1
    ? '800 58px "JetBrains Mono", "Segoe UI", system-ui, sans-serif'
    : '900 104px "JetBrains Mono", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.toUpperCase(), 96, 100);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSparkTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export const RhythmThreeArena = forwardRef<RhythmThreeArenaHandle, RhythmThreeArenaProps>(
  ({ laneLabels, laneColorsHex, bpm, isPaused }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const isPausedRef = useRef(isPaused);
    const bpmRef = useRef(bpm);
    isPausedRef.current = isPaused;
    bpmRef.current = bpm;

    const apiRef = useRef<RhythmThreeArenaHandle>({
      syncNotes: () => {},
      triggerBeatPulse: () => {},
      triggerHitEffect: () => ({ xPct: 50, yPct: 75 }),
      triggerMissEffect: () => ({ xPct: 50, yPct: 75 }),
    });

    useImperativeHandle(ref, () => ({
      syncNotes: (notes) => apiRef.current.syncNotes(notes),
      triggerBeatPulse: (combo) => apiRef.current.triggerBeatPulse(combo),
      triggerHitEffect: (laneIndex, judgment, combo) =>
        apiRef.current.triggerHitEffect(laneIndex, judgment, combo),
      triggerMissEffect: (laneIndex) => apiRef.current.triggerMissEffect(laneIndex),
    }));

    const laneSignature = `${laneLabels.join(',')}__${laneColorsHex.join(',')}`;

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const laneCount = Math.max(1, laneLabels.length);
      const width = container.clientWidth || 720;
      const height = container.clientHeight || 395;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x090b1f);
      scene.fog = new THREE.FogExp2(0x0b0e28, 0.04);

      const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 80);
      const baseCamPos = new THREE.Vector3(0, 5.1, 6.25);
      camera.position.copy(baseCamPos);
      camera.lookAt(0, 0.35, -5.2);

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      } catch {
        return;
      }

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Stage lighting
      const hemi = new THREE.HemisphereLight(0xa5f3fc, 0x3b0764, 1.15);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
      keyLight.position.set(2, 9, 6);
      scene.add(keyLight);

      const magentaGlow = new THREE.PointLight(0xe879f9, 2.2, 22);
      magentaGlow.position.set(-4, 3.2, -4);
      scene.add(magentaGlow);

      const cyanGlow = new THREE.PointLight(0x22d3ee, 2.2, 22);
      cyanGlow.position.set(4, 3.2, -4);
      scene.add(cyanGlow);

      // Highway dimensions scale smoothly with laneCount (4..10)
      const laneWidth = laneCount >= 9 ? 0.96 : laneCount >= 7 ? 1.15 : 1.48;
      const trackWidth = laneWidth * laneCount;
      const trackLength = 22.5;
      const trackCenterZ = (HORIZON_Z + HIT_LINE_Z + 1.8) * 0.5;

      const laneCenterX = (idx: number): number =>
        -trackWidth * 0.5 + laneWidth * (idx + 0.5);

      // Neon highway deck
      const deckGeo = new THREE.BoxGeometry(trackWidth + 0.4, 0.14, trackLength);
      const deckMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.35,
        metalness: 0.55,
      });
      const deckMesh = new THREE.Mesh(deckGeo, deckMat);
      deckMesh.position.set(0, -0.08, trackCenterZ);
      scene.add(deckMesh);

      // Side neon rails
      const railGeo = new THREE.BoxGeometry(0.14, 0.18, trackLength);
      const leftRailMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
      const rightRailMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 });
      const leftRail = new THREE.Mesh(railGeo, leftRailMat);
      leftRail.position.set(-trackWidth * 0.5 - 0.15, 0.05, trackCenterZ);
      const rightRail = new THREE.Mesh(railGeo, rightRailMat);
      rightRail.position.set(trackWidth * 0.5 + 0.15, 0.05, trackCenterZ);
      scene.add(leftRail, rightRail);

      // Lane divider lines
      const dividerGeo = new THREE.BoxGeometry(0.035, 0.03, trackLength);
      const dividerMat = new THREE.MeshBasicMaterial({
        color: 0x6366f1,
        transparent: true,
        opacity: 0.55,
      });
      for (let i = 1; i < laneCount; i++) {
        const div = new THREE.Mesh(dividerGeo, dividerMat);
        div.position.set(-trackWidth * 0.5 + i * laneWidth, 0.01, trackCenterZ);
        scene.add(div);
      }

      // Futuristic scrolling floor grid below highway
      const gridHelper = new THREE.GridHelper(34, 28, 0x22d3ee, 0x312e81);
      gridHelper.position.set(0, -0.22, -4);
      scene.add(gridHelper);

      // Horizontal glowing Hit Line bar at z = HIT_LINE_Z
      const hitLineMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const hitLineMesh = new THREE.Mesh(
        new THREE.BoxGeometry(trackWidth + 0.36, 0.05, 0.14),
        hitLineMat
      );
      hitLineMesh.position.set(0, 0.04, HIT_LINE_Z);
      scene.add(hitLineMesh);

      // Target Pads + Light Beams + Ripple Rings per lane
      interface PadActor {
        padMesh: THREE.Mesh;
        padMat: THREE.MeshStandardMaterial;
        beamMesh: THREE.Mesh;
        beamMat: THREE.MeshBasicMaterial;
        rippleMesh: THREE.Mesh;
        rippleMat: THREE.MeshBasicMaterial;
        flashTimer: number;
        missTimer: number;
        rippleTimer: number;
        beamTimer: number;
        colorHex: number;
      }

      const padActors: PadActor[] = [];
      const padGeo = new THREE.BoxGeometry(laneWidth * 0.82, 0.12, 0.72);
      const padLabelGeo = new THREE.PlaneGeometry(laneWidth * 0.66, 0.58);
      const beamGeo = new THREE.CylinderGeometry(laneWidth * 0.28, laneWidth * 0.4, 5.5, 16, 1, true);
      const rippleGeo = new THREE.RingGeometry(0.28, 0.44, 28);
      const createdTextures: THREE.CanvasTexture[] = [];

      for (let i = 0; i < laneCount; i++) {
        const cx = laneCenterX(i);
        const colorHex = laneColorsHex[i % laneColorsHex.length] ?? 0x22d3ee;

        const padMat = new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 0.38,
          roughness: 0.3,
          metalness: 0.4,
        });
        const padMesh = new THREE.Mesh(padGeo, padMat);
        padMesh.position.set(cx, 0.06, HIT_LINE_Z);
        scene.add(padMesh);

        const labelTex = createPadLabelTexture(laneLabels[i] ?? '', colorHex);
        if (labelTex) createdTextures.push(labelTex);
        const labelMat = new THREE.MeshBasicMaterial({
          map: labelTex ?? undefined,
          transparent: true,
        });
        const labelPlane = new THREE.Mesh(padLabelGeo, labelMat);
        labelPlane.rotation.x = -Math.PI * 0.35;
        labelPlane.position.set(cx, 0.16, HIT_LINE_Z + 0.62);
        scene.add(labelPlane);

        const beamMat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const beamMesh = new THREE.Mesh(beamGeo, beamMat);
        beamMesh.position.set(cx, 2.8, HIT_LINE_Z);
        beamMesh.visible = false;
        scene.add(beamMesh);

        const rippleMat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const rippleMesh = new THREE.Mesh(rippleGeo, rippleMat);
        rippleMesh.rotation.x = -Math.PI / 2;
        rippleMesh.position.set(cx, 0.09, HIT_LINE_Z);
        rippleMesh.visible = false;
        scene.add(rippleMesh);

        padActors.push({
          padMesh,
          padMat,
          beamMesh,
          beamMat,
          rippleMesh,
          rippleMat,
          flashTimer: 0,
          missTimer: 0,
          rippleTimer: 0,
          beamTimer: 0,
          colorHex,
        });
      }

      // 3D Equalizer Bars flanking both sides of the highway
      interface EqBar {
        mesh: THREE.Mesh;
        baseScaleY: number;
        curScaleY: number;
        phase: number;
      }
      const eqBars: EqBar[] = [];
      const eqGeo = new THREE.BoxGeometry(0.32, 1.0, 0.38);
      const eqPalette = [0x22d3ee, 0x38bdf8, 0x818cf8, 0xc084fc, 0xf472b6, 0xfbbf24, 0x34d399];
      for (let side of [-1, 1]) {
        for (let b = 0; b < 7; b++) {
          const barMat = new THREE.MeshStandardMaterial({
            color: eqPalette[b]!,
            emissive: eqPalette[b]!,
            emissiveIntensity: 0.72,
            roughness: 0.25,
          });
          const bar = new THREE.Mesh(eqGeo, barMat);
          const x = side * (trackWidth * 0.5 + 0.9 + b * 0.36);
          const z = -1.2 - b * 1.65;
          bar.position.set(x, 0.5, z);
          scene.add(bar);
          eqBars.push({ mesh: bar, baseScaleY: 0.65, curScaleY: 0.65, phase: b * 0.7 });
        }
      }

      // Shared Note Crystal Geometries & Cached Textures
      const noteCrystalGeo = new THREE.BoxGeometry(laneWidth * 0.76, 0.22, 0.62);
      const noteFaceGeo = new THREE.PlaneGeometry(laneWidth * 0.7, laneWidth * 0.7);
      const emblemCache = new Map<string, THREE.CanvasTexture>();
      const getEmblemTex = (char: string, colorHex: number): THREE.CanvasTexture | null => {
        const key = `${char.toLowerCase()}__${colorHex}`;
        const cached = emblemCache.get(key);
        if (cached) return cached;
        const created = createNoteEmblemTexture(char, colorHex);
        if (created) emblemCache.set(key, created);
        return created;
      };

      const noteMeshes = new Map<
        number,
        { group: THREE.Group; crystalMat: THREE.MeshStandardMaterial; faceMat: THREE.MeshBasicMaterial }
      >();

      // Particle System
      const particles: ParticleSlot[] = Array.from({ length: MAX_PARTICLES }, () => ({
        active: false,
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
      const pPos = new Float32Array(MAX_PARTICLES * 3);
      const pCol = new Float32Array(MAX_PARTICLES * 3);
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
      const sparkTex = createSparkTexture();
      const pMat = new THREE.PointsMaterial({
        size: 0.34,
        map: sparkTex ?? undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const pointsMesh = new THREE.Points(pGeo, pMat);
      scene.add(pointsMesh);

      const spawnBurst = (laneIndex: number, colorHex: number, count: number) => {
        const cx = laneCenterX(laneIndex);
        const col = new THREE.Color(colorHex);
        let spawned = 0;
        for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
          const s = particles[i]!;
          if (s.active) continue;
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.6 + Math.random() * 3.4;
          s.active = true;
          s.age = 0;
          s.life = 0.48 + Math.random() * 0.32;
          s.x = cx;
          s.y = 0.25;
          s.z = HIT_LINE_Z;
          s.vx = Math.cos(angle) * speed;
          s.vy = 2.4 + Math.random() * 3.2;
          s.vz = Math.sin(angle) * speed * 0.6;
          s.r = Math.min(1, col.r + (spawned % 3 === 0 ? 0.35 : 0));
          s.g = Math.min(1, col.g + (spawned % 3 === 0 ? 0.35 : 0));
          s.b = Math.min(1, col.b + (spawned % 3 === 0 ? 0.35 : 0));
          spawned++;
        }
      };

      const projectPadScreen = (laneIndex: number): { xPct: number; yPct: number } => {
        const v = new THREE.Vector3(laneCenterX(laneIndex), 1.15, HIT_LINE_Z);
        v.project(camera);
        return {
          xPct: Math.min(90, Math.max(10, ((v.x + 1) * 0.5) * 100)),
          yPct: Math.min(78, Math.max(18, ((1 - v.y) * 0.5) * 100)),
        };
      };

      let beatPulse = 0;
      let camPulse = 0;

      apiRef.current = {
        syncNotes: (renderNotes) => {
          const seenIds = new Set<number>();

          for (const note of renderNotes) {
            seenIds.add(note.id);
            const lane = Math.max(0, Math.min(laneCount - 1, note.lane));
            const colorHex = laneColorsHex[lane % laneColorsHex.length] ?? 0x22d3ee;

            let entry = noteMeshes.get(note.id);
            if (!entry) {
              const group = new THREE.Group();
              const crystalMat = new THREE.MeshStandardMaterial({
                color: colorHex,
                emissive: colorHex,
                emissiveIntensity: 0.65,
                roughness: 0.25,
                metalness: 0.35,
              });
              const crystal = new THREE.Mesh(noteCrystalGeo, crystalMat);
              group.add(crystal);

              const tex = getEmblemTex(note.char, colorHex);
              const faceMat = new THREE.MeshBasicMaterial({ map: tex ?? undefined });
              const face = new THREE.Mesh(noteFaceGeo, faceMat);
              face.position.set(0, 0.24, 0.16);
              face.rotation.x = -0.58;
              group.add(face);

              scene.add(group);
              entry = { group, crystalMat, faceMat };
              noteMeshes.set(note.id, entry);
            }

            const z = THREE.MathUtils.lerp(HORIZON_Z, HIT_LINE_Z, note.y);
            const x = laneCenterX(lane);
            entry.group.position.set(x, 0.18, z);

            // Fade slightly if past hit line
            const scale = note.y < 0.08 ? note.y / 0.08 : 1.0;
            entry.group.scale.setScalar(Math.max(0.15, scale));
          }

          // Remove hit or expired note visuals
          noteMeshes.forEach((entry, id) => {
            if (!seenIds.has(id)) {
              scene.remove(entry.group);
              entry.crystalMat.dispose();
              entry.faceMat.dispose();
              noteMeshes.delete(id);
            }
          });
        },
        triggerBeatPulse: (combo) => {
          beatPulse = Math.min(1.6, 0.85 + Math.min(15, combo) * 0.05);
        },
        triggerHitEffect: (laneIndex, judgment, combo) => {
          const idx = Math.max(0, Math.min(laneCount - 1, laneIndex));
          const actor = padActors[idx];
          if (actor) {
            actor.flashTimer = 0.28;
            actor.rippleTimer = 0.42;
            actor.beamTimer = judgment === 'perfect' ? 0.36 : 0.2;
            spawnBurst(idx, actor.colorHex, judgment === 'perfect' ? 26 : 14);
          }
          if (judgment === 'perfect' || combo >= 5) {
            camPulse = judgment === 'perfect' ? 0.22 : 0.14;
          }
          return projectPadScreen(idx);
        },
        triggerMissEffect: (laneIndex) => {
          const idx = Math.max(0, Math.min(laneCount - 1, laneIndex));
          const actor = padActors[idx];
          if (actor) {
            actor.missTimer = 0.26;
          }
          return projectPadScreen(idx);
        },
      };

      const resizeObserver = new ResizeObserver(() => {
        if (!container) return;
        const w = container.clientWidth || 720;
        const h = container.clientHeight || 395;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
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

          // Scroll neon floor grid subtly in tempo
          const speedFactor = bpmRef.current / 90;
          gridHelper.position.z = ((totalTime * 3.8 * speedFactor) % 1.2) - 4.0;

          // Beat pulse decay & Equalizer Bars animation
          beatPulse = Math.max(0, beatPulse - dt * 3.6);
          eqBars.forEach((bar, i) => {
            const targetH = 0.55 + beatPulse * (1.5 + Math.sin(totalTime * 6 + bar.phase + i) * 0.65);
            bar.curScaleY += (targetH - bar.curScaleY) * Math.min(1, dt * 14);
            bar.mesh.scale.y = Math.max(0.35, bar.curScaleY);
            bar.mesh.position.y = bar.mesh.scale.y * 0.5;
          });

          // Camera micro-pulse
          if (camPulse > 0) {
            camPulse = Math.max(0, camPulse - dt);
            const offset = Math.sin(camPulse * 35) * 0.08;
            camera.position.set(baseCamPos.x, baseCamPos.y + offset, baseCamPos.z - offset * 0.6);
          } else {
            camera.position.copy(baseCamPos);
          }

          // Hit line subtle glow pulse
          hitLineMesh.scale.y = 1 + beatPulse * 0.35;

          // Pad actors (flash, ripple, vertical beam, miss red)
          padActors.forEach((actor) => {
            if (actor.missTimer > 0) {
              actor.missTimer = Math.max(0, actor.missTimer - dt);
              actor.padMat.emissive.setHex(0xef4444);
              actor.padMat.emissiveIntensity = 1.1;
            } else if (actor.flashTimer > 0) {
              actor.flashTimer = Math.max(0, actor.flashTimer - dt);
              actor.padMat.emissive.setHex(actor.colorHex);
              actor.padMat.emissiveIntensity = 0.45 + (actor.flashTimer / 0.28) * 1.4;
              actor.padMesh.position.y = 0.06 + (actor.flashTimer / 0.28) * 0.14;
            } else {
              actor.padMat.emissive.setHex(actor.colorHex);
              actor.padMat.emissiveIntensity = 0.38;
              actor.padMesh.position.y = 0.06;
            }

            if (actor.rippleTimer > 0) {
              actor.rippleTimer = Math.max(0, actor.rippleTimer - dt);
              const t = 1 - actor.rippleTimer / 0.42;
              actor.rippleMesh.visible = true;
              actor.rippleMesh.scale.setScalar(1 + t * 2.6);
              actor.rippleMat.opacity = (1 - t) * 0.85;
            } else {
              actor.rippleMesh.visible = false;
            }

            if (actor.beamTimer > 0) {
              actor.beamTimer = Math.max(0, actor.beamTimer - dt);
              actor.beamMesh.visible = true;
              actor.beamMat.opacity = (actor.beamTimer / 0.36) * 0.55;
            } else {
              actor.beamMesh.visible = false;
            }
          });

          // Particles update
          for (let i = 0; i < MAX_PARTICLES; i++) {
            const p = particles[i]!;
            if (!p.active) {
              pPos[i * 3 + 1] = -30;
              continue;
            }
            p.age += dt;
            if (p.age >= p.life) {
              p.active = false;
              pPos[i * 3 + 1] = -30;
              continue;
            }
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            p.vy -= 7.5 * dt;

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
        noteMeshes.forEach((entry) => {
          entry.crystalMat.dispose();
          entry.faceMat.dispose();
        });
        noteMeshes.clear();
        emblemCache.forEach((tex) => tex.dispose());
        emblemCache.clear();
        createdTextures.forEach((tex) => tex.dispose());
        sparkTex?.dispose();
        noteCrystalGeo.dispose();
        noteFaceGeo.dispose();
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
            obj.geometry?.dispose();
            const mat = obj.material;
            if (Array.isArray(mat)) {
              mat.forEach((m) => m.dispose());
            } else if (mat) {
              mat.dispose();
            }
          } else if (obj instanceof THREE.GridHelper) {
            obj.geometry?.dispose();
            const mat = obj.material;
            if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
            else mat.dispose();
          }
        });
        renderer.dispose();
      };
    }, [laneSignature]);

    return (
      <div
        ref={containerRef}
        data-testid="rhythm-keys-three-canvas"
        className="w-full h-[335px] sm:h-[395px] rounded-2xl overflow-hidden bg-slate-950"
      />
    );
  }
);

RhythmThreeArena.displayName = 'RhythmThreeArena';
