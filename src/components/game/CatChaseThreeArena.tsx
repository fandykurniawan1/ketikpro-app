import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';

export interface CatChaseRenderBall {
  id: number;
  char: string;
  progress: number; // 0 (spawned) -> 1 (about to escape right)
  laneZ: number; // -1.2 .. +1.2
  colorHex: number;
  isUrgent: boolean;
}

export interface CatChaseThreeArenaHandle {
  syncBalls: (balls: CatChaseRenderBall[], combo: number) => void;
  triggerCatchDash: (
    ballId: number,
    combo: number
  ) => { xPct: number; yPct: number };
  triggerStumble: () => void;
}

interface CatChaseThreeArenaProps {
  bounceFreq: number;
  isPaused: boolean;
  onBallBounce?: () => void;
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

const MAX_PARTICLES = 180;
const HEX_CSS = (hex: number): string => `#${hex.toString(16).padStart(6, '0')}`;

function createBallBadgeTexture(
  char: string,
  colorHex: number,
  isUrgent: boolean
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 256, 256);

  // Circular bright medallion backing
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.fillStyle = isUrgent ? '#fef08a' : '#ffffff';
  ctx.fill();

  ctx.lineWidth = 20;
  ctx.strokeStyle = isUrgent ? '#ef4444' : HEX_CSS(colorHex);
  ctx.stroke();

