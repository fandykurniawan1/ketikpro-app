import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';

export type ParrotMood = 'showing' | 'recall' | 'celebrate' | 'mistake';

export interface ParrotThreeArenaHandle {
  setMood: (mood: ParrotMood) => void;
  triggerSpeakNote: () => void;
  triggerCelebrate: () => void;
  triggerMistake: () => void;
}

interface ParrotThreeArenaProps {
  isPaused: boolean;
}

interface ParticleSlot {
  active: boolean;
  kind: 'pollen' | 'confetti';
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

const MAX_PARTICLES = 200;
const POLLEN_COUNT = 26;

function createSoftGlowTexture(): THREE.CanvasTexture | null {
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

export const ParrotThreeArena = forwardRef<ParrotThreeArenaHandle, ParrotThreeArenaProps>(
  ({ isPaused }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const isPausedRef = useRef(isPaused);
    isPausedRef.current = isPaused;

    const apiRef = useRef<ParrotThreeArenaHandle>({
      setMood: () => {},
      triggerSpeakNote: () => {},
      triggerCelebrate: () => {},
      triggerMistake: () => {},
    });

    useImperativeHandle(ref, () => ({
      setMood: (mood) => apiRef.current.setMood(mood),
      triggerSpeakNote: () => apiRef.current.triggerSpeakNote(),
      triggerCelebrate: () => apiRef.current.triggerCelebrate(),
      triggerMistake: () => apiRef.current.triggerMistake(),
    }));

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const width = container.clientWidth || 720;
      const height = container.clientHeight || 340;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xcffafe);
      scene.fog = new THREE.FogExp2(0xdcfce7, 0.032);

      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
      camera.position.set(0, 2.25, 8.1);
      camera.lookAt(0, 1.3, 0);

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

      // Sunny Jungle Lighting
      const hemi = new THREE.HemisphereLight(0xfef9c3, 0x15803d, 1.25);
      scene.add(hemi);

      const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
      sunLight.position.set(5, 10, 7);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 1;
      sunLight.shadow.camera.far = 30;
      sunLight.shadow.bias = -0.0005;
      scene.add(sunLight);

      // Soft Sunbeam Glow Shafts
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
      });
      const beamGeo = new THREE.ConeGeometry(2.2, 10, 16, 1, true);
      [-1.8, 1.6].forEach((bx, idx) => {
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.set(bx, 3.8, -3.5);
        beam.rotation.z = idx === 0 ? -0.28 : -0.18;
        scene.add(beam);
      });

