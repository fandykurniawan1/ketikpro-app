import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';

export interface WhackThreeArenaHandle {
  triggerPopUp: (slotIndex: number, char: string) => void;
  triggerWhack: (slotIndex: number) => { xPct: number; yPct: number };
  triggerHide: (slotIndex: number) => void;
  triggerMissShake: () => void;
}

interface WhackThreeArenaProps {
  isPaused: boolean;
}

interface MoleActor {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  signFrontMat: THREE.MeshBasicMaterial;
  baseX: number;
  baseZ: number;
  state: 'hidden' | 'popping' | 'idle' | 'whacked' | 'hiding';
  y: number;
  velY: number;
  squashTime: number;
  phase: number;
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

const GRID_COORDS: Array<{ x: number; z: number }> = [
  // Row 0 (back)
  { x: -3.05, z: -1.65 },
  { x: 0, z: -1.65 },
  { x: 3.05, z: -1.65 },
  // Row 1 (middle)
  { x: -3.05, z: 0.45 },
  { x: 0, z: 0.45 },
  { x: 3.05, z: 0.45 },
  // Row 2 (front)
  { x: -3.05, z: 2.55 },
  { x: 0, z: 2.55 },
  { x: 3.05, z: 2.55 },
];

const MAX_PARTICLES = 180;

function createSignCanvasTexture(char: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Warm cream wooden signboard background
  ctx.fillStyle = '#fffbeb';
  ctx.fillRect(0, 0, 256, 256);

  // Crisp orange/amber frame
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, 234, 234);

