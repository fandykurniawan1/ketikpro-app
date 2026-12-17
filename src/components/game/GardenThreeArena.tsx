import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';

export interface GardenThreeArenaHandle {
  syncPots: (
    pots: Array<{ potIndex: number; targetChar: string; normalizedStage: number; isFocused: boolean }>
  ) => void;
  triggerWaterAndGrow: (
    potIndex: number,
    char: string,
    newNormalizedStage: number,
    didBloom: boolean
  ) => { xPct: number; yPct: number };
  triggerTypoWilt: (potIndex: number) => void;
}

interface GardenThreeArenaProps {
  potCount: 3 | 5;
  isPaused: boolean;
}

type FlowerSpecies = 'tulip' | 'sunflower' | 'aster' | 'rose';

interface PotActor {
  root: THREE.Group;
  potBodyGroup: THREE.Group;
  plaqueMat: THREE.MeshBasicMaterial;
  focusRingMesh: THREE.Mesh;
  focusMat: THREE.MeshBasicMaterial;
  plantGroup: THREE.Group;
  seedMesh: THREE.Mesh;
  sproutGroup: THREE.Group;
  budGroup: THREE.Group;
  bloomGroup: THREE.Group;
  speciesGroups: Record<FlowerSpecies, THREE.Group>;
  species: FlowerSpecies;
  targetChar: string;
  targetStage: number; // 0 .. 1
  displayStage: number;
  springVel: number;
  isFocused: boolean;
  wiltTimer: number;
  wobbleTime: number;
  bloomCelebrateTimer: number;
  baseX: number;
  baseZ: number;
}

interface ParticleSlot {
  active: boolean;
  kind: 'water' | 'petal' | 'pollen';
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

interface ButterflyActor {
  root: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  centerX: number;
  centerZ: number;
  baseY: number;
  radius: number;
  speed: number;
  phase: number;
}

const MAX_PARTICLES = 240;
const POLLEN_COUNT = 26;
const FLOWER_SPECIES: FlowerSpecies[] = ['tulip', 'sunflower', 'aster', 'rose'];

function createPotPlaqueTexture(char: string, isFocused: boolean): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = isFocused ? '#fffbeb' : '#fefce8';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = isFocused ? '#f97316' : '#10b981';
  ctx.lineWidth = isFocused ? 24 : 18;
  ctx.strokeRect(12, 12, 232, 232);

  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, 204, 204);

  const displayChar = char === ' ' ? '␣' : char.toUpperCase();
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 148px "JetBrains Mono", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(displayChar, 128, 136);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createGlowDotTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.75)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function buildFlowerSpeciesMeshes(
  stemMat: THREE.MeshStandardMaterial
): Record<FlowerSpecies, THREE.Group> {
  // 1. Pink Tulip
  const tulip = new THREE.Group();
  const tulipMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.45 });
  const tulipInnerMat = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.5 });
  const cup = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.72), tulipMat);
  cup.rotation.x = Math.PI;
  cup.position.y = 0.25;
  cup.castShadow = true;
  tulip.add(cup);
  for (let i = 0; i < 4; i++) {
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), tulipInnerMat);
    const a = (i / 4) * Math.PI * 2;
    petal.scale.set(0.85, 1.45, 0.55);
    petal.position.set(Math.cos(a) * 0.22, 0.36, Math.sin(a) * 0.22);
    petal.rotation.y = -a;
    tulip.add(petal);
  }

  // 2. Sunny Yellow Sunflower
  const sunflower = new THREE.Group();
  const sfCenterMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const sfPetalMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
  const centerDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 16), sfCenterMat);
  centerDisc.rotation.x = Math.PI * 0.36;
  centerDisc.position.y = 0.26;
  sunflower.add(centerDisc);
  const sfPetalGeo = new THREE.SphereGeometry(0.16, 10, 8);
  for (let i = 0; i < 12; i++) {
    const petal = new THREE.Mesh(sfPetalGeo, sfPetalMat);
    const a = (i / 12) * Math.PI * 2;
    petal.scale.set(0.65, 1.85, 0.35);
    petal.position.set(Math.cos(a) * 0.46, 0.26 + Math.sin(a) * 0.12, Math.sin(a) * 0.38);
    petal.lookAt(0, 0.55, 1.5);
    sunflower.add(petal);
  }

  // 3. Violet-Blue Aster / Daisy
  const aster = new THREE.Group();
  const asterCoreMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.4 });
  const asterPetalMat = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, roughness: 0.45 });
  const asterCore = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), asterCoreMat);
  asterCore.scale.set(1, 0.7, 1);
  asterCore.position.y = 0.24;
  aster.add(asterCore);
  const asterPetalGeo = new THREE.SphereGeometry(0.16, 10, 8);
  for (let i = 0; i < 10; i++) {
    const petal = new THREE.Mesh(asterPetalGeo, asterPetalMat);
    const a = (i / 10) * Math.PI * 2;
    petal.scale.set(1.6, 0.42, 0.65);
    petal.position.set(Math.cos(a) * 0.38, 0.23, Math.sin(a) * 0.38);
    petal.rotation.y = -a;
    aster.add(petal);
  }

  // 4. Pastel Coral Rose
  const rose = new THREE.Group();
  const roseOuterMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.45 });
  const roseInnerMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.4 });
  const roseBase = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), roseOuterMat);
  roseBase.position.y = 0.24;
  rose.add(roseBase);
  for (let i = 0; i < 5; i++) {
    const swirl = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), i % 2 === 0 ? roseInnerMat : roseOuterMat);
    const a = (i / 5) * Math.PI * 2;
    swirl.scale.set(1.1, 0.9, 0.7);
    swirl.position.set(Math.cos(a) * 0.22, 0.32, Math.sin(a) * 0.22);
    rose.add(swirl);
  }

  // Add subtle calyx under each bloom
  [tulip, sunflower, aster, rose].forEach((grp) => {
    const calyx = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.22, 8), stemMat);
    calyx.rotation.x = Math.PI;
    calyx.position.y = 0.06;
    grp.add(calyx);
  });

  return { tulip, sunflower, aster, rose };
}