      // Jungle Backdrop Foliage & Swaying Fronds
      const leaves: Array<{ mesh: THREE.Object3D; baseRotZ: number; phase: number; speed: number }> = [];
      const jungleFloor = new THREE.Mesh(
        new THREE.CircleGeometry(22, 36),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.92 })
      );
      jungleFloor.rotation.x = -Math.PI / 2;
      jungleFloor.position.y = -1.2;
      jungleFloor.receiveShadow = true;
      scene.add(jungleFloor);

      const leafMatBright = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.65 });
      const leafMatDeep = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.72 });
      const leafMatTeal = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.68 });
      const frondGeo = new THREE.SphereGeometry(0.9, 12, 10);

      const foliagePositions = [
        { x: -4.8, y: 1.8, z: -2.6, sx: 1.8, sy: 0.55, rz: -0.35, mat: leafMatBright },
        { x: -4.2, y: 0.3, z: -2.2, sx: 1.6, sy: 0.5, rz: -0.18, mat: leafMatDeep },
        { x: 4.8, y: 1.9, z: -2.6, sx: 1.8, sy: 0.55, rz: 0.35, mat: leafMatBright },
        { x: 4.3, y: 0.4, z: -2.1, sx: 1.5, sy: 0.5, rz: 0.2, mat: leafMatTeal },
        { x: -2.6, y: 3.1, z: -4.0, sx: 2.2, sy: 0.65, rz: -0.25, mat: leafMatDeep },
        { x: 2.8, y: 3.2, z: -4.0, sx: 2.2, sy: 0.65, rz: 0.25, mat: leafMatTeal },
      ];
      foliagePositions.forEach((f, idx) => {
        const m = new THREE.Mesh(frondGeo, f.mat);
        m.position.set(f.x, f.y, f.z);
        m.scale.set(f.sx, f.sy, 0.7);
        m.rotation.z = f.rz;
        scene.add(m);
        leaves.push({ mesh: m, baseRotZ: f.rz, phase: idx * 1.1, speed: 1.3 + idx * 0.15 });
      });

      // Tree Branch where Parrot Perches
      const branchGroup = new THREE.Group();
      branchGroup.position.set(0, 0.32, 0);

      const barkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 });
      const mainBranch = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 7.6, 14), barkMat);
      mainBranch.rotation.z = Math.PI / 2 - 0.04;
      mainBranch.position.set(-0.6, 0, 0);
      mainBranch.castShadow = true;
      mainBranch.receiveShadow = true;
      branchGroup.add(mainBranch);

      // Small branch leaves
      const twigLeaf1 = new THREE.Mesh(frondGeo, leafMatBright);
      twigLeaf1.scale.set(0.55, 0.18, 0.35);
      twigLeaf1.position.set(2.8, 0.25, 0.1);
      twigLeaf1.rotation.z = 0.45;
      const twigLeaf2 = new THREE.Mesh(frondGeo, leafMatDeep);
      twigLeaf2.scale.set(0.48, 0.16, 0.32);
      twigLeaf2.position.set(-3.1, 0.2, -0.15);
      twigLeaf2.rotation.z = -0.35;
      branchGroup.add(twigLeaf1, twigLeaf2);

      scene.add(branchGroup);

      // Colorful 3D Parrot Rig (perched around x=0, y=0.52)
      const parrotRoot = new THREE.Group();
      parrotRoot.position.set(0, 0.5, 0.08);
      branchGroup.add(parrotRoot);

      const bodyGroup = new THREE.Group();
      parrotRoot.add(bodyGroup);

      const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.48 });
      const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
      const blueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.48 });
      const greenMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.5 });
      const creamMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.65 });
      const beakMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35 });
      const clawMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 });

      // Perched claws
      [-0.2, 0.2].forEach((cx) => {
        const claw = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 8), clawMat);
        claw.position.set(cx, 0.06, 0.05);
        bodyGroup.add(claw);
      });

      // Body Torso
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.56, 18, 16), redMat);
      torso.scale.set(0.95, 1.28, 0.92);
      torso.position.set(0, 0.72, 0);
      torso.castShadow = true;
      bodyGroup.add(torso);

      const chestPatch = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), yellowMat);
      chestPatch.scale.set(0.85, 1.05, 0.5);
      chestPatch.position.set(0, 0.68, 0.34);
      bodyGroup.add(chestPatch);

      // Tail Feathers (long green & blue feathers pointing down-back)
      const tailGroup = new THREE.Group();
      tailGroup.position.set(0, 0.3, -0.34);
      const tailMain = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.25, 8), blueMat);
      tailMain.rotation.x = Math.PI - 0.36;
      tailMain.position.set(0, -0.45, -0.2);
      const tailSide = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.05, 8), greenMat);
      tailSide.rotation.x = Math.PI - 0.42;
      tailSide.position.set(0.12, -0.4, -0.18);
      tailGroup.add(tailMain, tailSide);
      bodyGroup.add(tailGroup);

      // Left & Right Wings (Yellow top + Blue lower tip)
      const makeWing = (side: -1 | 1): THREE.Group => {
        const wg = new THREE.Group();
        wg.position.set(side * 0.48, 0.92, -0.04);
        const upper = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), yellowMat);
        upper.scale.set(0.42, 1.15, 0.78);
        upper.position.set(side * 0.08, -0.22, 0);
        upper.castShadow = true;
        const lower = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), blueMat);
        lower.scale.set(0.38, 1.1, 0.68);
        lower.position.set(side * 0.06, -0.5, -0.08);
        wg.add(upper, lower);
        return wg;
      };
      const leftWing = makeWing(-1);
      const rightWing = makeWing(1);
      bodyGroup.add(leftWing, rightWing);

      // Head Group (crested head + eyes + animated beak)
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 1.52, 0.06);
      bodyGroup.add(headGroup);

      const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 16), redMat);
      headSphere.castShadow = true;
      headGroup.add(headSphere);

      // Crest feathers
      [-0.08, 0, 0.08].forEach((ox, i) => {
        const crest = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 6), i === 1 ? yellowMat : redMat);
        crest.position.set(ox, 0.48, -0.05);
        crest.rotation.x = -0.35;
        headGroup.add(crest);
      });

      // Cheek patches & eyes
      [-0.26, 0.26].forEach((ex) => {
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), creamMat);
        cheek.scale.set(0.7, 0.9, 0.75);
        cheek.position.set(ex, 0.02, 0.3);
        headGroup.add(cheek);

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), beakMat);
        eye.position.set(ex * 1.05, 0.08, 0.36);
        headGroup.add(eye);

        const shine = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), creamMat);
        shine.position.set(ex * 1.05 + 0.02, 0.1, 0.41);
        headGroup.add(shine);
      });

      // Curved Beak (Upper + Articulated Lower Beak)
      const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.34, 10), creamMat);
      upperBeak.rotation.x = Math.PI * 0.56;
      upperBeak.position.set(0, 0.02, 0.52);
      headGroup.add(upperBeak);

      const lowerBeakGroup = new THREE.Group();
      lowerBeakGroup.position.set(0, -0.06, 0.38);
      const lowerBeak = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 8), beakMat);
      lowerBeak.rotation.x = Math.PI * 0.62;
      lowerBeak.position.set(0, -0.04, 0.1);
      lowerBeakGroup.add(lowerBeak);
      headGroup.add(lowerBeakGroup);

      // Particles (Floating sunlight pollen + Round Clear confetti)
      const particles: ParticleSlot[] = Array.from({ length: MAX_PARTICLES }, () => ({
        active: false,
        kind: 'pollen',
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
      for (let i = 0; i < POLLEN_COUNT; i++) {
        const s = particles[i]!;
        s.active = true;
        s.kind = 'pollen';
        s.x = (Math.random() - 0.5) * 9;
        s.y = -0.5 + Math.random() * 4.2;
        s.z = (Math.random() - 0.5) * 3.5;
        s.vx = (Math.random() - 0.5) * 0.14;
        s.vy = 0.06 + Math.random() * 0.1;
        s.vz = 0;
        s.age = Math.random() * 6;
        s.life = 999;
        s.r = 1.0;
        s.g = 0.96;
        s.b = 0.62;
      }

      const pPos = new Float32Array(MAX_PARTICLES * 3);
      const pCol = new Float32Array(MAX_PARTICLES * 3);
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
      const glowTex = createSoftGlowTexture();
      const pMat = new THREE.PointsMaterial({
        size: 0.25,
        map: glowTex ?? undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      });
      scene.add(new THREE.Points(pGeo, pMat));

      const spawnConfetti = (count: number) => {
        const palette = [
          [0.98, 0.28, 0.38],
          [0.98, 0.84, 0.18],
          [0.18, 0.82, 0.55],
          [0.25, 0.68, 0.98],
          [0.92, 0.45, 0.98],
        ];
        let spawned = 0;
        for (let i = POLLEN_COUNT; i < MAX_PARTICLES && spawned < count; i++) {
          const s = particles[i]!;
          if (s.active) continue;
          const a = Math.random() * Math.PI * 2;
          const sp = 1.5 + Math.random() * 2.8;
          s.active = true;
          s.kind = 'confetti';
          s.age = 0;
          s.life = 0.75 + Math.random() * 0.45;
          s.x = (Math.random() - 0.5) * 0.4;
          s.y = 2.05;
          s.z = 0.2;
          s.vx = Math.cos(a) * sp;
          s.vy = 2.2 + Math.random() * 2.4;
          s.vz = Math.sin(a) * sp;
          const c = palette[spawned % palette.length]!;
          s.r = c[0]!;
          s.g = c[1]!;
          s.b = c[2]!;
          spawned++;
        }
      };

      let currentMood: ParrotMood = 'showing';
      let speakTimer = 0;
      let celebrateTimer = 0;
      let mistakeTimer = 0;

      apiRef.current = {
        setMood: (mood) => {
          currentMood = mood;
        },
        triggerSpeakNote: () => {
          speakTimer = 0.36;
        },
        triggerCelebrate: () => {
          currentMood = 'celebrate';
          celebrateTimer = 0.75;
          spawnConfetti(36);
        },
        triggerMistake: () => {
          currentMood = 'mistake';
          mistakeTimer = 0.48;
        },
      };

      const resizeObserver = new ResizeObserver(() => {
        if (!container) return;
        const w = container.clientWidth || 720;
        const h = container.clientHeight || 340;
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

          // Sway jungle foliage gently
          leaves.forEach((lf) => {
            lf.mesh.rotation.z = lf.baseRotZ + Math.sin(totalTime * lf.speed + lf.phase) * 0.08;
          });

          // Parrot Animations by mood & trigger timers
          let hopY = 0;
          let wingFlap = Math.sin(totalTime * 2.2) * 0.08;
          let headTiltZ = 0;
          let headNodX = 0;
          let beakOpen = 0;
          let branchShakeZ = 0;

          if (speakTimer > 0) {
            speakTimer = Math.max(0, speakTimer - dt);
            const p = Math.sin((speakTimer / 0.36) * Math.PI);
            beakOpen = p * 0.55;
            headNodX = p * 0.18;
            wingFlap = p * 0.42;
            hopY = p * 0.08;
          } else if (celebrateTimer > 0) {
            celebrateTimer = Math.max(0, celebrateTimer - dt);
            const p = celebrateTimer / 0.75;
            hopY = Math.abs(Math.sin(p * Math.PI * 3)) * 0.42;
            wingFlap = Math.sin(totalTime * 24) * 0.65;
            beakOpen = 0.25;
          } else if (mistakeTimer > 0) {
            mistakeTimer = Math.max(0, mistakeTimer - dt);
            const p = mistakeTimer / 0.48;
            headTiltZ = Math.sin(p * Math.PI * 4) * 0.28;
            branchShakeZ = Math.sin(p * Math.PI * 5) * 0.055;
          } else if (currentMood === 'recall') {
            headTiltZ = Math.sin(totalTime * 2.2) * 0.15;
          }

          parrotRoot.position.y = 0.5 + hopY;
          headGroup.rotation.z = headTiltZ;
          headGroup.rotation.x = headNodX;
          lowerBeakGroup.rotation.x = beakOpen;
          leftWing.rotation.z = -wingFlap;
          rightWing.rotation.z = wingFlap;
          tailGroup.rotation.x = Math.sin(totalTime * 3.1) * 0.08;
          branchGroup.rotation.z = branchShakeZ;

          // Particles
          for (let i = 0; i < MAX_PARTICLES; i++) {
            const p = particles[i]!;
            if (!p.active) {
              pPos[i * 3 + 1] = -30;
              continue;
            }
            if (p.kind === 'pollen') {
              p.x += Math.sin(totalTime * 0.8 + i) * 0.003 + p.vx * dt;
              p.y += p.vy * dt;
              if (p.y > 4.0) p.y = -0.6;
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
              p.vy -= 5.8 * dt;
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
        glowTex?.dispose();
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
        data-testid="pattern-parrot-three-canvas"
        className="w-full h-[270px] sm:h-[320px] rounded-t-3xl overflow-hidden bg-gradient-to-b from-cyan-100 to-emerald-100"
      />
    );
  }
);

ParrotThreeArena.displayName = 'ParrotThreeArena';