  // Inner dark shadow line
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 208, 208);

  // Bold high-contrast letter
  const displayChar = char === ' ' ? '␣' : char.toUpperCase();
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 152px "JetBrains Mono", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(displayChar, 128, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createParticleSparkTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.5, 'rgba(253, 224, 71, 0.85)');
  grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export const WhackThreeArena = forwardRef<WhackThreeArenaHandle, WhackThreeArenaProps>(
  ({ isPaused }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const pausedRef = useRef(isPaused);

    useEffect(() => {
      pausedRef.current = isPaused;
    }, [isPaused]);

    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const actorsRef = useRef<MoleActor[]>([]);
    const textureCacheRef = useRef<Map<string, THREE.CanvasTexture>>(new Map());
    const particlesRef = useRef<ParticleSlot[]>([]);
    const shakeIntensityRef = useRef(0);

    // Mallet strike animation state
    const malletGroupRef = useRef<THREE.Group | null>(null);
    const malletStateRef = useRef<{
      active: boolean;
      targetX: number;
      targetZ: number;
      timer: number;
      duration: number;
    }>({
      active: false,
      targetX: 0,
      targetZ: 0,
      timer: 0,
      duration: 0.24,
    });

    const getCachedTexture = (char: string): THREE.CanvasTexture | null => {
      const key = char.toLowerCase();
      const existing = textureCacheRef.current.get(key);
      if (existing) return existing;
      const created = createSignCanvasTexture(key);
      if (created) {
        textureCacheRef.current.set(key, created);
      }
      return created;
    };

    const emitHitParticles = (wx: number, wz: number) => {
      const pool = particlesRef.current;
      let count = 0;
      for (let i = 0; i < pool.length && count < 28; i++) {
        const slot = pool[i]!;
        if (slot.active) continue;
        slot.active = true;
        slot.x = wx + (Math.random() - 0.5) * 0.4;
        slot.y = 0.75 + Math.random() * 0.35;
        slot.z = wz + (Math.random() - 0.5) * 0.4;
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.0 + Math.random() * 3.6;
        slot.vx = Math.cos(angle) * speed;
        slot.vy = 2.8 + Math.random() * 3.8;
        slot.vz = Math.sin(angle) * speed;
        slot.age = 0;
        slot.life = 0.48 + Math.random() * 0.25;

        const isStar = count % 2 === 0;
        slot.r = isStar ? 1.0 : 0.72;
        slot.g = isStar ? 0.86 : 0.48;
        slot.b = isStar ? 0.22 : 0.25;
        count += 1;
      }
    };

    const projectSlotToPercent = (slotIndex: number): { xPct: number; yPct: number } => {
      const cam = cameraRef.current;
      const coord = GRID_COORDS[slotIndex];
      if (!cam || !coord) return { xPct: 50, yPct: 45 };
      const vec = new THREE.Vector3(coord.x, 1.35, coord.z);
      vec.project(cam);
      return {
        xPct: Math.max(10, Math.min(90, ((vec.x + 1) / 2) * 100)),
        yPct: Math.max(10, Math.min(88, ((1 - vec.y) / 2) * 100)),
      };
    };

    useImperativeHandle(ref, () => ({
      triggerPopUp: (slotIndex: number, char: string) => {
        const actor = actorsRef.current[slotIndex];
        if (!actor) return;
        const tex = getCachedTexture(char);
        if (tex) {
          actor.signFrontMat.map = tex;
          actor.signFrontMat.needsUpdate = true;
        }
        actor.state = 'popping';
        actor.y = -1.35;
        actor.velY = 12.5; // upward spring impulse
        actor.bodyGroup.scale.set(0.88, 1.15, 0.88);
      },

      triggerWhack: (slotIndex: number) => {
        const actor = actorsRef.current[slotIndex];
        const coord = GRID_COORDS[slotIndex];
        if (actor && coord) {
          actor.state = 'whacked';
          actor.squashTime = 0;
          malletStateRef.current = {
            active: true,
            targetX: coord.x + 0.35,
            targetZ: coord.z + 0.4,
            timer: 0,
            duration: 0.23,
          };
          emitHitParticles(coord.x, coord.z);
          shakeIntensityRef.current = 0.14;
        }
        return projectSlotToPercent(slotIndex);
      },

      triggerHide: (slotIndex: number) => {
        const actor = actorsRef.current[slotIndex];
        if (!actor) return;
        if (actor.state !== 'hidden' && actor.state !== 'whacked') {
          actor.state = 'hiding';
        }
      },

      triggerMissShake: () => {
        shakeIntensityRef.current = 0.18;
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
        return;
      }

      const initW = Math.max(1, container.clientWidth);
      const initH = Math.max(1, container.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(initW, initH);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x9be2fe);
      scene.fog = new THREE.Fog(0xb6ebff, 14, 30);

      const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.1, 60);
      const baseCamPos = new THREE.Vector3(0, 6.4, 8.6);
      camera.position.copy(baseCamPos);
      camera.lookAt(0, 0.35, 0.45);
      cameraRef.current = camera;

      // Bright Cheerful Lighting
      const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x4ade80, 1.15);
      scene.add(hemi);

      const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
      sunLight.position.set(5.5, 10, 6.5);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.width = 1024;
      sunLight.shadow.mapSize.height = 1024;
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 25;
      sunLight.shadow.camera.left = -7;
      sunLight.shadow.camera.right = 7;
      sunLight.shadow.camera.top = 7;
      sunLight.shadow.camera.bottom = -7;
      scene.add(sunLight);

      // ==========================================
      // 1. LOW-POLY STYLIZED MEADOW & DECOR
      // ==========================================
      const groundGeom = new THREE.PlaneGeometry(42, 32);
      const groundMat = new THREE.MeshStandardMaterial({
        color: 0x4ade80,
        roughness: 0.9,
        metalness: 0.02,
      });
      const ground = new THREE.Mesh(groundGeom, groundMat);
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);

      // Raised Grass Patch under 3x3 Holes
      const patchGeom = new THREE.BoxGeometry(10.6, 0.2, 7.8);
      const patchMat = new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        roughness: 0.88,
      });
      const patch = new THREE.Mesh(patchGeom, patchMat);
      patch.position.set(0, -0.05, 0.45);
      patch.receiveShadow = true;
      scene.add(patch);

      // Rolling Background Hills
      const hillGeom = new THREE.SphereGeometry(4.5, 14, 10);
      const hillMat = new THREE.MeshStandardMaterial({
        color: 0x34d399,
        roughness: 0.92,
        flatShading: true,
      });
      for (const hCfg of [
        { x: -7, z: -7.5, sx: 1.8, sy: 0.55 },
        { x: 0.5, z: -8.5, sx: 2.3, sy: 0.7 },
        { x: 8, z: -7.2, sx: 1.7, sy: 0.5 },
      ]) {
        const hill = new THREE.Mesh(hillGeom, hillMat);
        hill.position.set(hCfg.x, -0.8, hCfg.z);
        hill.scale.set(hCfg.sx, hCfg.sy, 0.9);
        scene.add(hill);
      }

      // Low-Poly Wooden Garden Fence in Back
      const fenceMat = new THREE.MeshStandardMaterial({
        color: 0xd97706,
        roughness: 0.8,
        flatShading: true,
      });
      const postGeom = new THREE.BoxGeometry(0.28, 1.35, 0.22);
      for (let x = -7.5; x <= 7.5; x += 1.5) {
        const post = new THREE.Mesh(postGeom, fenceMat);
        post.position.set(x, 0.65, -3.55);
        post.castShadow = true;
        scene.add(post);
      }
      const railGeom = new THREE.BoxGeometry(16, 0.16, 0.12);
      const railTop = new THREE.Mesh(railGeom, fenceMat);
      railTop.position.set(0, 1.0, -3.55);
      scene.add(railTop);
      const railBottom = new THREE.Mesh(railGeom, fenceMat);
      railBottom.position.set(0, 0.48, -3.55);
      scene.add(railBottom);

      // Decorative Meadow Flowers
      const stemGeom = new THREE.CylinderGeometry(0.04, 0.04, 0.38, 6);
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x15803d });
      const flowerHeadGeom = new THREE.DodecahedronGeometry(0.18, 0);
      const flowerMats = [
        new THREE.MeshStandardMaterial({ color: 0xf472b6, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true }),
      ];
      const flowers: Array<{ mesh: THREE.Group; phase: number }> = [];
      const flowerSpots = [
        [-5.6, -2.2], [-6.1, 1.1], [-5.4, 3.1],
        [5.6, -2.0], [6.2, 0.8], [5.5, 3.0],
        [-4.2, -3.1], [4.1, -3.1],
      ];
      flowerSpots.forEach(([fx, fz], idx) => {
        const fg = new THREE.Group();
        const stem = new THREE.Mesh(stemGeom, stemMat);
        stem.position.y = 0.19;
        fg.add(stem);
        const head = new THREE.Mesh(flowerHeadGeom, flowerMats[idx % flowerMats.length]!);
        head.position.y = 0.42;
        fg.add(head);
        fg.position.set(fx!, 0.02, fz!);
        scene.add(fg);
        flowers.push({ mesh: fg, phase: idx * 0.9 });
      });

      // ==========================================
      // 2. 3x3 DIRT MOUND HOLES & LOW-POLY CHARACTERS
      // ==========================================
      const dirtMoundGeom = new THREE.TorusGeometry(0.95, 0.24, 9, 18);
      const dirtMoundMat = new THREE.MeshStandardMaterial({
        color: 0x92400e,
        roughness: 0.92,
        flatShading: true,
      });
      const holeCircleGeom = new THREE.CircleGeometry(0.84, 18);
      const holeCircleMat = new THREE.MeshBasicMaterial({ color: 0x1c1008 });

      // Shared Character Geometries & Materials
      const bodyGeom = new THREE.SphereGeometry(0.55, 12, 10);
      const headGeom = new THREE.SphereGeometry(0.46, 12, 10);
      const snoutGeom = new THREE.SphereGeometry(0.24, 10, 8);
      const earOuterGeom = new THREE.ConeGeometry(0.18, 0.42, 6);
      const eyeGeom = new THREE.SphereGeometry(0.065, 8, 8);
      const noseGeom = new THREE.SphereGeometry(0.075, 8, 8);
      const signBoxGeom = new THREE.BoxGeometry(1.16, 0.96, 0.14);
      const signPlaneGeom = new THREE.PlaneGeometry(1.08, 0.9);

      const furOrangeMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        roughness: 0.72,
        flatShading: true,
      });
      const furCreamMat = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        roughness: 0.78,
        flatShading: true,
      });
      const eyeDarkMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
      const signWoodMat = new THREE.MeshStandardMaterial({
        color: 0xb45309,
        roughness: 0.75,
      });

      const actors: MoleActor[] = GRID_COORDS.map((coord, idx) => {
        // Mound & Dark Hole Opening
        const mound = new THREE.Mesh(dirtMoundGeom, dirtMoundMat);
        mound.rotation.x = Math.PI / 2;
        mound.position.set(coord.x, 0.08, coord.z);
        mound.castShadow = true;
        mound.receiveShadow = true;
        scene.add(mound);

        const hole = new THREE.Mesh(holeCircleGeom, holeCircleMat);
        hole.rotation.x = -Math.PI / 2;
        hole.position.set(coord.x, 0.07, coord.z);
        scene.add(hole);

        // Character Root Group
        const root = new THREE.Group();
        root.position.set(coord.x, -1.5, coord.z);
        scene.add(root);

        const bodyGroup = new THREE.Group();
        root.add(bodyGroup);

        // Torso
        const torso = new THREE.Mesh(bodyGeom, furOrangeMat);
        torso.scale.set(1.05, 1.1, 0.92);
        torso.position.set(0, 0.35, -0.05);
        torso.castShadow = true;
        bodyGroup.add(torso);

        // Head
        const head = new THREE.Mesh(headGeom, furOrangeMat);
        head.position.set(0, 1.05, -0.05);
        head.castShadow = true;
        bodyGroup.add(head);

        // Cream Cheeks/Snout
        const snout = new THREE.Mesh(snoutGeom, furCreamMat);
        snout.position.set(0, 0.97, 0.32);
        snout.scale.set(1.25, 0.85, 0.9);
        bodyGroup.add(snout);

        // Pointy Ears
        const earL = new THREE.Mesh(earOuterGeom, furOrangeMat);
        earL.position.set(-0.3, 1.48, -0.05);
        earL.rotation.z = 0.25;
        bodyGroup.add(earL);

        const earR = new THREE.Mesh(earOuterGeom, furOrangeMat);
        earR.position.set(0.3, 1.48, -0.05);
        earR.rotation.z = -0.25;
        bodyGroup.add(earR);

        // Shiny Eyes & Tiny Nose
        const eyeL = new THREE.Mesh(eyeGeom, eyeDarkMat);
        eyeL.position.set(-0.17, 1.12, 0.34);
        bodyGroup.add(eyeL);

        const eyeR = new THREE.Mesh(eyeGeom, eyeDarkMat);
        eyeR.position.set(0.17, 1.12, 0.34);
        bodyGroup.add(eyeR);

        const nose = new THREE.Mesh(noseGeom, eyeDarkMat);
        nose.position.set(0, 1.02, 0.52);
        bodyGroup.add(nose);

        // Signboard Held by Character (Tilted toward camera for maximum legibility)
        const signHolder = new THREE.Group();
        signHolder.position.set(0, 0.42, 0.56);
        signHolder.rotation.x = -0.35;
        bodyGroup.add(signHolder);

        const signBox = new THREE.Mesh(signBoxGeom, signWoodMat);
        signBox.castShadow = true;
        signHolder.add(signBox);

        const initialTex = getCachedTexture('f');
        const signFrontMat = new THREE.MeshBasicMaterial({
          map: initialTex ?? undefined,
        });
        const signPlane = new THREE.Mesh(signPlaneGeom, signFrontMat);
        signPlane.position.set(0, 0, 0.08);
        signHolder.add(signPlane);

        return {
          root,
          bodyGroup,
          signFrontMat,
          baseX: coord.x,
          baseZ: coord.z,
          state: 'hidden',
          y: -1.5,
          velY: 0,
          squashTime: 0,
          phase: idx * 0.7,
        };
      });
      actorsRef.current = actors;

      // ==========================================
      // 3. 3D WOODEN WHACK MALLET
      // ==========================================
      const malletGroup = new THREE.Group();
      const handleGeom = new THREE.CylinderGeometry(0.08, 0.1, 1.8, 10);
      const handleMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 });
      const handleMesh = new THREE.Mesh(handleGeom, handleMat);
      handleMesh.position.set(0, 0.9, 0);
      malletGroup.add(handleMesh);

      const headCylGeom = new THREE.CylinderGeometry(0.42, 0.42, 1.05, 14);
      const malletHeadMat = new THREE.MeshStandardMaterial({
        color: 0xd97706,
        roughness: 0.55,
        flatShading: true,
      });
      const headMesh = new THREE.Mesh(headCylGeom, malletHeadMat);
      headMesh.rotation.z = Math.PI / 2;
      headMesh.position.set(0, 1.85, 0);
      headMesh.castShadow = true;
      malletGroup.add(headMesh);

      // Resting pose
      const malletRestPos = new THREE.Vector3(4.5, 2.7, 2.5);
      malletGroup.position.copy(malletRestPos);
      malletGroup.rotation.set(0.25, 0, 0.35);
      scene.add(malletGroup);
      malletGroupRef.current = malletGroup;

      // ==========================================
      // 4. 3D STAR & DIRT DUST PARTICLES
      // ==========================================
      const pSlots: ParticleSlot[] = Array.from({ length: MAX_PARTICLES }, () => ({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        life: 0.5,
        r: 1,
        g: 0.85,
        b: 0.2,
      }));
      particlesRef.current = pSlots;

      const pPos = new Float32Array(MAX_PARTICLES * 3);
      const pCol = new Float32Array(MAX_PARTICLES * 3);
      for (let i = 0; i < MAX_PARTICLES; i++) pPos[i * 3 + 1] = -50;

      const particleGeom = new THREE.BufferGeometry();
      particleGeom.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      particleGeom.setAttribute('color', new THREE.BufferAttribute(pCol, 3));

      const particleTex = createParticleSparkTexture();
      const particleMat = new THREE.PointsMaterial({
        size: 0.45,
        map: particleTex ?? undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      const particlePoints = new THREE.Points(particleGeom, particleMat);
      scene.add(particlePoints);

      // Resize Handler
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

      // ==========================================
      // 5. ANIMATION LOOP (60 FPS)
      // ==========================================
      let rafId = 0;
      let prevTime = performance.now();
      let elapsed = 0;

      const animate = (now: number) => {
        const dt = Math.min(0.05, Math.max(0, (now - prevTime) / 1000));
        prevTime = now;

        if (!pausedRef.current) {
          elapsed += dt;

          // Gentle Flower Sway
          for (const fl of flowers) {
            fl.mesh.rotation.z = Math.sin(elapsed * 2.2 + fl.phase) * 0.1;
          }

          // Camera Micro-Shake
          if (shakeIntensityRef.current > 0.002) {
            camera.position.set(
              baseCamPos.x + (Math.random() - 0.5) * shakeIntensityRef.current,
              baseCamPos.y + (Math.random() - 0.5) * shakeIntensityRef.current,
              baseCamPos.z
            );
            shakeIntensityRef.current *= 0.84;
          } else {
            camera.position.copy(baseCamPos);
          }

          // Animate 9 Mole Actors (Spring Pop-Up & Squash-and-Stretch Whack)
          for (const a of actors) {
            if (a.state === 'popping') {
              const targetY = 0.05;
              const springForce = (targetY - a.y) * 58;
              a.velY = (a.velY + springForce * dt) * 0.78;
              a.y += a.velY * dt;
              a.bodyGroup.scale.lerp(new THREE.Vector3(1, 1, 1), 0.25);

              if (Math.abs(a.y - targetY) < 0.02 && Math.abs(a.velY) < 0.15) {
                a.y = targetY;
                a.state = 'idle';
              }
            } else if (a.state === 'idle') {
              a.y = 0.05 + Math.sin(elapsed * 6 + a.phase) * 0.04;
              a.bodyGroup.scale.set(1, 1, 1);
            } else if (a.state === 'whacked') {
              a.squashTime += dt;
              if (a.squashTime < 0.11) {
                // Squash flat!
                a.bodyGroup.scale.set(1.38, 0.46, 1.38);
                a.y = 0.0;
              } else {
                // Zip down into hole
                a.bodyGroup.scale.lerp(new THREE.Vector3(0.85, 1.15, 0.85), 0.3);
                a.y -= 9.5 * dt;
                if (a.y <= -1.5) {
                  a.y = -1.5;
                  a.state = 'hidden';
                  a.bodyGroup.scale.set(1, 1, 1);
                }
              }
            } else if (a.state === 'hiding') {
              a.y -= 7.5 * dt;
              if (a.y <= -1.5) {
                a.y = -1.5;
                a.state = 'hidden';
              }
            }
            a.root.position.y = a.y;
          }

          // Animate 3D Wooden Mallet Strike
          const ms = malletStateRef.current;
          if (ms.active) {
            ms.timer += dt;
            const p = Math.min(1, ms.timer / ms.duration);
            if (p < 0.45) {
              // Leap to target & start swing
              const t = p / 0.45;
              malletGroup.position.lerpVectors(
                malletRestPos,
                new THREE.Vector3(ms.targetX, 2.05, ms.targetZ),
                t
              );
              malletGroup.rotation.set(-0.2 - t * 1.1, 0, 0.2 * (1 - t));
            } else if (p < 0.72) {
              // Strike hit impact!
              malletGroup.position.set(ms.targetX, 1.25, ms.targetZ);
              malletGroup.rotation.set(-1.45, 0, 0);
            } else {
              // Spring back to rest
              const t = (p - 0.72) / 0.28;
              malletGroup.position.lerpVectors(
                new THREE.Vector3(ms.targetX, 1.25, ms.targetZ),
                malletRestPos,
                t
              );
              malletGroup.rotation.set(-1.45 * (1 - t) + 0.25 * t, 0, 0.35 * t);
            }

            if (p >= 1) {
              ms.active = false;
              malletGroup.position.copy(malletRestPos);
              malletGroup.rotation.set(0.25, 0, 0.35);
            }
          } else {
            // Subtle idle bob
            malletGroup.position.y = malletRestPos.y + Math.sin(elapsed * 2.4) * 0.1;
          }

          // Update 3D Particle Pool
          const pAttr = particleGeom.attributes.position as THREE.BufferAttribute;
          const cAttr = particleGeom.attributes.color as THREE.BufferAttribute;
          let updatedParticles = false;

          for (let i = 0; i < MAX_PARTICLES; i++) {
            const s = pSlots[i]!;
            if (!s.active) continue;
            updatedParticles = true;
            s.age += dt;
            if (s.age >= s.life) {
              s.active = false;
              pPos[i * 3 + 1] = -50;
              continue;
            }
            s.vy -= 12.5 * dt;
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.z += s.vz * dt;
            const fade = Math.max(0, 1 - s.age / s.life);
            pPos[i * 3] = s.x;
            pPos[i * 3 + 1] = s.y;
            pPos[i * 3 + 2] = s.z;
            cAttr.setXYZ(i, s.r * fade, s.g * fade, s.b * fade);
          }

          if (updatedParticles) {
            pAttr.needsUpdate = true;
            cAttr.needsUpdate = true;
          }
        }

        renderer.render(scene, camera);
        rafId = window.requestAnimationFrame(animate);
      };

      rafId = window.requestAnimationFrame(animate);

      // Strict WebGL Cleanup on Unmount
      const cacheMap = textureCacheRef.current;
      return () => {
        window.cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        cameraRef.current = null;
        actorsRef.current = [];
        malletGroupRef.current = null;

        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
            obj.geometry?.dispose();
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose());
            } else {
              obj.material?.dispose();
            }
          }
        });

        cacheMap.forEach((tex) => tex.dispose());
        cacheMap.clear();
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
        data-testid="whack-three-canvas-container"
        className="w-full h-full pointer-events-none"
        aria-hidden="true"
      />
    );
  }
);

WhackThreeArena.displayName = 'WhackThreeArena';
