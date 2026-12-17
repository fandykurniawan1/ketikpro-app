import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';

export interface SpaceAsteroidRenderItem {
  id: number;
  xPct: number; // 0..100
  yPct: number; // 0..100
  wordLen: number;
  isLocked: boolean;
}

export interface SpaceThreeArenaHandle {
  syncAsteroids: (asteroids: SpaceAsteroidRenderItem[]) => void;
  triggerFireLaser: (asteroidId: number) => void;
  triggerExplodeAsteroid: (asteroidId: number, combo: number) => void;
  triggerShieldImpact: () => void;
}

interface SpaceThreeArenaProps {
  isPaused: boolean;
}

interface ParticleSlot {
  active: boolean;
  kind: 'star' | 'spark' | 'boom';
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

interface RockDebris {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  age: number;
  life: number;
}

interface LaserBolt {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  life: number;
}

const MAX_PARTICLES = 420;
const STAR_COUNT = 260;

function createNebulaBackdropTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#090d26');
  grad.addColorStop(0.5, '#1e1b4b');
  grad.addColorStop(1, '#311042');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createStarSparkTexture(): THREE.CanvasTexture | null {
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

export const SpaceThreeArena = forwardRef<SpaceThreeArenaHandle, SpaceThreeArenaProps>(
  ({ isPaused }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const isPausedRef = useRef(isPaused);
    isPausedRef.current = isPaused;

    const apiRef = useRef<SpaceThreeArenaHandle>({
      syncAsteroids: () => {},
      triggerFireLaser: () => {},
      triggerExplodeAsteroid: () => {},
      triggerShieldImpact: () => {},
    });

    useImperativeHandle(ref, () => ({
      syncAsteroids: (asteroids) => apiRef.current.syncAsteroids(asteroids),
      triggerFireLaser: (asteroidId) => apiRef.current.triggerFireLaser(asteroidId),
      triggerExplodeAsteroid: (asteroidId, combo) =>
        apiRef.current.triggerExplodeAsteroid(asteroidId, combo),
      triggerShieldImpact: () => apiRef.current.triggerShieldImpact(),
    }));

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      let width = container.clientWidth || 720;
      let height = container.clientHeight || 385;

      const scene = new THREE.Scene();
      const nebulaTex = createNebulaBackdropTexture();
      scene.background = nebulaTex ?? new THREE.Color(0x090d26);

      const FOV_DEG = 44;
      const CAM_Z = 10.5;
      const camera = new THREE.PerspectiveCamera(FOV_DEG, width / height, 0.1, 90);
      const baseCamPos = new THREE.Vector3(0, 0, CAM_Z);
      camera.position.copy(baseCamPos);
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
      renderer.toneMappingExposure = 1.15;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Lighting
      const hemi = new THREE.HemisphereLight(0xc4b5fd, 0x1e1b4b, 1.25);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
      keyLight.position.set(5, 8, 8);
      scene.add(keyLight);

      const rimLight = new THREE.PointLight(0x22d3ee, 1.8, 28);
      rimLight.position.set(0, -3.5, 4);
      scene.add(rimLight);

      // Distant Pastel Planets in Deep Space Background
      const planet1 = new THREE.Group();
      const p1Sphere = new THREE.Mesh(
        new THREE.SphereGeometry(1.45, 22, 18),
        new THREE.MeshStandardMaterial({ color: 0xfca5a5, roughness: 0.72 })
      );
      const p1Ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.15, 0.14, 8, 36),
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.55,
        })
      );
      p1Ring.rotation.x = Math.PI * 0.42;
      p1Ring.rotation.y = 0.28;
      planet1.add(p1Sphere, p1Ring);
      planet1.position.set(-5.8, 2.5, -11);
      scene.add(planet1);

      const planet2 = new THREE.Mesh(
        new THREE.SphereGeometry(1.05, 20, 16),
        new THREE.MeshStandardMaterial({ color: 0x6ee7b7, roughness: 0.65 })
      );
      planet2.position.set(6.0, 2.1, -13);
      scene.add(planet2);

      // Bright Low-Poly 3D Rocket Ship at Bottom Center
      const rocketRoot = new THREE.Group();
      const getRocketBaseY = () => -getVisibleHalfExtents().halfH * 0.74;
      rocketRoot.position.set(0, getRocketBaseY(), 0);

      const rocketBodyGroup = new THREE.Group();
      rocketRoot.add(rocketBodyGroup);

      const whiteHullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
      const redAccentMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
      const blueVisorMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.45,
        roughness: 0.18,
      });

      const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 1.05, 16), whiteHullMat);
      rocketBodyGroup.add(fuselage);

      const noseCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.58, 16), redAccentMat);
      noseCone.position.y = 0.81;
      rocketBodyGroup.add(noseCone);

      const visor = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), blueVisorMat);
      visor.position.set(0, 0.2, 0.26);
      rocketBodyGroup.add(visor);

      // Tail Fins (left, right, center-back)
      const finGeo = new THREE.BoxGeometry(0.3, 0.42, 0.08);
      const leftFin = new THREE.Mesh(finGeo, redAccentMat);
      leftFin.position.set(-0.38, -0.35, 0);
      leftFin.rotation.z = -0.35;
      const rightFin = new THREE.Mesh(finGeo, redAccentMat);
      rightFin.position.set(0.38, -0.35, 0);
      rightFin.rotation.z = 0.35;
      rocketBodyGroup.add(leftFin, rightFin);

      // Thruster Flame Glow Cone
      const flameMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.9,
      });
      const flameCone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 12), flameMat);
      flameCone.rotation.x = Math.PI;
      flameCone.position.set(0, -0.82, 0);
      rocketBodyGroup.add(flameCone);

      // Shield Impact Dome
      const shieldMat = new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0,
        wireframe: true,
      });
      const shieldDome = new THREE.Mesh(new THREE.SphereGeometry(1.02, 16, 12), shieldMat);
      shieldDome.position.y = 0.12;
      rocketRoot.add(shieldDome);

      scene.add(rocketRoot);

      // Shared Asteroid & Laser Geometries & Materials
      const rockGeo1 = new THREE.DodecahedronGeometry(0.54, 0);
      const rockGeo2 = new THREE.IcosahedronGeometry(0.54, 0);
      const reticleGeo = new THREE.TorusGeometry(0.84, 0.048, 8, 28);
      const laserGeo = new THREE.CylinderGeometry(0.055, 0.075, 1.0, 8);
      const debrisGeo = new THREE.TetrahedronGeometry(0.18, 0);

      const rockMat = new THREE.MeshStandardMaterial({
        color: 0x78716c,
        roughness: 0.85,
        metalness: 0.12,
      });
      const rockLockedMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.28,
        roughness: 0.65,
      });
      const reticleMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.95,
      });
      const debrisMat = new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.85 });

      interface AsteroidVisual {
        root: THREE.Group;
        rock: THREE.Mesh;
        reticle: THREE.Mesh;
        rotSpeedX: number;
        rotSpeedY: number;
        worldX: number;
        worldY: number;
        isLocked: boolean;
      }
      const asteroidVisuals = new Map<number, AsteroidVisual>();
      const activeLasers: LaserBolt[] = [];
      const activeDebris: RockDebris[] = [];

      // Unified Particle System (Starfield + Laser Sparks + Explosion Bursts)
      const particles: ParticleSlot[] = Array.from({ length: MAX_PARTICLES }, () => ({
        active: false,
        kind: 'star',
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

      for (let i = 0; i < STAR_COUNT; i++) {
        const s = particles[i]!;
        s.active = true;
        s.kind = 'star';
        s.x = (Math.random() - 0.5) * 22;
        s.y = (Math.random() - 0.5) * 14;
        s.z = -18 + Math.random() * 17;
        s.vx = 0;
        s.vy = -0.35 - Math.random() * 0.45;
        s.vz = 1.6 + Math.random() * 2.2;
        s.age = 0;
        s.life = 999;
        const tint = 0.78 + Math.random() * 0.22;
        s.r = tint;
        s.g = tint;
        s.b = 1.0;
      }

      const pPos = new Float32Array(MAX_PARTICLES * 3);
      const pCol = new Float32Array(MAX_PARTICLES * 3);
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
      const sparkTex = createStarSparkTexture();
      const pMat = new THREE.PointsMaterial({
        size: 0.24,
        map: sparkTex ?? undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      scene.add(new THREE.Points(pGeo, pMat));

      const spawnParticles = (
        kind: 'spark' | 'boom',
        wx: number,
        wy: number,
        count: number
      ) => {
        let spawned = 0;
        for (let i = STAR_COUNT; i < MAX_PARTICLES && spawned < count; i++) {
          const s = particles[i]!;
          if (s.active) continue;
          const a = Math.random() * Math.PI * 2;
          const sp = kind === 'boom' ? 2.2 + Math.random() * 3.8 : 1.5 + Math.random() * 2.2;
          s.active = true;
          s.kind = kind;
          s.age = 0;
          s.life = kind === 'boom' ? 0.55 + Math.random() * 0.35 : 0.28 + Math.random() * 0.15;
          s.x = wx;
          s.y = wy;
          s.z = 0.2;
          s.vx = Math.cos(a) * sp;
          s.vy = Math.sin(a) * sp;
          s.vz = (Math.random() - 0.5) * 2.0;
          if (kind === 'spark') {
            s.r = 0.2;
            s.g = 0.92;
            s.b = 1.0;
          } else {
            s.r = 1.0;
            s.g = spawned % 2 === 0 ? 0.65 : 0.88;
            s.b = spawned % 3 === 0 ? 0.95 : 0.22;
          }
          spawned++;
        }
      };

      let targetBankZ = 0;
      let recoilTimer = 0;
      let shieldTimer = 0;
      let shakeTimer = 0;

      apiRef.current = {
        syncAsteroids: (asteroids) => {
          const { halfW, halfH } = getVisibleHalfExtents();
          const seen = new Set<number>();

          for (const a of asteroids) {
            seen.add(a.id);
            let entry = asteroidVisuals.get(a.id);
            if (!entry) {
              const root = new THREE.Group();
              const geo = a.id % 2 === 0 ? rockGeo1 : rockGeo2;
              const rock = new THREE.Mesh(geo, a.isLocked ? rockLockedMat : rockMat);
              rock.scale.set(1.0 + (a.id % 3) * 0.12, 0.88, 0.95);
              root.add(rock);

              const reticle = new THREE.Mesh(reticleGeo, reticleMat);
              reticle.visible = a.isLocked;
              root.add(reticle);

              scene.add(root);
              entry = {
                root,
                rock,
                reticle,
                rotSpeedX: (Math.random() - 0.5) * 1.4,
                rotSpeedY: (Math.random() - 0.5) * 1.4,
                worldX: 0,
                worldY: halfH,
                isLocked: a.isLocked,
              };
              asteroidVisuals.set(a.id, entry);
            }

            if (entry.isLocked !== a.isLocked) {
              entry.isLocked = a.isLocked;
              entry.rock.material = a.isLocked ? rockLockedMat : rockMat;
              entry.reticle.visible = a.isLocked;
            }

            const wx = ((a.xPct / 100) * 2 - 1) * halfW;
            const wy = (1 - (a.yPct / 100) * 2) * halfH;
            entry.worldX = wx;
            entry.worldY = wy;
            entry.root.position.set(wx, wy, 0);
            const sizeScale = Math.min(1.38, 0.88 + Math.max(0, a.wordLen - 3) * 0.1);
            entry.root.scale.setScalar(sizeScale);
          }

          asteroidVisuals.forEach((entry, id) => {
            if (!seen.has(id)) {
              scene.remove(entry.root);
              asteroidVisuals.delete(id);
            }
          });
        },
        triggerFireLaser: (asteroidId) => {
          const target = asteroidVisuals.get(asteroidId);
          const tx = target?.worldX ?? 0;
          const ty = target?.worldY ?? 1.5;

          const startPos = new THREE.Vector3(
            rocketRoot.position.x,
            rocketRoot.position.y + 0.95,
            0.1
          );
          const endPos = new THREE.Vector3(tx, ty, 0.1);
          const dir = endPos.clone().sub(startPos);
          const dist = Math.max(0.4, dir.length());

          const boltMat = new THREE.MeshBasicMaterial({
            color: 0x22d3ee,
            transparent: true,
            opacity: 0.96,
          });
          const bolt = new THREE.Mesh(laserGeo, boltMat);
          bolt.position.copy(startPos).addScaledVector(dir, 0.5);
          bolt.scale.set(1, dist, 1);
          bolt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
          scene.add(bolt);
          activeLasers.push({ mesh: bolt, mat: boltMat, age: 0, life: 0.14 });

          targetBankZ = THREE.MathUtils.clamp(-tx * 0.09, -0.45, 0.45);
          recoilTimer = 0.14;
          spawnParticles('spark', tx, ty, 12);
        },
        triggerExplodeAsteroid: (asteroidId, combo) => {
          const target = asteroidVisuals.get(asteroidId);
          const wx = target?.worldX ?? 0;
          const wy = target?.worldY ?? 1.2;

          spawnParticles('boom', wx, wy, Math.min(44, 24 + combo * 2));
          shakeTimer = 0.22;

          // Spawn low-poly spinning rock debris
          for (let i = 0; i < 7; i++) {
            const chunk = new THREE.Mesh(debrisGeo, debrisMat);
            chunk.position.set(wx, wy, 0.1);
            const a = (i / 7) * Math.PI * 2 + Math.random() * 0.4;
            const sp = 2.0 + Math.random() * 2.5;
            scene.add(chunk);
            activeDebris.push({
              mesh: chunk,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              vz: (Math.random() - 0.5) * 2.2,
              rx: (Math.random() - 0.5) * 10,
              ry: (Math.random() - 0.5) * 10,
              age: 0,
              life: 0.65,
            });
          }
        },
        triggerShieldImpact: () => {
          shieldTimer = 0.42;
          shakeTimer = 0.28;
        },
      };

      const resizeObserver = new ResizeObserver(() => {
        if (!container) return;
        width = container.clientWidth || 720;
        height = container.clientHeight || 385;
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

          // Planet drift
          planet1.rotation.y += dt * 0.08;
          planet2.rotation.y -= dt * 0.1;

          // Rocket position, thruster pulse, tilt, recoil, shield flash
          const baseY = getRocketBaseY();
          let recoilY = 0;
          if (recoilTimer > 0) {
            recoilTimer = Math.max(0, recoilTimer - dt);
            recoilY = -Math.sin((recoilTimer / 0.14) * Math.PI) * 0.18;
          }
          rocketRoot.position.y = baseY + Math.sin(totalTime * 3.5) * 0.05 + recoilY;
          rocketBodyGroup.rotation.z +=
            (targetBankZ - rocketBodyGroup.rotation.z) * Math.min(1, dt * 10);
          targetBankZ *= Math.exp(-3.5 * dt);

          const flamePulse = 0.85 + Math.sin(totalTime * 32) * 0.24;
          flameCone.scale.set(1, flamePulse, 1);

          if (shieldTimer > 0) {
            shieldTimer = Math.max(0, shieldTimer - dt);
            shieldMat.opacity = (shieldTimer / 0.42) * 0.78;
            shieldDome.rotation.y += dt * 4;
          } else {
            shieldMat.opacity = 0;
          }

          // Camera micro-shake
          if (shakeTimer > 0) {
            shakeTimer = Math.max(0, shakeTimer - dt);
            camera.position.set(
              baseCamPos.x + Math.sin(shakeTimer * 65) * 0.1,
              baseCamPos.y + Math.cos(shakeTimer * 52) * 0.08,
              baseCamPos.z
            );
          } else {
            camera.position.copy(baseCamPos);
          }

          // Rotate asteroids & reticle
          asteroidVisuals.forEach((a) => {
            a.rock.rotation.x += a.rotSpeedX * dt;
            a.rock.rotation.y += a.rotSpeedY * dt;
            if (a.isLocked) {
              a.reticle.rotation.z += dt * 3.2;
            }
          });

          // Fade lasers
          for (let i = activeLasers.length - 1; i >= 0; i--) {
            const lb = activeLasers[i]!;
            lb.age += dt;
            if (lb.age >= lb.life) {
              scene.remove(lb.mesh);
              lb.mat.dispose();
              activeLasers.splice(i, 1);
            } else {
              lb.mat.opacity = 1 - lb.age / lb.life;
            }
          }

          // Rock debris shards
          for (let i = activeDebris.length - 1; i >= 0; i--) {
            const d = activeDebris[i]!;
            d.age += dt;
            if (d.age >= d.life) {
              scene.remove(d.mesh);
              activeDebris.splice(i, 1);
            } else {
              d.mesh.position.x += d.vx * dt;
              d.mesh.position.y += d.vy * dt;
              d.mesh.position.z += d.vz * dt;
              d.mesh.rotation.x += d.rx * dt;
              d.mesh.rotation.y += d.ry * dt;
              d.mesh.scale.setScalar(Math.max(0.01, 1 - d.age / d.life));
            }
          }

          // Particles (Parallax starfield + sparks + explosion)
          for (let i = 0; i < MAX_PARTICLES; i++) {
            const p = particles[i]!;
            if (!p.active) {
              pPos[i * 3 + 1] = -30;
              continue;
            }
            if (p.kind === 'star') {
              p.y += p.vy * dt;
              p.z += p.vz * dt;
              if (p.z > 2 || p.y < -8) {
                p.x = (Math.random() - 0.5) * 22;
                p.y = 6 + Math.random() * 4;
                p.z = -18;
              }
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
        asteroidVisuals.clear();
        activeLasers.forEach((lb) => {
          scene.remove(lb.mesh);
          lb.mat.dispose();
        });
        activeDebris.forEach((d) => scene.remove(d.mesh));
        nebulaTex?.dispose();
        sparkTex?.dispose();
        rockGeo1.dispose();
        rockGeo2.dispose();
        reticleGeo.dispose();
        laserGeo.dispose();
        debrisGeo.dispose();
        rockMat.dispose();
        rockLockedMat.dispose();
        reticleMat.dispose();
        debrisMat.dispose();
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
        data-testid="space-typer-three-canvas"
        className="w-full h-[355px] sm:h-[395px] rounded-2xl overflow-hidden bg-slate-950"
      />
    );
  }
);

SpaceThreeArena.displayName = 'SpaceThreeArena';