export const GardenThreeArena = forwardRef<GardenThreeArenaHandle, GardenThreeArenaProps>(
  ({ potCount, isPaused }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const isPausedRef = useRef(isPaused);
    isPausedRef.current = isPaused;

    const apiRef = useRef<GardenThreeArenaHandle>({
      syncPots: () => {},
      triggerWaterAndGrow: () => ({ xPct: 50, yPct: 45 }),
      triggerTypoWilt: () => {},
    });

    useImperativeHandle(ref, () => ({
      syncPots: (pots) => apiRef.current.syncPots(pots),
      triggerWaterAndGrow: (potIndex, char, newNormalizedStage, didBloom) =>
        apiRef.current.triggerWaterAndGrow(potIndex, char, newNormalizedStage, didBloom),
      triggerTypoWilt: (potIndex) => apiRef.current.triggerTypoWilt(potIndex),
    }));

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const width = container.clientWidth || 720;
      const height = container.clientHeight || 390;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xcffafe);
      scene.fog = new THREE.FogExp2(0xdcfce7, 0.024);

      const camera = new THREE.PerspectiveCamera(41, width / height, 0.1, 90);
      camera.position.set(0, 4.9, potCount === 5 ? 10.6 : 9.2);
      camera.lookAt(0, 1.05, 0);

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

      // Sunny lighting
      const hemi = new THREE.HemisphereLight(0xfef9c3, 0x4ade80, 1.18);
      scene.add(hemi);

      const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
      sunLight.position.set(6, 12, 8);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 1;
      sunLight.shadow.camera.far = 32;
      sunLight.shadow.camera.left = -9;
      sunLight.shadow.camera.right = 9;
      sunLight.shadow.camera.top = 7;
      sunLight.shadow.camera.bottom = -7;
      sunLight.shadow.bias = -0.0005;
      scene.add(sunLight);

      // Ground meadow & garden bed
      const groundMesh = new THREE.Mesh(
        new THREE.CircleGeometry(24, 48),
        new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.92 })
      );
      groundMesh.rotation.x = -Math.PI / 2;
      groundMesh.receiveShadow = true;
      scene.add(groundMesh);

      const bedWidth = potCount === 5 ? 11.2 : 8.0;
      const gardenBed = new THREE.Mesh(
        new THREE.BoxGeometry(bedWidth, 0.24, 2.8),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.95 })
      );
      gardenBed.position.set(0, 0.08, 0.25);
      gardenBed.receiveShadow = true;
      scene.add(gardenBed);

      const bedRim = new THREE.Mesh(
        new THREE.BoxGeometry(bedWidth + 0.3, 0.3, 3.1),
        new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 })
      );
      bedRim.position.set(0, 0.04, 0.25);
      bedRim.receiveShadow = true;
      scene.add(bedRim);

      // Background rolling hills
      const hillMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.95 });
      const hillGeo = new THREE.SphereGeometry(5.5, 22, 14);
      const hillCoords = [
        { x: -7.5, y: -3.2, z: -8.5, sx: 1.5, sz: 0.9 },
        { x: 0, y: -3.4, z: -10.5, sx: 2.0, sz: 1.0 },
        { x: 8.2, y: -3.1, z: -8.0, sx: 1.4, sz: 0.9 },
      ];
      hillCoords.forEach((h) => {
        const m = new THREE.Mesh(hillGeo, hillMat);
        m.position.set(h.x, h.y, h.z);
        m.scale.set(h.sx, 0.8, h.sz);
        scene.add(m);
      });

      // Wooden picket fence at the back
      const fenceGroup = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.78 });
      const railGeo = new THREE.BoxGeometry(16.5, 0.14, 0.1);
      const railTop = new THREE.Mesh(railGeo, woodMat);
      railTop.position.set(0, 1.05, -2.55);
      const railBot = new THREE.Mesh(railGeo, woodMat);
      railBot.position.set(0, 0.55, -2.55);
      fenceGroup.add(railTop, railBot);

      const picketGeo = new THREE.BoxGeometry(0.28, 1.35, 0.12);
      for (let x = -7.6; x <= 7.6; x += 0.8) {
        const p = new THREE.Mesh(picketGeo, woodMat);
        p.position.set(x, 0.68, -2.55);
        p.castShadow = true;
        fenceGroup.add(p);
      }
      scene.add(fenceGroup);

      // Sunlit bushes
      const bushMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 });
      const bushGeo = new THREE.DodecahedronGeometry(0.65, 1);
      [-6.5, -5.2, 5.2, 6.5].forEach((bx, idx) => {
        const bush = new THREE.Mesh(bushGeo, bushMat);
        bush.position.set(bx, 0.45, idx % 2 === 0 ? -1.8 : -1.2);
        bush.scale.setScalar(idx % 2 === 0 ? 1.15 : 0.9);
        bush.castShadow = true;
        scene.add(bush);
      });

      // Texture plaque cache
      const plaqueCache = new Map<string, THREE.CanvasTexture>();
      const getPlaqueTexture = (char: string, focused: boolean): THREE.CanvasTexture | null => {
        const key = `${char.toLowerCase()}__${focused ? '1' : '0'}`;
        const cached = plaqueCache.get(key);
        if (cached) return cached;
        const created = createPotPlaqueTexture(char, focused);
        if (created) plaqueCache.set(key, created);
        return created;
      };

      // Shared plant & pot materials
      const potTerraMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.62 });
      const potRimMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.58 });
      const soilMat = new THREE.MeshStandardMaterial({ color: 0x573619, roughness: 0.95 });
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 });
      const budPetalMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.45 });

      const potActors: PotActor[] = [];
      const spacing = potCount === 5 ? 2.15 : 2.55;
      const startX = -((potCount - 1) * spacing) / 2;

      for (let i = 0; i < potCount; i++) {
        const baseX = startX + i * spacing;
        const baseZ = 0.25;
        const root = new THREE.Group();
        root.position.set(baseX, 0.2, baseZ);

        // Warm glow focus ring around pot base
        const focusMat = new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0,
        });
        const focusRingMesh = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.12, 32), focusMat);
        focusRingMesh.rotation.x = -Math.PI / 2;
        focusRingMesh.position.y = 0.02;
        root.add(focusRingMesh);

        const potBodyGroup = new THREE.Group();
        root.add(potBodyGroup);

        // Terracotta pot body
        const potBase = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.54, 0.92, 20), potTerraMat);
        potBase.position.y = 0.46;
        potBase.castShadow = true;
        potBase.receiveShadow = true;
        potBodyGroup.add(potBase);

        const potRim = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.8, 0.2, 20), potRimMat);
        potRim.position.y = 0.92;
        potRim.castShadow = true;
        potBodyGroup.add(potRim);

        const soilDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 18), soilMat);
        soilDisc.position.y = 0.94;
        potBodyGroup.add(soilDisc);

        // Front Plaque
        const initTex = getPlaqueTexture('f', i === 0);
        const plaqueMat = new THREE.MeshBasicMaterial({ map: initTex ?? undefined });
        const plaqueBack = new THREE.Mesh(
          new THREE.BoxGeometry(0.76, 0.76, 0.06),
          new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
        );
        plaqueBack.position.set(0, 0.48, 0.69);
        plaqueBack.rotation.x = -0.14;
        potBodyGroup.add(plaqueBack);

        const plaqueFace = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), plaqueMat);
        plaqueFace.position.set(0, 0.48, 0.725);
        plaqueFace.rotation.x = -0.14;
        potBodyGroup.add(plaqueFace);

        // Plant Group inside pot
        const plantGroup = new THREE.Group();
        plantGroup.position.set(0, 0.97, 0);
        potBodyGroup.add(plantGroup);

        // Stage 0: Seed mound
        const seedMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 12, 10),
          new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.85 })
        );
        seedMesh.scale.set(1.2, 0.75, 1.0);
        seedMesh.position.y = 0.05;
        plantGroup.add(seedMesh);

        // Stage 1: Sprout (stem + twin leaves)
        const sproutGroup = new THREE.Group();
        const lowerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.52, 10), stemMat);
        lowerStem.position.y = 0.26;
        lowerStem.castShadow = true;
        sproutGroup.add(lowerStem);

        const leafGeo = new THREE.SphereGeometry(0.2, 10, 8);
        const leftLeaf = new THREE.Mesh(leafGeo, leafMat);
        leftLeaf.scale.set(1.4, 0.35, 0.75);
        leftLeaf.position.set(-0.24, 0.42, 0);
        leftLeaf.rotation.z = 0.35;
        const rightLeaf = new THREE.Mesh(leafGeo, leafMat);
        rightLeaf.scale.set(1.4, 0.35, 0.75);
        rightLeaf.position.set(0.24, 0.45, 0);
        rightLeaf.rotation.z = -0.35;
        sproutGroup.add(leftLeaf, rightLeaf);
        plantGroup.add(sproutGroup);

        // Stage 2: Bud (tall stem + upper leaves + small bud)
        const budGroup = new THREE.Group();
        const upperStem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.78, 10), stemMat);
        upperStem.position.y = 0.72;
        upperStem.castShadow = true;
        budGroup.add(upperStem);

        const upperLeaf = new THREE.Mesh(leafGeo, leafMat);
        upperLeaf.scale.set(1.3, 0.35, 0.7);
        upperLeaf.position.set(0, 0.76, 0.22);
        upperLeaf.rotation.x = 0.4;
        budGroup.add(upperLeaf);

        const budHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), budPetalMat);
        budHead.scale.set(0.85, 1.35, 0.85);
        budHead.position.y = 1.15;
        budGroup.add(budHead);
        plantGroup.add(budGroup);

        // Stage 3: Full bloom (4 interchangeable flower species)
        const bloomGroup = new THREE.Group();
        bloomGroup.position.y = 1.18;
        const speciesGroups = buildFlowerSpeciesMeshes(stemMat);
        (Object.keys(speciesGroups) as FlowerSpecies[]).forEach((sp) => {
          speciesGroups[sp].visible = sp === FLOWER_SPECIES[i % FLOWER_SPECIES.length];
          bloomGroup.add(speciesGroups[sp]);
        });
        plantGroup.add(bloomGroup);

        scene.add(root);
        potActors.push({
          root,
          potBodyGroup,
          plaqueMat,
          focusRingMesh,
          focusMat,
          plantGroup,
          seedMesh,
          sproutGroup,
          budGroup,
          bloomGroup,
          speciesGroups,
          species: FLOWER_SPECIES[i % FLOWER_SPECIES.length]!,
          targetChar: 'f',
          targetStage: 0,
          displayStage: 0,
          springVel: 0,
          isFocused: i === 0,
          wiltTimer: 0,
          wobbleTime: 0,
          bloomCelebrateTimer: 0,
          baseX,
          baseZ,
        });
      }

      // 3D Watering Can (Gembor) that flies & tilts above pot when watered
      const wateringCan = new THREE.Group();
      const canMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.15 });
      const canTrimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
      const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.52, 16), canMat);
      canBody.castShadow = true;
      wateringCan.add(canBody);
      const canHandle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 16, Math.PI), canTrimMat);
      canHandle.rotation.z = -Math.PI / 2;
      canHandle.position.set(0.28, 0.06, 0);
      wateringCan.add(canHandle);
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.56, 10), canMat);
      spout.position.set(-0.42, 0.1, 0);
      spout.rotation.z = 0.72;
      wateringCan.add(spout);
      const roseHead = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.06, 0.1, 10), canTrimMat);
      roseHead.position.set(-0.62, 0.3, 0);
      roseHead.rotation.z = 0.72;
      wateringCan.add(roseHead);

      wateringCan.position.set(0, 3.8, 0.5);
      wateringCan.visible = false;
      scene.add(wateringCan);

      let canTimer = 0;
      let canTargetX = 0;
      let canTargetZ = 0.3;

      // 2 Animated Butterflies
      const butterflies: ButterflyActor[] = [];
      const bColors = [0xf472b6, 0xfbbf24];
      const wingGeo = new THREE.PlaneGeometry(0.22, 0.18);
      for (let b = 0; b < 2; b++) {
        const bRoot = new THREE.Group();
        const wingMat = new THREE.MeshBasicMaterial({
          color: bColors[b]!,
          side: THREE.DoubleSide,
        });
        const lw = new THREE.Mesh(wingGeo, wingMat);
        lw.position.x = -0.11;
        const rw = new THREE.Mesh(wingGeo, wingMat);
        rw.position.x = 0.11;
        bRoot.add(lw, rw);
        scene.add(bRoot);
        butterflies.push({
          root: bRoot,
          leftWing: lw,
          rightWing: rw,
          centerX: b === 0 ? -1.8 : 1.9,
          centerZ: b === 0 ? -0.4 : 0.6,
          baseY: 2.35 + b * 0.45,
          radius: 1.5 + b * 0.5,
          speed: 0.75 + b * 0.25,
          phase: b * Math.PI,
        });
      }

      // Unified Particle System (Water droplets + Bloom petals/stars + Floating pollen)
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

      // Seed permanent gentle pollen slots at indices 0 .. POLLEN_COUNT-1
      for (let p = 0; p < POLLEN_COUNT; p++) {
        const slot = particles[p]!;
        slot.active = true;
        slot.kind = 'pollen';
        slot.x = (Math.random() - 0.5) * 10;
        slot.y = 0.6 + Math.random() * 3.0;
        slot.z = (Math.random() - 0.5) * 4;
        slot.vx = (Math.random() - 0.5) * 0.18;
        slot.vy = 0.05 + Math.random() * 0.1;
        slot.vz = (Math.random() - 0.5) * 0.14;
        slot.age = Math.random() * 5;
        slot.life = 999;
        slot.r = 1.0;
        slot.g = 0.94;
        slot.b = 0.55;
      }

      const pPos = new Float32Array(MAX_PARTICLES * 3);
      const pCol = new Float32Array(MAX_PARTICLES * 3);
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
      const dotTex = createGlowDotTexture();
      const pMat = new THREE.PointsMaterial({
        size: 0.24,
        map: dotTex ?? undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      });
      const pointsMesh = new THREE.Points(pGeo, pMat);
      scene.add(pointsMesh);

      const spawnBurst = (
        kind: 'water' | 'petal',
        originX: number,
        originY: number,
        originZ: number,
        count: number
      ) => {
        let spawned = 0;
        for (let i = POLLEN_COUNT; i < MAX_PARTICLES && spawned < count; i++) {
          const s = particles[i]!;
          if (s.active) continue;
          s.active = true;
          s.kind = kind;
          s.age = 0;
          if (kind === 'water') {
            s.x = originX + (Math.random() - 0.5) * 0.35;
            s.y = originY + Math.random() * 0.25;
            s.z = originZ + (Math.random() - 0.5) * 0.25;
            s.vx = (Math.random() - 0.5) * 0.8;
            s.vy = -1.6 - Math.random() * 1.4;
            s.vz = (Math.random() - 0.5) * 0.8;
            s.life = 0.55 + Math.random() * 0.2;
            s.r = 0.22;
            s.g = 0.78;
            s.b = 0.98;
          } else {
            const angle = Math.random() * Math.PI * 2;
            const speed = 1.2 + Math.random() * 2.2;
            s.x = originX;
            s.y = originY;
            s.z = originZ;
            s.vx = Math.cos(angle) * speed;
            s.vy = 1.8 + Math.random() * 2.4;
            s.vz = Math.sin(angle) * speed;
            s.life = 0.75 + Math.random() * 0.45;
            // Warm flower petal colors
            const palette = [
              [0.98, 0.45, 0.55],
              [0.98, 0.84, 0.22],
              [0.68, 0.45, 0.98],
              [0.98, 0.65, 0.38],
            ];
            const c = palette[spawned % palette.length]!;
            s.r = c[0]!;
            s.g = c[1]!;
            s.b = c[2]!;
          }
          spawned++;
        }
      };

      const projectPotScreen = (actor: PotActor): { xPct: number; yPct: number } => {
        const v = new THREE.Vector3(actor.baseX, 2.55, actor.baseZ);
        v.project(camera);
        return {
          xPct: Math.min(90, Math.max(10, ((v.x + 1) * 0.5) * 100)),
          yPct: Math.min(72, Math.max(12, ((1 - v.y) * 0.5) * 100)),
        };
      };

      const applySpeciesToActor = (actor: PotActor, sp: FlowerSpecies) => {
        actor.species = sp;
        FLOWER_SPECIES.forEach((key) => {
          actor.speciesGroups[key].visible = key === sp;
        });
      };

      let bloomCounter = 0;
      const pendingTimers: number[] = [];

      apiRef.current = {
        syncPots: (pots) => {
          pots.forEach((p) => {
            const actor = potActors[p.potIndex];
            if (!actor) return;
            const cleanChar = p.targetChar.toLowerCase();
            if (actor.targetChar !== cleanChar || actor.isFocused !== p.isFocused) {
              actor.targetChar = cleanChar;
              actor.isFocused = p.isFocused;
              const tex = getPlaqueTexture(cleanChar, p.isFocused);
              if (tex) {
                actor.plaqueMat.map = tex;
                actor.plaqueMat.needsUpdate = true;
              }
            }
            if (actor.bloomCelebrateTimer <= 0.25) {
              actor.targetStage = p.normalizedStage;
            }
          });
        },
        triggerWaterAndGrow: (potIndex, char, newNormalizedStage, didBloom) => {
          const actor = potActors[potIndex];
          if (!actor) return { xPct: 50, yPct: 45 };

          // Trigger watering can above this pot
          canTargetX = actor.baseX + 0.85;
          canTargetZ = actor.baseZ + 0.25;
          canTimer = 0.65;
          wateringCan.visible = true;
          spawnBurst('water', actor.baseX, 2.35, actor.baseZ, 18);

          actor.springVel = 3.2;

          if (didBloom) {
            actor.displayStage = 1.0;
            actor.targetStage = 1.0;
            actor.bloomCelebrateTimer = 0.65;
            spawnBurst('petal', actor.baseX, 2.15, actor.baseZ, 30);
            bloomCounter += 1;
            const nextSp = FLOWER_SPECIES[(potIndex + bloomCounter) % FLOWER_SPECIES.length]!;
            const tid = window.setTimeout(() => {
              actor.targetStage = newNormalizedStage;
              applySpeciesToActor(actor, nextSp);
            }, 380);
            pendingTimers.push(tid);
          } else {
            actor.targetStage = newNormalizedStage;
          }

          const cleanChar = char.toLowerCase();
          actor.targetChar = cleanChar;
          const tex = getPlaqueTexture(cleanChar, actor.isFocused);
          if (tex) {
            actor.plaqueMat.map = tex;
            actor.plaqueMat.needsUpdate = true;
          }

          return projectPotScreen(actor);
        },
        triggerTypoWilt: (potIndex) => {
          const actor = potActors[potIndex];
          if (!actor) return;
          actor.wiltTimer = 0.42;
          actor.wobbleTime = 0.36;
        },
      };

      const resizeObserver = new ResizeObserver(() => {
        if (!container) return;
        const w = container.clientWidth || 720;
        const h = container.clientHeight || 390;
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
        const rawDt = (now - prevTime) / 1000;
        prevTime = now;
        const dt = Math.min(0.05, rawDt);

        if (!isPausedRef.current) {
          totalTime += dt;

          // Watering can motion
          if (canTimer > 0) {
            canTimer = Math.max(0, canTimer - dt);
            wateringCan.position.x += (canTargetX - wateringCan.position.x) * Math.min(1, dt * 12);
            wateringCan.position.y += (2.85 - wateringCan.position.y) * Math.min(1, dt * 12);
            wateringCan.position.z += (canTargetZ - wateringCan.position.z) * Math.min(1, dt * 12);
            wateringCan.rotation.z = THREE.MathUtils.lerp(
              wateringCan.rotation.z,
              canTimer > 0.15 ? 0.58 : 0.1,
              Math.min(1, dt * 12)
            );
            if (canTimer === 0) wateringCan.visible = false;
          }

          // Butterflies flight
          butterflies.forEach((b) => {
            const t = totalTime * b.speed + b.phase;
            b.root.position.set(
              b.centerX + Math.cos(t) * b.radius,
              b.baseY + Math.sin(t * 2.1) * 0.28,
              b.centerZ + Math.sin(t * 0.8) * (b.radius * 0.55)
            );
            b.root.rotation.y = -t;
            const flap = Math.sin(totalTime * 14 + b.phase) * 0.72;
            b.leftWing.rotation.z = flap;
            b.rightWing.rotation.z = -flap;
          });

          // Pots & Flower Growth Spring Physics
          potActors.forEach((actor, idx) => {
            // Spring towards targetStage
            const diff = actor.targetStage - actor.displayStage;
            actor.springVel += diff * 34 * dt;
            actor.springVel *= Math.exp(-9 * dt);
            actor.displayStage = Math.max(0, actor.displayStage + actor.springVel * dt);

            const s = actor.displayStage;

            // Seed visible early, fades as sprout grows
            const seedScale = s < 0.28 ? 1 : Math.max(0, 1 - (s - 0.28) * 3.5);
            actor.seedMesh.visible = seedScale > 0.02;
            actor.seedMesh.scale.setScalar(seedScale);

            // Sprout grows from s=0.18..0.5
            const sproutScale = s <= 0.1 ? 0.01 : Math.min(1.08, (s - 0.1) * 2.4);
            actor.sproutGroup.visible = s > 0.12;
            actor.sproutGroup.scale.setScalar(Math.max(0.01, sproutScale));

            // Bud grows from s=0.45..0.85
            const budScale = s <= 0.42 ? 0.01 : Math.min(1.08, (s - 0.42) * 2.6);
            actor.budGroup.visible = s > 0.45 && s < 0.96;
            actor.budGroup.scale.setScalar(Math.max(0.01, budScale));

            // Full Bloom above 0.88 or celebrating
            const bloomActive = s >= 0.88 || actor.bloomCelebrateTimer > 0;
            actor.bloomGroup.visible = bloomActive;
            if (bloomActive) {
              const bScale =
                actor.bloomCelebrateTimer > 0
                  ? 1 + Math.sin(actor.bloomCelebrateTimer * 12) * 0.22
                  : Math.min(1.15, (s - 0.85) * 7.2);
              actor.bloomGroup.scale.setScalar(Math.max(0.1, bScale));
              actor.bloomGroup.rotation.y = Math.sin(totalTime * 1.4 + idx) * 0.18;
            }
            if (actor.bloomCelebrateTimer > 0) {
              actor.bloomCelebrateTimer = Math.max(0, actor.bloomCelebrateTimer - dt);
            }

            // Gentle breeze sway + typo wilt droop
            let wiltTilt = 0;
            if (actor.wiltTimer > 0) {
              actor.wiltTimer = Math.max(0, actor.wiltTimer - dt);
              wiltTilt = Math.sin((actor.wiltTimer / 0.42) * Math.PI) * 0.26;
            }
            actor.plantGroup.rotation.z =
              Math.sin(totalTime * 1.9 + idx * 1.3) * 0.045 + wiltTilt;
            actor.plantGroup.rotation.x = wiltTilt * 0.65;

            if (actor.wobbleTime > 0) {
              actor.wobbleTime = Math.max(0, actor.wobbleTime - dt);
              actor.potBodyGroup.rotation.z = Math.sin(actor.wobbleTime * 38) * 0.09;
            } else {
              actor.potBodyGroup.rotation.z = 0;
            }

            // Focus halo pulse
            if (actor.isFocused) {
              actor.focusMat.opacity = 0.52 + Math.sin(totalTime * 5) * 0.22;
              const ringS = 1 + Math.sin(totalTime * 4) * 0.05;
              actor.focusRingMesh.scale.setScalar(ringS);
            } else {
              actor.focusMat.opacity = 0;
            }
          });

          // Particles update
          for (let i = 0; i < MAX_PARTICLES; i++) {
            const p = particles[i]!;
            if (!p.active) {
              pPos[i * 3] = 0;
              pPos[i * 3 + 1] = -30;
              pPos[i * 3 + 2] = 0;
              continue;
            }

            if (p.kind === 'pollen') {
              p.x += Math.sin(totalTime * 0.9 + i) * 0.004 + p.vx * dt;
              p.y += p.vy * dt;
              p.z += p.vz * dt;
              if (p.y > 4.2) p.y = 0.4;
              if (p.x > 5.5) p.x = -5.5;
              if (p.x < -5.5) p.x = 5.5;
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
              p.vy -= (p.kind === 'water' ? 6.5 : 4.2) * dt;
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
        pendingTimers.forEach((id) => window.clearTimeout(id));
        resizeObserver.disconnect();
        plaqueCache.forEach((tex) => tex.dispose());
        plaqueCache.clear();
        dotTex?.dispose();
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
            obj.geometry?.dispose();
            const mat = obj.material;
            if (Array.isArray(mat)) {
              mat.forEach((m) => m.dispose());
            } else if (mat) {
              mat.dispose();
            }
          }
        });
        renderer.dispose();
      };
    }, [potCount]);

    return (
      <div
        ref={containerRef}
        data-testid="letter-garden-three-canvas"
        className="w-full h-[330px] sm:h-[395px] rounded-2xl overflow-hidden bg-gradient-to-b from-sky-200 to-emerald-100"
      />
    );
  }
);

GardenThreeArena.displayName = 'GardenThreeArena';
