import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { HitState } from '@/types/typing';
import { fingerMap, keyFor } from '@/core/constants/curriculum';
import {
  FINGER_SLOT_SPECS,
  FINGER_THREE_PALETTE,
  resolveFingerSlotForKey,
  type FingerSlotId,
} from '@/core/engine/lessonKeyboardHelpers';
import {
  buildHumanHandSvgPaths,
  buildProceduralHand,
  projectHandToScreen,
  SLOT_TO_HAND_CHAIN,
  updateProceduralHandRig,
  type FingerChainName,
  type FingerChainRig,
  type FingerTargetInput,
} from './proceduralHands3D';

function createRoundedBoxGeo(
  width: number,
  height: number,
  depth: number,
  cornerRadius: number,
  bevelSize = 0.06
): THREE.ExtrudeGeometry {
  const w = Math.max(0.1, width - bevelSize * 2);
  const d = Math.max(0.1, depth - bevelSize * 2);
  const r = Math.min(cornerRadius, w * 0.4, d * 0.4);
  const x = -w / 2;
  const y = -d / 2;

  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + d - r);
  shape.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  shape.lineTo(x + r, y + d);
  shape.quadraticCurveTo(x, y + d, x, y + d - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  const extrudeDepth = Math.max(0.02, height - bevelSize * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 3,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return geo;
}

interface KeyboardThree3DProps {
  nextChar: string;
  hit: HitState | null;
  isDone?: boolean;
  showHints?: boolean;
  showHands?: boolean;
  newKeys?: string[];
}

interface KeySpec3D {
  id: string;
  label: string;
  subLabel?: string;
  widthU: number;
  finger: number;
  isBump?: boolean;
}

const KEYBOARD_ROWS_3D: KeySpec3D[][] = [
  [
    { id: '`', label: '`', subLabel: '~', widthU: 1, finger: 0 },
    { id: '1', label: '1', subLabel: '!', widthU: 1, finger: 0 },
    { id: '2', label: '2', subLabel: '@', widthU: 1, finger: 1 },
    { id: '3', label: '3', subLabel: '#', widthU: 1, finger: 2 },
    { id: '4', label: '4', subLabel: '$', widthU: 1, finger: 3 },
    { id: '5', label: '5', subLabel: '%', widthU: 1, finger: 3 },
    { id: '6', label: '6', subLabel: '^', widthU: 1, finger: 5 },
    { id: '7', label: '7', subLabel: '&', widthU: 1, finger: 5 },
    { id: '8', label: '8', subLabel: '*', widthU: 1, finger: 6 },
    { id: '9', label: '9', subLabel: '(', widthU: 1, finger: 7 },
    { id: '0', label: '0', subLabel: ')', widthU: 1, finger: 8 },
    { id: '-', label: '-', subLabel: '_', widthU: 1, finger: 8 },
    { id: '=', label: '=', subLabel: '+', widthU: 1, finger: 8 },
    { id: 'Backspace', label: '⌫', widthU: 2, finger: 8 },
  ],
  [
    { id: 'Tab', label: 'Tab', widthU: 1.5, finger: 0 },
    { id: 'q', label: 'Q', widthU: 1, finger: 0 },
    { id: 'w', label: 'W', widthU: 1, finger: 1 },
    { id: 'e', label: 'E', widthU: 1, finger: 2 },
    { id: 'r', label: 'R', widthU: 1, finger: 3 },
    { id: 't', label: 'T', widthU: 1, finger: 3 },
    { id: 'y', label: 'Y', widthU: 1, finger: 5 },
    { id: 'u', label: 'U', widthU: 1, finger: 5 },
    { id: 'i', label: 'I', widthU: 1, finger: 6 },
    { id: 'o', label: 'O', widthU: 1, finger: 7 },
    { id: 'p', label: 'P', widthU: 1, finger: 8 },
    { id: '[', label: '[', subLabel: '{', widthU: 1, finger: 8 },
    { id: ']', label: ']', subLabel: '}', widthU: 1, finger: 8 },
    { id: '\\', label: '\\', subLabel: '|', widthU: 1.5, finger: 8 },
  ],
  [
    { id: 'Caps', label: 'Caps', widthU: 1.75, finger: 0 },
    { id: 'a', label: 'A', widthU: 1, finger: 0 },
    { id: 's', label: 'S', widthU: 1, finger: 1 },
    { id: 'd', label: 'D', widthU: 1, finger: 2 },
    { id: 'f', label: 'F', widthU: 1, finger: 3, isBump: true },
    { id: 'g', label: 'G', widthU: 1, finger: 3 },
    { id: 'h', label: 'H', widthU: 1, finger: 5 },
    { id: 'j', label: 'J', widthU: 1, finger: 5, isBump: true },
    { id: 'k', label: 'K', widthU: 1, finger: 6 },
    { id: 'l', label: 'L', widthU: 1, finger: 7 },
    { id: ';', label: ';', subLabel: ':', widthU: 1, finger: 8 },
    { id: "'", label: "'", subLabel: '"', widthU: 1, finger: 8 },
    { id: '\n', label: 'Enter ↵', widthU: 2.25, finger: 8 },
  ],
  [
    { id: 'ShiftL', label: 'Shift ⇧', widthU: 2.25, finger: 0 },
    { id: 'z', label: 'Z', widthU: 1, finger: 0 },
    { id: 'x', label: 'X', widthU: 1, finger: 1 },
    { id: 'c', label: 'C', widthU: 1, finger: 2 },
    { id: 'v', label: 'V', widthU: 1, finger: 3 },
    { id: 'b', label: 'B', widthU: 1, finger: 3 },
    { id: 'n', label: 'N', widthU: 1, finger: 5 },
    { id: 'm', label: 'M', widthU: 1, finger: 5 },
    { id: ',', label: ',', subLabel: '<', widthU: 1, finger: 6 },
    { id: '.', label: '.', subLabel: '>', widthU: 1, finger: 7 },
    { id: '/', label: '/', subLabel: '?', widthU: 1, finger: 8 },
    { id: 'ShiftR', label: 'Shift ⇧', widthU: 2.75, finger: 8 },
  ],
  [
    { id: 'CtrlL', label: 'Ctrl', widthU: 1.5, finger: 0 },
    { id: 'Win', label: '⊞', widthU: 1.25, finger: 0 },
    { id: 'AltL', label: 'Alt', widthU: 1.25, finger: 4 },
    { id: ' ', label: 'SPASI', widthU: 6.75, finger: 4 },
    { id: 'AltR', label: 'Alt', widthU: 1.25, finger: 4 },
    { id: 'Fn', label: 'Fn', widthU: 1.25, finger: 8 },
    { id: 'CtrlR', label: 'Ctrl', widthU: 1.75, finger: 8 },
  ],
];

interface KeycapRuntime {
  id: string;
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  faceMat: THREE.MeshStandardMaterial;
  baseX: number;
  baseY: number;
  baseZ: number;
  borderHex: number;
  pressOffset: number;
  pressVel: number;
  shakeTimer: number;
  errorFlash: number;
}

interface RippleEffect3D {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  life: number;
}

interface BurstParticle3D {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  age: number;
  life: number;
}

function createKeycapLegendTexture(spec: KeySpec3D): THREE.CanvasTexture {
  const palette = FINGER_THREE_PALETTE[spec.finger] ?? FINGER_THREE_PALETTE[4]!;
  const isWide = spec.widthU >= 2;
  const cw = isWide ? 512 : 256;
  const ch = 256;

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, palette.pastelHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    ctx.strokeStyle = palette.borderHex;
    ctx.lineWidth = isWide ? 14 : 12;
    ctx.beginPath();
    ctx.roundRect(12, 12, cw - 24, ch - 24, 34);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.beginPath();
    ctx.roundRect(26, 22, cw - 52, 30, 14);
    ctx.fill();

    ctx.fillStyle = palette.textHex;
    if (spec.subLabel) {
      ctx.font = '800 52px "JetBrains Mono", "Space Grotesk", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(spec.subLabel, 34, 30);

      ctx.font = '900 88px "JetBrains Mono", "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(spec.label, cw / 2 + 6, ch / 2 + 24);
    } else {
      const fontSize = spec.label.length > 3 ? 64 : spec.label.length > 1 ? 74 : 114;
      ctx.font = `900 ${fontSize}px "JetBrains Mono", "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(spec.label, cw / 2, ch / 2 + 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.5, 'rgba(253, 224, 71, 0.55)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const KeyboardThree3D: React.FC<KeyboardThree3DProps> = ({
  nextChar,
  hit,
  isDone = false,
  showHints = true,
  showHands = true,
  newKeys,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgOverlayRef = useRef<SVGSVGElement | null>(null);
  const leftHandOutlineRef = useRef<SVGPathElement | null>(null);
  const leftHandDetailsRef = useRef<SVGPathElement | null>(null);
  const leftActiveFingerRef = useRef<SVGPathElement | null>(null);
  const rightHandOutlineRef = useRef<SVGPathElement | null>(null);
  const rightHandDetailsRef = useRef<SVGPathElement | null>(null);
  const rightActiveFingerRef = useRef<SVGPathElement | null>(null);

  const nextCharRef = useRef(nextChar);
  const hitRef = useRef<HitState | null>(hit);
  const isDoneRef = useRef(isDone);
  const showHintsRef = useRef(showHints);
  const showHandsRef = useRef(showHands);
  const newKeysRef = useRef<string[]>(newKeys ?? []);

  useEffect(() => {
    nextCharRef.current = nextChar;
  }, [nextChar]);

  useEffect(() => {
    hitRef.current = hit;
  }, [hit]);

  useEffect(() => {
    isDoneRef.current = isDone;
  }, [isDone]);

  useEffect(() => {
    showHintsRef.current = showHints;
  }, [showHints]);

  useEffect(() => {
    showHandsRef.current = showHands;
  }, [showHands]);

  useEffect(() => {
    newKeysRef.current = (newKeys ?? []).map((k) => k.toLowerCase());
  }, [newKeys]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let canvasW = Math.max(container.clientWidth || 720, 300);
    let canvasH = Math.max(container.clientHeight || 280, 180);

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

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(canvasW, canvasH);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fov = 36;
    const camera = new THREE.PerspectiveCamera(fov, canvasW / canvasH, 0.1, 100);

    const updateCameraFit = (w: number, h: number) => {
      canvasW = w;
      canvasH = h;
      const aspect = Math.max(w / Math.max(h, 1), 0.7);
      const halfFovRad = (fov * Math.PI) / 360;
      const distForWidth = 17.8 / (2 * Math.tan(halfFovRad) * aspect);
      const distForHeight = 8.4 / (2 * Math.tan(halfFovRad));
      const dist = Math.max(distForWidth, distForHeight, 11.4);
      camera.aspect = aspect;
      camera.position.set(0, dist * 0.78, dist * 0.65);
      camera.lookAt(0, -0.05, 0.85);
      camera.updateProjectionMatrix();
    };
    updateCameraFit(canvasW, canvasH);

    // Warm cheerful lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0xfed7aa, 1.35);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.05);
    keyLight.position.set(5, 14, 9);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.45);
    fillLight.position.set(-8, 8, -4);
    scene.add(fillLight);

    // Keyboard Tray & Recessed Bed
    const keyboardGroup = new THREE.Group();
    scene.add(keyboardGroup);

    const trayGeo = createRoundedBoxGeo(16.6, 0.56, 6.05, 0.35, 0.12);
    const trayMat = new THREE.MeshStandardMaterial({
      color: 0xfff3e0,
      roughness: 0.45,
      metalness: 0.05,
    });
    const trayMesh = new THREE.Mesh(trayGeo, trayMat);
    trayMesh.position.set(0, -0.28, 0.04);
    keyboardGroup.add(trayMesh);

    const bedGeo = createRoundedBoxGeo(15.75, 0.14, 5.45, 0.2, 0.04);
    const bedMat = new THREE.MeshStandardMaterial({
      color: 0xf4e3cc,
      roughness: 0.65,
      metalness: 0.02,
    });
    const bedMesh = new THREE.Mesh(bedGeo, bedMat);
    bedMesh.position.set(0, -0.01, 0.04);
    keyboardGroup.add(bedMesh);

    // Build 5-row QWERTY 3D Keycaps
    const unitStep = 1.03;
    const rowStep = 1.03;
    const keyHeight = 0.42;
    const keyDepth = 0.88;
    const totalWidthU = 15;
    const startX = -((totalWidthU - 1) * unitStep) / 2 - 0.51;
    const startZ = -((KEYBOARD_ROWS_3D.length - 1) * rowStep) / 2 + 0.04;

    const cachedBodyGeos = new Map<number, THREE.ExtrudeGeometry>();
    const cachedFaceGeos = new Map<number, THREE.PlaneGeometry>();
    const bumpGeo = createRoundedBoxGeo(0.32, 0.06, 0.065, 0.02, 0.012);
    const bumpMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.25,
      roughness: 0.25,
    });

    const texturesToDispose: THREE.Texture[] = [];
    const keycapsById = new Map<string, KeycapRuntime>();

    KEYBOARD_ROWS_3D.forEach((row, rIdx) => {
      let cursorU = 0;
      const z = startZ + rIdx * rowStep;

      row.forEach((spec) => {
        const keyW = spec.widthU * unitStep - 0.1;
        const centerX = startX + (cursorU + spec.widthU / 2) * unitStep;
        cursorU += spec.widthU;

        let bodyGeo = cachedBodyGeos.get(spec.widthU);
        if (!bodyGeo) {
          bodyGeo = createRoundedBoxGeo(keyW, keyHeight, keyDepth, 0.12, 0.07);
          cachedBodyGeos.set(spec.widthU, bodyGeo);
        }

        let faceGeo = cachedFaceGeos.get(spec.widthU);
        if (!faceGeo) {
          faceGeo = new THREE.PlaneGeometry(keyW - 0.14, keyDepth - 0.14);
          cachedFaceGeos.set(spec.widthU, faceGeo);
        }

        const palette = FINGER_THREE_PALETTE[spec.finger] ?? FINGER_THREE_PALETTE[4]!;
        const borderNum = new THREE.Color(palette.borderHex).getHex();

        const bodyMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(palette.pastelHex).lerp(new THREE.Color(palette.borderHex), 0.22),
          emissive: new THREE.Color(borderNum),
          emissiveIntensity: 0.04,
          roughness: 0.35,
          metalness: 0.05,
        });

        const tex = createKeycapLegendTexture(spec);
        texturesToDispose.push(tex);
        const faceMat = new THREE.MeshStandardMaterial({
          map: tex,
          emissive: new THREE.Color(borderNum),
          emissiveIntensity: 0.04,
          roughness: 0.28,
          metalness: 0.02,
        });

        const capGroup = new THREE.Group();
        const baseY = 0.22;
        capGroup.position.set(centerX, baseY, z);

        const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
        capGroup.add(bodyMesh);

        const faceMesh = new THREE.Mesh(faceGeo, faceMat);
        faceMesh.rotation.x = -Math.PI / 2;
        faceMesh.position.y = keyHeight / 2 + 0.004;
        capGroup.add(faceMesh);

        if (spec.isBump) {
          const bumpMesh = new THREE.Mesh(bumpGeo, bumpMat);
          bumpMesh.position.set(0, keyHeight / 2 + 0.024, 0.26);
          capGroup.add(bumpMesh);
        }

        keyboardGroup.add(capGroup);
        keycapsById.set(spec.id.toLowerCase(), {
          id: spec.id,
          group: capGroup,
          bodyMat,
          faceMat,
          baseX: centerX,
          baseY,
          baseZ: z,
          borderHex: borderNum,
          pressOffset: 0,
          pressVel: 0,
          shakeTimer: 0,
          errorFlash: 0,
        });
      });
    });

    // Floating target halo ring above target key
    const haloGeo = new THREE.RingGeometry(0.46, 0.58, 28);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
    });
    const targetHalo = new THREE.Mesh(haloGeo, haloMat);
    targetHalo.rotation.x = -Math.PI / 2;
    targetHalo.position.y = 0.5;
    targetHalo.renderOrder = 2;
    keyboardGroup.add(targetHalo);

    // Subtle floating pastel background particles
    const bgCount = 46;
    const bgPos = new Float32Array(bgCount * 3);
    const bgCols = new Float32Array(bgCount * 3);
    const bgPal = [
      new THREE.Color('#fb923c'),
      new THREE.Color('#38bdf8'),
      new THREE.Color('#34d399'),
      new THREE.Color('#f472b6'),
      new THREE.Color('#fbbf24'),
    ];
    for (let i = 0; i < bgCount; i++) {
      bgPos[i * 3] = (Math.random() - 0.5) * 20;
      bgPos[i * 3 + 1] = 1 + Math.random() * 5.5;
      bgPos[i * 3 + 2] = -3.8 - Math.random() * 5;
      const c = bgPal[i % bgPal.length]!;
      bgCols[i * 3] = c.r;
      bgCols[i * 3 + 1] = c.g;
      bgCols[i * 3 + 2] = c.b;
    }
    const bgGeo = new THREE.BufferGeometry();
    bgGeo.setAttribute('position', new THREE.BufferAttribute(bgPos, 3));
    bgGeo.setAttribute('color', new THREE.BufferAttribute(bgCols, 3));
    const glowTex = createGlowSpriteTexture();
    texturesToDispose.push(glowTex);
    const bgMat = new THREE.PointsMaterial({
      size: 0.42,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const bgParticles = new THREE.Points(bgGeo, bgMat);
    scene.add(bgParticles);

    // Transient Ripple Rings & Star/Confetti Particles
    const rippleGeo = new THREE.RingGeometry(0.32, 0.44, 24);
    const starGeo = new THREE.OctahedronGeometry(0.11, 0);
    const confettiGeo = new THREE.PlaneGeometry(0.22, 0.14);
    const ripples: RippleEffect3D[] = [];
    const bursts: BurstParticle3D[] = [];
    const fxPalette = [0xfb923c, 0xfbbf24, 0x34d399, 0x38bdf8, 0xf472b6, 0xa855f7];

    const spawnRippleAt = (x: number, y: number, z: number, colorHex: number) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      });
      const mesh = new THREE.Mesh(rippleGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, y + 0.25, z);
      mesh.renderOrder = 3;
      keyboardGroup.add(mesh);
      ripples.push({ mesh, mat, age: 0, life: 0.42 });
    };

    const spawnStarBurstAt = (x: number, y: number, z: number) => {
      for (let i = 0; i < 8; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: fxPalette[i % fxPalette.length]!,
          transparent: true,
          opacity: 0.95,
        });
        const mesh = new THREE.Mesh(starGeo, mat);
        mesh.position.set(x, y + 0.3, z);
        mesh.renderOrder = 4;
        const angle = (i / 8) * Math.PI * 2 + Math.random() * 0.4;
        const speed = 1.4 + Math.random() * 1.4;
        keyboardGroup.add(mesh);
        bursts.push({
          mesh,
          mat,
          vx: Math.cos(angle) * speed,
          vy: 2.8 + Math.random() * 1.6,
          vz: Math.sin(angle) * speed,
          spin: (Math.random() - 0.5) * 10,
          age: 0,
          life: 0.55,
        });
      }
    };

    const spawnCompletionConfetti = () => {
      for (let i = 0; i < 46; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: fxPalette[i % fxPalette.length]!,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.95,
        });
        const mesh = new THREE.Mesh(confettiGeo, mat);
        mesh.position.set((Math.random() - 0.5) * 13, 0.5, (Math.random() - 0.5) * 4);
        mesh.renderOrder = 4;
        keyboardGroup.add(mesh);
        bursts.push({
          mesh,
          mat,
          vx: (Math.random() - 0.5) * 4.5,
          vy: 5.5 + Math.random() * 3.8,
          vz: (Math.random() - 0.5) * 3.2,
          spin: (Math.random() - 0.5) * 12,
          age: 0,
          life: 1.8 + Math.random() * 0.6,
        });
      }
    };

    // Procedural 3D Rigged Hands skeleton (drives spring-physics 3D joint positions projected smoothly to human anatomical SVG silhouette)
    const leftHand = buildProceduralHand('left');
    const rightHand = buildProceduralHand('right');
    leftHand.root.visible = false;
    rightHand.root.visible = false;
    keyboardGroup.add(leftHand.root);
    keyboardGroup.add(rightHand.root);

    const capA = keycapsById.get('a');
    const capD = keycapsById.get('d');
    const capF = keycapsById.get('f');
    const capJ = keycapsById.get('j');
    const capSemi = keycapsById.get(';');
    const tmpUnitA = new THREE.Vector3();
    const tmpUnitB = new THREE.Vector3();

    if (capA && capF) {
      leftHand.restWristPos.set((capA.baseX + capF.baseX) * 0.5 - 0.1, 1.14, capF.baseZ + 2.1);
      leftHand.curWristPos.copy(leftHand.restWristPos);
      leftHand.wristGroup.position.copy(leftHand.restWristPos);
    }
    if (capJ && capSemi) {
      rightHand.restWristPos.set((capJ.baseX + capSemi.baseX) * 0.5 + 0.1, 1.14, capJ.baseZ + 2.1);
      rightHand.curWristPos.copy(rightHand.restWristPos);
      rightHand.wristGroup.position.copy(rightHand.restWristPos);
    }

    const resolveRigFinger = (slot: FingerSlotId | null): FingerChainRig | undefined => {
      if (!slot) return undefined;
      const mapped = SLOT_TO_HAND_CHAIN[slot];
      if (!mapped) return undefined;
      return mapped.hand === 'left' ? leftHand.fingers[mapped.chain] : rightHand.fingers[mapped.chain];
    };

    const handleResize = () => {
      const w = Math.max(container.clientWidth || 720, 240);
      const h = Math.max(container.clientHeight || 240, 160);
      renderer.setSize(w, h);
      updateCameraFit(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastSeenHitAt = 0;
    let wasDone = false;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden) {
        lastTime = now;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      // Detect new physical key hit event
      const curHit = hitRef.current;
      if (curHit && curHit.timestamp !== lastSeenHitAt) {
        lastSeenHitAt = curHit.timestamp;
        let lookupId = curHit.key.toLowerCase();
        if (curHit.key === ' ') lookupId = ' ';
        else if (curHit.key === '\n' || curHit.key === 'Enter') lookupId = '\n';
        else if (curHit.key === 'Backspace') lookupId = 'backspace';
        else if (curHit.key === 'Shift') lookupId = 'shiftl';
        else lookupId = keyFor(curHit.key).key.toLowerCase();

        const targetRuntime = keycapsById.get(lookupId);
        if (targetRuntime) {
          targetRuntime.pressOffset = -0.17;
          targetRuntime.pressVel = 0;

          const pressedSlot = resolveFingerSlotForKey(targetRuntime.id);
          const pressedRigFinger = resolveRigFinger(pressedSlot);
          if (pressedRigFinger) {
            pressedRigFinger.reachKeyId = lookupId;
            pressedRigFinger.reachTimer = 0.34;
          }

          if (curHit.ok) {
            spawnRippleAt(targetRuntime.baseX, targetRuntime.baseY, targetRuntime.baseZ, targetRuntime.borderHex);
            spawnStarBurstAt(targetRuntime.baseX, targetRuntime.baseY, targetRuntime.baseZ);
          } else {
            targetRuntime.shakeTimer = 0.28;
            targetRuntime.errorFlash = 1.0;
            const expectedSlot = resolveFingerSlotForKey(nextCharRef.current);
            const expectedFinger = resolveRigFinger(expectedSlot);
            if (expectedFinger) {
              expectedFinger.shakeTimer = 0.30;
            }
          }
        }
      }

      // Detect session 100% completion celebration
      if (isDoneRef.current && !wasDone) {
        wasDone = true;
        spawnCompletionConfetti();
      } else if (!isDoneRef.current) {
        wasDone = false;
      }

      // Determine active target key & shift key
      const hintsOn = showHintsRef.current;
      const curNext = nextCharRef.current;
      const { key: nextKeyRaw, shift: needShift } = curNext
        ? keyFor(curNext)
        : { key: '', shift: false };
      const nextLookup = hintsOn && curNext ? nextKeyRaw.toLowerCase() : '';
      const nextFinger = nextLookup ? (fingerMap[nextKeyRaw] ?? -1) : -1;
      const shiftLookup = hintsOn && needShift ? (nextFinger >= 5 ? 'shiftl' : 'shiftr') : '';
      const newSet = newKeysRef.current;

      let activeRuntime: KeycapRuntime | undefined;

      keycapsById.forEach((cap, idLower) => {
        const isTarget = Boolean(nextLookup) && (idLower === nextLookup || idLower === shiftLookup);
        const isNewIntro = hintsOn && newSet.includes(idLower);

        if (idLower === nextLookup) {
          activeRuntime = cap;
        }

        const desiredOffset = isTarget ? 0.08 + Math.sin(elapsed * 5.2) * 0.025 : 0;
        const stiffness = 240;
        const damping = 18;
        const force = (desiredOffset - cap.pressOffset) * stiffness;
        cap.pressVel = (cap.pressVel + force * dt) * Math.max(0, 1 - damping * dt);
        cap.pressOffset += cap.pressVel * dt;

        let shakeX = 0;
        if (cap.shakeTimer > 0) {
          cap.shakeTimer = Math.max(0, cap.shakeTimer - dt);
          shakeX = Math.sin(cap.shakeTimer * 68) * 0.1 * (cap.shakeTimer / 0.28);
        }
        if (cap.errorFlash > 0) {
          cap.errorFlash = Math.max(0, cap.errorFlash - dt * 3.2);
        }

        cap.group.position.set(cap.baseX + shakeX, cap.baseY + cap.pressOffset, cap.baseZ);

        if (cap.errorFlash > 0.02) {
          cap.bodyMat.emissive.setHex(0xf43f5e);
          cap.faceMat.emissive.setHex(0xf43f5e);
          cap.bodyMat.emissiveIntensity = 0.55 * cap.errorFlash;
          cap.faceMat.emissiveIntensity = 0.55 * cap.errorFlash;
        } else {
          cap.bodyMat.emissive.setHex(cap.borderHex);
          cap.faceMat.emissive.setHex(cap.borderHex);
          const glow = isTarget
            ? 0.28 + Math.sin(elapsed * 5.5) * 0.12
            : isNewIntro
              ? 0.14
              : 0.04;
          cap.bodyMat.emissiveIntensity = glow;
          cap.faceMat.emissiveIntensity = glow;
        }
      });

      // Position floating target halo ring
      if (activeRuntime && hintsOn && !isDoneRef.current) {
        haloMat.color.setHex(activeRuntime.borderHex);
        haloMat.opacity = 0.55 + Math.sin(elapsed * 6) * 0.22;
        const haloScale = activeRuntime.id === ' ' ? 1.45 : 1.05 + Math.sin(elapsed * 6) * 0.08;
        targetHalo.scale.set(haloScale, haloScale, 1);
        targetHalo.position.set(
          activeRuntime.baseX,
          activeRuntime.baseY + activeRuntime.pressOffset + 0.24,
          activeRuntime.baseZ
        );
      } else {
        haloMat.opacity = 0;
      }

      // Animate expanding ripple rings
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i]!;
        r.age += dt;
        const p = r.age / r.life;
        if (p >= 1) {
          keyboardGroup.remove(r.mesh);
          r.mat.dispose();
          ripples.splice(i, 1);
        } else {
          const sc = 1 + p * 2.2;
          r.mesh.scale.set(sc, sc, 1);
          r.mat.opacity = 0.85 * (1 - p);
        }
      }

      // Animate star bursts & completion confetti
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i]!;
        b.age += dt;
        const p = b.age / b.life;
        if (p >= 1) {
          keyboardGroup.remove(b.mesh);
          b.mat.dispose();
          bursts.splice(i, 1);
        } else {
          b.vy -= 9.5 * dt;
          b.mesh.position.x += b.vx * dt;
          b.mesh.position.y += b.vy * dt;
          b.mesh.position.z += b.vz * dt;
          b.mesh.rotation.x += b.spin * dt;
          b.mesh.rotation.y += b.spin * 0.7 * dt;
          b.mat.opacity = 0.95 * (1 - p);
        }
      }

      // Gentle drift of soft backdrop particles
      bgParticles.rotation.y = Math.sin(elapsed * 0.2) * 0.08;
      bgParticles.position.y = Math.sin(elapsed * 0.5) * 0.16;

      // Update Procedural 3D Rigged Spring Skeleton & Project Smooth Human Anatomical Hands
      const handsVisible = showHandsRef.current && hintsOn && !isDoneRef.current;
      if (svgOverlayRef.current) {
        svgOverlayRef.current.style.opacity = handsVisible ? '1' : '0';
      }

      if (handsVisible) {
        const targetSlot = nextLookup ? resolveFingerSlotForKey(nextKeyRaw) : null;
        const shiftSlot: FingerSlotId | null = shiftLookup
          ? (shiftLookup === 'shiftl' ? 'L0' : 'R8')
          : null;

        const leftTargets = {} as Record<FingerChainName, FingerTargetInput>;
        const rightTargets = {} as Record<FingerChainName, FingerTargetInput>;
        let leftActiveChain: FingerChainName | null = null;
        let leftActiveColor = '#3b82f6';
        let rightActiveChain: FingerChainName | null = null;
        let rightActiveColor = '#3b82f6';

        for (const spec of FINGER_SLOT_SPECS) {
          const mapped = SLOT_TO_HAND_CHAIN[spec.slot];
          const homeCap = keycapsById.get(spec.homeKeyId.toLowerCase());
          if (!mapped || !homeCap) continue;

          const finger = mapped.hand === 'left' ? leftHand.fingers[mapped.chain] : rightHand.fingers[mapped.chain];
          if (finger.reachTimer > 0) {
            finger.reachTimer = Math.max(0, finger.reachTimer - dt);
            if (finger.reachTimer === 0) finger.reachKeyId = null;
          }
          if (finger.shakeTimer > 0) {
            finger.shakeTimer = Math.max(0, finger.shakeTimer - dt);
          }

          const isGuideTarget = spec.slot === targetSlot || spec.slot === shiftSlot;
          const isPressing = finger.reachTimer > 0;
          const isErrorShake = finger.shakeTimer > 0.02;
          const pressProgress = isPressing ? 1 - finger.reachTimer / 0.34 : 0;

          const homeWorldX = homeCap.baseX + spec.xOffsetOnHome * unitStep;
          const homeWorldY = homeCap.baseY + 0.22;
          const homeWorldZ = homeCap.baseZ;

          const reachCap = finger.reachKeyId ? keycapsById.get(finger.reachKeyId) : undefined;
          const guideCap =
            spec.slot === targetSlot
              ? activeRuntime
              : spec.slot === shiftSlot
                ? keycapsById.get(shiftLookup)
                : undefined;

          const destCap = reachCap && isPressing ? reachCap : guideCap ?? homeCap;
          const destXOffset = destCap.id === ' ' ? spec.xOffsetOnHome * unitStep : 0;

          const entry: FingerTargetInput = {
            targetWorldX: destCap.baseX + destXOffset,
            targetWorldY: destCap.baseY + 0.22 + destCap.pressOffset,
            targetWorldZ: destCap.baseZ,
            homeWorldX,
            homeWorldY,
            homeWorldZ,
            isGuideTarget,
            isErrorShake,
            isPressing,
            pressProgress,
          };

          const palette = FINGER_THREE_PALETTE[spec.fingerIndex] ?? FINGER_THREE_PALETTE[4]!;
          if (mapped.hand === 'left') {
            leftTargets[mapped.chain] = entry;
            if (isGuideTarget || isPressing || isErrorShake) {
              leftActiveChain = mapped.chain;
              leftActiveColor = isErrorShake ? '#f43f5e' : palette.borderHex;
            }
          } else {
            rightTargets[mapped.chain] = entry;
            if (isGuideTarget || isPressing || isErrorShake) {
              rightActiveChain = mapped.chain;
              rightActiveColor = isErrorShake ? '#f43f5e' : palette.borderHex;
            }
          }
        }

        updateProceduralHandRig(leftHand, leftTargets, elapsed, dt);
        updateProceduralHandRig(rightHand, rightTargets, elapsed, dt);

        renderer.render(scene, camera);

        if (capD && capF) {
          tmpUnitA.set(capD.baseX, capD.baseY + 0.22, capD.baseZ);
          capD.group.parent?.localToWorld(tmpUnitA);
          tmpUnitA.project(camera);

          tmpUnitB.set(capF.baseX, capF.baseY + 0.22, capF.baseZ);
          capF.group.parent?.localToWorld(tmpUnitB);
          tmpUnitB.project(camera);

          const ax = (tmpUnitA.x * 0.5 + 0.5) * canvasW;
          const ay = (-tmpUnitA.y * 0.5 + 0.5) * canvasH;
          const bx = (tmpUnitB.x * 0.5 + 0.5) * canvasW;
          const by = (-tmpUnitB.y * 0.5 + 0.5) * canvasH;
          const uPixels = Math.max(24, Math.hypot(bx - ax, by - ay));

          const leftFrame = projectHandToScreen(leftHand, camera, canvasW, canvasH, uPixels, leftActiveChain);
          const leftPaths = buildHumanHandSvgPaths(leftFrame);
          leftHandOutlineRef.current?.setAttribute('d', leftPaths.silhouetteD);
          leftHandDetailsRef.current?.setAttribute('d', leftPaths.detailsD);
          if (leftActiveFingerRef.current) {
            leftActiveFingerRef.current.setAttribute('d', leftPaths.activeFingerD);
            leftActiveFingerRef.current.setAttribute('stroke', leftActiveColor);
            leftActiveFingerRef.current.style.opacity = leftPaths.activeFingerD ? '1' : '0';
          }

          const rightFrame = projectHandToScreen(rightHand, camera, canvasW, canvasH, uPixels, rightActiveChain);
          const rightPaths = buildHumanHandSvgPaths(rightFrame);
          rightHandOutlineRef.current?.setAttribute('d', rightPaths.silhouetteD);
          rightHandDetailsRef.current?.setAttribute('d', rightPaths.detailsD);
          if (rightActiveFingerRef.current) {
            rightActiveFingerRef.current.setAttribute('d', rightPaths.activeFingerD);
            rightActiveFingerRef.current.setAttribute('stroke', rightActiveColor);
            rightActiveFingerRef.current.style.opacity = rightPaths.activeFingerD ? '1' : '0';
          }
        }
      } else {
        renderer.render(scene, camera);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);

      for (const tex of texturesToDispose) {
        tex.dispose();
      }
      for (const g of cachedBodyGeos.values()) g.dispose();
      for (const g of cachedFaceGeos.values()) g.dispose();
      trayGeo.dispose();
      trayMat.dispose();
      bedGeo.dispose();
      bedMat.dispose();
      bumpGeo.dispose();
      bumpMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      bgGeo.dispose();
      bgMat.dispose();
      rippleGeo.dispose();
      starGeo.dispose();
      confettiGeo.dispose();

      for (const cap of keycapsById.values()) {
        cap.bodyMat.dispose();
        cap.faceMat.dispose();
      }
      for (const r of ripples) r.mat.dispose();
      for (const b of bursts) b.mat.dispose();

      leftHand.dispose();
      rightHand.dispose();

      renderer.dispose();
      container.innerHTML = '';
    };
  }, []);

  return (
    <div className="relative h-full w-full select-none bg-gradient-to-b from-amber-50/75 via-orange-50/60 to-sky-50/75 dark:from-slate-900/80 dark:via-slate-900/90 dark:to-slate-950 overflow-hidden">
      <div
        ref={containerRef}
        data-testid="keyboard-three-3d"
        className="h-full w-full"
      />

      {/* Smooth Human Anatomical Hands Silhouette Driven Live by 3D Spring Skeleton */}
      <svg
        ref={svgOverlayRef}
        data-testid="keyboard-hands-svg-overlay"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full z-10 overflow-hidden transition-opacity duration-200"
        style={{ opacity: showHands && showHints && !isDone ? 1 : 0 }}
      >
        <g data-testid="hand-svg-left">
          <path
            ref={leftHandOutlineRef}
            fill="rgba(255, 255, 255, 0.25)"
            stroke="#7c8594"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            ref={leftHandDetailsRef}
            fill="none"
            stroke="#7c8594"
            strokeOpacity="0.72"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            ref={leftActiveFingerRef}
            fill="none"
            strokeWidth="2.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ filter: 'drop-shadow(0 0 6px rgba(59, 130, 246, 0.42))' }}
          />
        </g>

        <g data-testid="hand-svg-right">
          <path
            ref={rightHandOutlineRef}
            fill="rgba(255, 255, 255, 0.25)"
            stroke="#7c8594"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            ref={rightHandDetailsRef}
            fill="none"
            stroke="#7c8594"
            strokeOpacity="0.72"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            ref={rightActiveFingerRef}
            fill="none"
            strokeWidth="2.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ filter: 'drop-shadow(0 0 6px rgba(59, 130, 246, 0.42))' }}
          />
        </g>
      </svg>
    </div>
  );
};