  const displayChar = char === ' ' ? '␣' : char.toUpperCase();
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 144px "JetBrains Mono", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(displayChar, 128, 136);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createStarDotTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.8)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export const CatChaseThreeArena = forwardRef<CatChaseThreeArenaHandle, CatChaseThreeArenaProps>(
  ({ bounceFreq, isPaused, onBallBounce }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const isPausedRef = useRef(isPaused);
    const bounceFreqRef = useRef(bounceFreq);
    const onBounceRef = useRef(onBallBounce);
    isPausedRef.current = isPaused;
    bounceFreqRef.current = bounceFreq;
    onBounceRef.current = onBallBounce;

    const apiRef = useRef<CatChaseThreeArenaHandle>({
      syncBalls: () => {},
      triggerCatchDash: () => ({ xPct: 60, yPct: 45 }),
      triggerStumble: () => {},
    });

    useImperativeHandle(ref, () => ({
      syncBalls: (balls, combo) => apiRef.current.syncBalls(balls, combo),
      triggerCatchDash: (ballId, combo) => apiRef.current.triggerCatchDash(ballId, combo),
      triggerStumble: () => apiRef.current.triggerStumble(),
    }));

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const width = container.clientWidth || 720;
      const height = container.clientHeight || 360;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xbae6fd);
      scene.fog = new THREE.FogExp2(0xdcfce7, 0.024);

      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
      const baseCamPos = new THREE.Vector3(0.4, 4.15, 9.6);
      camera.position.copy(baseCamPos);
      camera.lookAt(0.4, 1.0, 0);

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      } catch {
        return;
      }

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Lighting
      const hemi = new THREE.HemisphereLight(0xfef9c3, 0x4ade80, 1.2);
      scene.add(hemi);

      const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
      sunLight.position.set(6, 12, 8);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 1;
      sunLight.shadow.camera.far = 34;
      sunLight.shadow.camera.left = -10;
      sunLight.shadow.camera.right = 10;
      sunLight.shadow.camera.top = 7;
      sunLight.shadow.camera.bottom = -7;
      sunLight.shadow.bias = -0.0005;
      scene.add(sunLight);

      // Meadow Ground & Center Running Track
      const meadowMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(36, 26),
        new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.92 })
      );
      meadowMesh.rotation.x = -Math.PI / 2;
      meadowMesh.receiveShadow = true;
      scene.add(meadowMesh);

      const pathMesh = new THREE.Mesh(
        new THREE.BoxGeometry(28, 0.08, 3.6),
        new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.95 })
      );
      pathMesh.position.set(0, 0.02, 0);
      pathMesh.receiveShadow = true;
      scene.add(pathMesh);

      // Rolling background hills
      const hillMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.92 });
      const hillGeo = new THREE.SphereGeometry(5.5, 20, 14);
      [
        { x: -8, y: -3.2, z: -8.5, sx: 1.7 },
        { x: 0.5, y: -3.5, z: -10.2, sx: 2.2 },
        { x: 9, y: -3.1, z: -8.2, sx: 1.5 },
      ].forEach((h) => {
        const m = new THREE.Mesh(hillGeo, hillMat);
        m.position.set(h.x, h.y, h.z);
        m.scale.set(h.sx, 0.8, 0.9);
        scene.add(m);
      });

      // Scrolling Parallax Wooden Fence + Flower Bushes
      const scrollerProps: THREE.Object3D[] = [];
      const fenceWoodMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 });
      const picketGeo = new THREE.BoxGeometry(0.24, 1.15, 0.12);
      const bushMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 });
      const bushGeo = new THREE.DodecahedronGeometry(0.45, 0);
      const flowerHeadGeo = new THREE.SphereGeometry(0.14, 8, 8);
      const flowerColors = [0xf43f5e, 0xfacc15, 0xf472b6, 0x38bdf8];

      for (let i = 0; i < 16; i++) {
        const propGroup = new THREE.Group();
        const xPos = -11 + i * 1.5;
        propGroup.position.set(xPos, 0, -2.6);

        const picket = new THREE.Mesh(picketGeo, fenceWoodMat);
        picket.position.y = 0.58;
        picket.castShadow = true;
        propGroup.add(picket);

        if (i % 2 === 0) {
          const bush = new THREE.Mesh(bushGeo, bushMat);
          bush.position.set(0.35, 0.3, 0.45);
          propGroup.add(bush);
          const fl = new THREE.Mesh(
            flowerHeadGeo,
            new THREE.MeshStandardMaterial({
              color: flowerColors[i % flowerColors.length]!,
              roughness: 0.45,
            })
          );
          fl.position.set(0.35, 0.65, 0.6);
          propGroup.add(fl);
        }

        scene.add(propGroup);
        scrollerProps.push(propGroup);
      }

      // Speed Motion Lines (wind streaks along sides)
      const windLines: THREE.Mesh[] = [];
      const windGeo = new THREE.BoxGeometry(1.4, 0.04, 0.04);
      const windMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.45,
      });
      for (let i = 0; i < 12; i++) {
        const wl = new THREE.Mesh(windGeo, windMat);
        wl.position.set(
          (Math.random() - 0.5) * 14,
          0.7 + Math.random() * 2.2,
          i % 2 === 0 ? -1.9 : 2.1
        );
        scene.add(wl);
        windLines.push(wl);
      }

      // Build Expressive 3D Orange Tabby Cat
      const catRoot = new THREE.Group();
      const CAT_HOME_X = -3.45;
      catRoot.position.set(CAT_HOME_X, 0.06, 0);

      const catBodyGroup = new THREE.Group();
      catRoot.add(catBodyGroup);

      const furOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.58 });
      const furCream = new THREE.MeshStandardMaterial({ color: 0xffedd5, roughness: 0.65 });
      const furStripe = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.62 });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
      const eyeShineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const noseMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.4 });

      // Torso
      const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.68, 0.64), furOrange);
      torso.position.set(0, 0.64, 0);
      torso.castShadow = true;
      catBodyGroup.add(torso);

      // Cream chest/belly
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.52, 0.56), furCream);
      chest.position.set(0.38, 0.56, 0);
      catBodyGroup.add(chest);

      // Back tabby stripes
      [-0.22, 0.02, 0.24].forEach((sx) => {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.66), furStripe);
        stripe.position.set(sx, 0.94, 0);
        catBodyGroup.add(stripe);
      });

      // Head Group (facing right +X)
      const catHead = new THREE.Group();
      catHead.position.set(0.68, 1.05, 0);
      catBodyGroup.add(catHead);

      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), furOrange);
      skull.scale.set(1.05, 0.95, 1.05);
      skull.castShadow = true;
      catHead.add(skull);

      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), furCream);
      muzzle.position.set(0.32, -0.1, 0);
      muzzle.scale.set(0.8, 0.72, 1.15);
      catHead.add(muzzle);

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), noseMat);
      nose.position.set(0.44, -0.04, 0);
      catHead.add(nose);

      // Eyes
      [-0.17, 0.17].forEach((ez) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), eyeMat);
        eye.position.set(0.34, 0.07, ez);
        catHead.add(eye);
        const shine = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeShineMat);
        shine.position.set(0.4, 0.1, ez * 0.95);
        catHead.add(shine);
      });

      // Pointed Ears
      const earGeo = new THREE.ConeGeometry(0.14, 0.34, 4);
      [-0.22, 0.22].forEach((ez) => {
        const ear = new THREE.Mesh(earGeo, furOrange);
        ear.position.set(0, 0.42, ez);
        ear.rotation.y = Math.PI / 4;
        ear.rotation.x = ez > 0 ? 0.25 : -0.25;
        ear.castShadow = true;
        catHead.add(ear);
      });

      // 4 Animated Legs
      const legGeo = new THREE.CylinderGeometry(0.09, 0.08, 0.46, 10);
      const legs: THREE.Mesh[] = [];
      const legOffsets = [
        { x: 0.38, z: 0.22 },
        { x: 0.38, z: -0.22 },
        { x: -0.38, z: 0.22 },
        { x: -0.38, z: -0.22 },
      ];
      legOffsets.forEach((o) => {
        const leg = new THREE.Mesh(legGeo, furOrange);
        leg.position.set(o.x, 0.24, o.z);
        leg.castShadow = true;
        catBodyGroup.add(leg);
        legs.push(leg);
      });

      // Animated Tail Group
      const tailGroup = new THREE.Group();
      tailGroup.position.set(-0.58, 0.82, 0);
      const tailSeg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.56, 10), furOrange);
      tailSeg1.position.set(-0.22, 0.22, 0);
      tailSeg1.rotation.z = 0.72;
      const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), furCream);
      tailTip.position.set(-0.4, 0.42, 0);
      tailGroup.add(tailSeg1, tailTip);
      catBodyGroup.add(tailGroup);

      // Speed Aura Rings behind Cat when Combo >= 4
      const auraMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      const auraMesh = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 8, 24), auraMat);
      auraMesh.rotation.y = Math.PI / 2;
      auraMesh.position.set(-0.75, 0.7, 0);
      catBodyGroup.add(auraMesh);

      scene.add(catRoot);

      // Ball Mesh Pool & Cached Badge Textures
      const ballGeo = new THREE.SphereGeometry(0.46, 20, 16);
      const badgeGeo = new THREE.PlaneGeometry(0.76, 0.76);
      const haloGeo = new THREE.RingGeometry(0.56, 0.7, 24);
      const badgeCache = new Map<string, THREE.CanvasTexture>();
      const getBadgeTex = (
        char: string,
        colorHex: number,
        isUrgent: boolean
      ): THREE.CanvasTexture | null => {
        const key = `${char.toLowerCase()}__${colorHex}__${isUrgent ? '1' : '0'}`;
        const cached = badgeCache.get(key);
        if (cached) return cached;
        const tex = createBallBadgeTexture(char, colorHex, isUrgent);
        if (tex) badgeCache.set(key, tex);
        return tex;
      };

      interface BallVisual {
        root: THREE.Group;
        sphere: THREE.Mesh;
        sphereMat: THREE.MeshStandardMaterial;
        badgeMat: THREE.MeshBasicMaterial;
        halo: THREE.Mesh;
        bouncePhase: number;
        lastSoundAt: number;
        x: number;
        y: number;
        z: number;
        isUrgent: boolean;
      }
      const ballVisuals = new Map<number, BallVisual>();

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
      const starTex = createStarDotTexture();
      const pMat = new THREE.PointsMaterial({
        size: 0.3,
        map: starTex ?? undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      const pointsMesh = new THREE.Points(pGeo, pMat);
      scene.add(pointsMesh);

      const spawnBurst = (x: number, y: number, z: number, colorHex: number, count: number) => {
        const col = new THREE.Color(colorHex);
        let spawned = 0;
        for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
          const s = particles[i]!;
          if (s.active) continue;
          const a = Math.random() * Math.PI * 2;
          const sp = 1.4 + Math.random() * 2.8;
          s.active = true;
          s.age = 0;
          s.life = 0.52 + Math.random() * 0.35;
          s.x = x;
          s.y = y;
          s.z = z;
          s.vx = Math.cos(a) * sp;
          s.vy = 2.0 + Math.random() * 2.8;
          s.vz = Math.sin(a) * sp;
          s.r = spawned % 2 === 0 ? 1.0 : col.r;
          s.g = spawned % 2 === 0 ? 0.88 : col.g;
          s.b = spawned % 2 === 0 ? 0.25 : col.b;
          spawned++;
        }
      };

      const projectWorld = (x: number, y: number, z: number): { xPct: number; yPct: number } => {
        const v = new THREE.Vector3(x, y + 0.9, z);
        v.project(camera);
        return {
          xPct: Math.min(90, Math.max(12, ((v.x + 1) * 0.5) * 100)),
          yPct: Math.min(75, Math.max(15, ((1 - v.y) * 0.5) * 100)),
        };
      };

      let activeCombo = 0;
      let dashTimer = 0;
      let dashDuration = 0.26;
      let dashTargetX = 2.0;
      let dashTargetZ = 0;
      let stumbleTimer = 0;

      apiRef.current = {
        syncBalls: (balls, combo) => {
          activeCombo = combo;
          const seenIds = new Set<number>();

          for (const b of balls) {
            seenIds.add(b.id);
            const targetX = THREE.MathUtils.lerp(0.8, 5.1, b.progress);
            let entry = ballVisuals.get(b.id);

            if (!entry) {
              const root = new THREE.Group();
              const sphereMat = new THREE.MeshStandardMaterial({
                color: b.colorHex,
                emissive: b.colorHex,
                emissiveIntensity: 0.22,
                roughness: 0.28,
              });
              const sphere = new THREE.Mesh(ballGeo, sphereMat);
              sphere.castShadow = true;
              root.add(sphere);

              const badgeTex = getBadgeTex(b.char, b.colorHex, b.isUrgent);
              const badgeMat = new THREE.MeshBasicMaterial({
                map: badgeTex ?? undefined,
                transparent: true,
              });
              const badge = new THREE.Mesh(badgeGeo, badgeMat);
              badge.position.set(0, 1.05, 0.2);
              root.add(badge);

              const halo = new THREE.Mesh(
                haloGeo,
                new THREE.MeshBasicMaterial({
                  color: 0xfef08a,
                  transparent: true,
                  opacity: b.isUrgent ? 0.78 : 0,
                  side: THREE.DoubleSide,
                })
              );
              halo.rotation.x = -Math.PI / 2;
              halo.position.y = 0.04;
              root.add(halo);

              scene.add(root);
              entry = {
                root,
                sphere,
                sphereMat,
                badgeMat,
                halo,
                bouncePhase: Math.random() * Math.PI,
                lastSoundAt: 0,
                x: targetX,
                y: 0.5,
                z: b.laneZ,
                isUrgent: b.isUrgent,
              };
              ballVisuals.set(b.id, entry);
            }

            if (entry.isUrgent !== b.isUrgent) {
              entry.isUrgent = b.isUrgent;
              const newTex = getBadgeTex(b.char, b.colorHex, b.isUrgent);
              if (newTex) {
                entry.badgeMat.map = newTex;
                entry.badgeMat.needsUpdate = true;
              }
              (entry.halo.material as THREE.MeshBasicMaterial).opacity = b.isUrgent ? 0.78 : 0;
            }

            entry.x = targetX;
            entry.z = b.laneZ;
          }

          ballVisuals.forEach((entry, id) => {
            if (!seenIds.has(id)) {
              scene.remove(entry.root);
              entry.sphereMat.dispose();
              entry.badgeMat.dispose();
              (entry.halo.material as THREE.MeshBasicMaterial).dispose();
              ballVisuals.delete(id);
            }
          });
        },
        triggerCatchDash: (ballId, combo) => {
          activeCombo = combo;
          const b = ballVisuals.get(ballId);
          const bx = b?.x ?? 2.4;
          const by = b?.y ?? 0.6;
          const bz = b?.z ?? 0;

          dashTargetX = bx - 0.35;
          dashTargetZ = bz;
          dashTimer = dashDuration;

          spawnBurst(bx, Math.max(0.6, by), bz, b?.sphereMat.color.getHex() ?? 0xf97316, 24);
          return projectWorld(bx, Math.max(0.8, by), bz);
        },
        triggerStumble: () => {
          stumbleTimer = 0.34;
          spawnBurst(catRoot.position.x + 0.3, 0.25, catRoot.position.z, 0xd6d3d1, 8);
        },
      };

      const resizeObserver = new ResizeObserver(() => {
        if (!container) return;
        const w = container.clientWidth || 720;
        const h = container.clientHeight || 360;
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
          const speedBoost = 1 + (dashTimer > 0 ? 1.5 : 0) + Math.min(1.2, activeCombo * 0.08);

          // Scroll meadow fence & bushes + wind motion lines
          scrollerProps.forEach((p) => {
            p.position.x -= dt * 4.2 * speedBoost;
            if (p.position.x < -12) p.position.x += 24;
          });
          windLines.forEach((wl) => {
            wl.position.x -= dt * 9.5 * speedBoost;
            if (wl.position.x < -10) wl.position.x = 10;
            wl.scale.x = speedBoost;
          });

          // Cat Dash, Stumble, & Running Gait
          if (dashTimer > 0) {
            dashTimer = Math.max(0, dashTimer - dt);
            const p = 1 - dashTimer / dashDuration;
            const arc = Math.sin(p * Math.PI);
            catRoot.position.x = THREE.MathUtils.lerp(CAT_HOME_X, dashTargetX, arc);
            catRoot.position.y = 0.06 + arc * 1.15;
            catRoot.position.z = THREE.MathUtils.lerp(0, dashTargetZ, arc);
            catBodyGroup.rotation.z = Math.cos(p * Math.PI) * 0.22;
          } else {
            catRoot.position.x += (CAT_HOME_X - catRoot.position.x) * Math.min(1, dt * 10);
            catRoot.position.z += (0 - catRoot.position.z) * Math.min(1, dt * 10);
            catRoot.position.y = 0.06 + Math.abs(Math.sin(totalTime * 11 * speedBoost)) * 0.14;
            catBodyGroup.rotation.z = 0;
          }

          if (stumbleTimer > 0) {
            stumbleTimer = Math.max(0, stumbleTimer - dt);
            catBodyGroup.rotation.x = Math.sin(stumbleTimer * 35) * 0.24;
            catBodyGroup.rotation.z = -0.18 * (stumbleTimer / 0.34);
          } else {
            catBodyGroup.rotation.x = 0;
          }

          // Leg & tail animation
          const gait = Math.sin(totalTime * 16 * speedBoost);
          legs[0]!.rotation.z = gait * 0.65;
          legs[1]!.rotation.z = -gait * 0.65;
          legs[2]!.rotation.z = -gait * 0.65;
          legs[3]!.rotation.z = gait * 0.65;
          tailGroup.rotation.x = Math.sin(totalTime * 9) * 0.32;
          tailGroup.rotation.z = Math.cos(totalTime * 7) * 0.15;

          // Combo speed aura
          if (activeCombo >= 4 || dashTimer > 0) {
            auraMat.opacity = 0.55 + Math.sin(totalTime * 14) * 0.25;
            auraMesh.scale.setScalar(1 + Math.sin(totalTime * 12) * 0.08);
          } else {
            auraMat.opacity = 0;
          }

          // Bouncing Letter Balls (squash & stretch)
          ballVisuals.forEach((b) => {
            b.bouncePhase += dt * bounceFreqRef.current * Math.PI;
            const rawSine = Math.abs(Math.sin(b.bouncePhase));
            const heightY = 0.44 + rawSine * 1.45;
            b.y = heightY;
            b.root.position.set(b.x, 0, b.z);
            b.sphere.position.y = heightY;

            // Squash & stretch when ball touches grass
            if (rawSine < 0.14) {
              const t = 1 - rawSine / 0.14;
              b.sphere.scale.set(1 + t * 0.24, 1 - t * 0.28, 1 + t * 0.24);
              if (now - b.lastSoundAt > 320) {
                b.lastSoundAt = now;
                onBounceRef.current?.();
              }
            } else {
              const stretch = Math.min(0.18, rawSine * 0.16);
              b.sphere.scale.set(1 - stretch * 0.45, 1 + stretch, 1 - stretch * 0.45);
            }
          });

          // Particles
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
            p.vy -= 6.8 * dt;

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
        ballVisuals.forEach((entry) => {
          entry.sphereMat.dispose();
          entry.badgeMat.dispose();
          (entry.halo.material as THREE.MeshBasicMaterial).dispose();
        });
        ballVisuals.clear();
        badgeCache.forEach((tex) => tex.dispose());
        badgeCache.clear();
        starTex?.dispose();
        ballGeo.dispose();
        badgeGeo.dispose();
        haloGeo.dispose();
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
        data-testid="cat-chase-three-canvas"
        className="w-full h-[315px] sm:h-[365px] rounded-2xl overflow-hidden bg-gradient-to-b from-sky-200 to-emerald-200"
      />
    );
  }
);

CatChaseThreeArena.displayName = 'CatChaseThreeArena';
