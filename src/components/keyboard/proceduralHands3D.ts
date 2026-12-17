import * as THREE from 'three';
import { FINGER_THREE_PALETTE } from '@/core/engine/lessonKeyboardHelpers';

export type HandSide = 'left' | 'right';
export type FingerChainName = 'pinky' | 'ring' | 'middle' | 'index' | 'thumb';

export interface FingerChainRig {
  name: FingerChainName;
  fingerIndex: number;
  basePivot: THREE.Group;
  proximalGroup: THREE.Group;
  middleGroup: THREE.Group;
  distalGroup: THREE.Group;
  proximalMesh: THREE.Mesh;
  middleMesh: THREE.Mesh;
  distalMesh: THREE.Mesh;
  nailMesh: THREE.Mesh;
  skinMesh: THREE.Mesh;
  skinOutlineMesh: THREE.Mesh;
  skinGeometry: THREE.BufferGeometry;
  skinOutlineGeometry: THREE.BufferGeometry;
  lengths: [number, number, number];
  radii: [number, number, number, number];
  material: THREE.MeshPhysicalMaterial;
  outlineMaterial: THREE.MeshBasicMaterial;
  nailMaterial: THREE.MeshStandardMaterial;
  accentColor: THREE.Color;
  totalLength: number;
  restBaseLocal: THREE.Vector3;
  restYaw: number;
  restPitch: number;
  idleCurl: [number, number, number];
  /** Spring state (position + velocity) for organic, non-robotic motion */
  curYaw: number;
  velYaw: number;
  curCurl: [number, number, number];
  velCurl: [number, number, number];
  curBaseOffset: THREE.Vector3;
  velBaseOffset: THREE.Vector3;
  reachKeyId: string | null;
  reachTimer: number;
  shakeTimer: number;
  glowMix: number;
}

export interface ProceduralHandRig {
  side: HandSide;
  root: THREE.Group; // WristGroup
  wristGroup: THREE.Group;
  palmMesh: THREE.Mesh;
  forearmMesh: THREE.Mesh;
  fingers: Record<FingerChainName, FingerChainRig>;
  fingerList: FingerChainRig[];
  restWristPos: THREE.Vector3;
  curWristPos: THREE.Vector3;
  velWristPos: THREE.Vector3;
  restWristYaw: number;
  curWristYaw: number;
  velWristYaw: number;
  curWristTiltX: number;
  curWristRollZ: number;
  dispose: () => void;
}

export interface FingerTargetInput {
  targetWorldX: number;
  targetWorldY: number;
  targetWorldZ: number;
  homeWorldX: number;
  homeWorldY: number;
  homeWorldZ: number;
  isGuideTarget: boolean;
  isErrorShake: boolean;
  isPressing: boolean;
  pressProgress: number; // 0..1 over strike+rebound cycle
}

const FINGER_CHAIN_NAMES: FingerChainName[] = ['pinky', 'ring', 'middle', 'index', 'thumb'];
const IDLE_OUTLINE_HEX = 0x64748b;

interface FingerProportions {
  name: FingerChainName;
  leftFingerIndex: number;
  rightFingerIndex: number;
  lengths: [number, number, number]; // proximal, middle, distal
  radii: [number, number, number, number]; // r0 -> r1 -> r2 -> r3
  restYawDeg: number;
  restPitchDeg: number;
  idleCurl: [number, number, number]; // natural relaxed curve on Home Row (radians)
}

const FINGER_PROPORTIONS: Record<FingerChainName, FingerProportions> = {
  pinky: {
    name: 'pinky',
    leftFingerIndex: 0,
    rightFingerIndex: 8,
    lengths: [0.52, 0.37, 0.33],
    radii: [0.24, 0.21, 0.185, 0.158],
    restYawDeg: 6.5,
    restPitchDeg: -3,
    idleCurl: [-0.15, -0.22, -0.18],
  },
  ring: {
    name: 'ring',
    leftFingerIndex: 1,
    rightFingerIndex: 7,
    lengths: [0.64, 0.45, 0.36],
    radii: [0.26, 0.232, 0.205, 0.175],
    restYawDeg: 2.5,
    restPitchDeg: -2.5,
    idleCurl: [-0.17, -0.25, -0.20],
  },
  middle: {
    name: 'middle',
    leftFingerIndex: 2,
    rightFingerIndex: 6,
    lengths: [0.70, 0.49, 0.37],
    radii: [0.275, 0.245, 0.215, 0.182],
    restYawDeg: -0.5,
    restPitchDeg: -2,
    idleCurl: [-0.18, -0.26, -0.21],
  },
  index: {
    name: 'index',
    leftFingerIndex: 3,
    rightFingerIndex: 5,
    lengths: [0.68, 0.48, 0.37],
    radii: [0.27, 0.24, 0.21, 0.178],
    restYawDeg: -3.5,
    restPitchDeg: -2.5,
    idleCurl: [-0.17, -0.24, -0.19],
  },
  thumb: {
    name: 'thumb',
    leftFingerIndex: 4,
    rightFingerIndex: 4,
    lengths: [0.48, 0.37, 0.31],
    radii: [0.285, 0.25, 0.22, 0.185],
    restYawDeg: -30,
    restPitchDeg: -4,
    idleCurl: [-0.11, -0.17, -0.15],
  },
};

const FINGER_RADIAL_SEGMENTS = 24;
const FINGER_SHAFT_RINGS = 20;
const FINGER_DOME_RINGS = 8;
const FINGER_TOTAL_RINGS = FINGER_SHAFT_RINGS + FINGER_DOME_RINGS;

function stepSpring(
  cur: number,
  vel: number,
  target: number,
  stiffness: number,
  damping: number,
  dt: number
): [number, number] {
  const force = (target - cur) * stiffness - vel * damping;
  const nextVel = vel + force * dt;
  const nextCur = cur + nextVel * dt;
  return [nextCur, nextVel];
}

/**
 * Allocates an indexed smooth tubular + dome BufferGeometry for a single seamless finger mesh.
 */
function createContinuousFingerGeometry(): THREE.BufferGeometry {
  const ringVerts = FINGER_RADIAL_SEGMENTS + 1;
  const totalVerts = (FINGER_TOTAL_RINGS + 1) * ringVerts;
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const indices: number[] = [];

  for (let i = 0; i < FINGER_TOTAL_RINGS; i++) {
    for (let j = 0; j < FINGER_RADIAL_SEGMENTS; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const d = (i + 1) * ringVerts + (j + 1);
      const c = i * ringVerts + (j + 1);
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

/**
 * Deforms one continuous finger BufferGeometry smoothly along a C1 quadratic spline
 * computed directly from the hierarchical joint angles (Proximal -> Middle -> Distal),
 * with a gentle palm-root flare so each finger emerges seamlessly out of the palm.
 */
function updateContinuousFingerGeometry(
  geo: THREE.BufferGeometry,
  lengths: [number, number, number],
  radii: [number, number, number, number],
  curls: [number, number, number],
  radialPad = 0
): void {
  const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
  const normAttr = geo.getAttribute('normal') as THREE.BufferAttribute;
  const posArr = posAttr.array as Float32Array;
  const normArr = normAttr.array as Float32Array;

  const [l1, l2, l3] = lengths;
  const [r0, r1, r2, r3] = radii;
  const [c0, c1, c2] = curls;

  const a0 = c0;
  const p0y = 0;
  const p0z = 0.24; // Tucked smoothly into palm pillow
  const p1y = l1 * Math.sin(a0);
  const p1z = -l1 * Math.cos(a0);

  const a1 = c0 + c1;
  const p2y = p1y + l2 * Math.sin(a1);
  const p2z = p1z - l2 * Math.cos(a1);

  const a2 = c0 + c1 + c2;
  const p3y = p2y + l3 * Math.sin(a2);
  const p3z = p2z - l3 * Math.cos(a2);

  const m01y = THREE.MathUtils.lerp(p0y, p1y, 0.56);
  const m01z = THREE.MathUtils.lerp(p0z, p1z, 0.56);
  const m12y = THREE.MathUtils.lerp(p1y, p2y, 0.5);
  const m12z = THREE.MathUtils.lerp(p1z, p2z, 0.5);
  const m23y = THREE.MathUtils.lerp(p2y, p3y, 0.45);
  const m23z = THREE.MathUtils.lerp(p2z, p3z, 0.45);

  const totalL = l1 + l2 + l3;
  const t1 = (l1 * 0.56) / totalL;
  const t2 = (l1 + l2 * 0.5) / totalL;
  const t3 = (l1 + l2 + l3 * 0.45) / totalL;

  const evalSpine = (u: number): { y: number; z: number; ty: number; tz: number; r: number } => {
    let sy = 0;
    let sz = 0;
    let ty = 0;
    let tz = -1;

    if (u <= t1) {
      const s = u / Math.max(t1, 1e-4);
      sy = THREE.MathUtils.lerp(p0y, m01y, s);
      sz = THREE.MathUtils.lerp(p0z, m01z, s);
      ty = m01y - p0y;
      tz = m01z - p0z;
    } else if (u <= t2) {
      const s = (u - t1) / Math.max(t2 - t1, 1e-4);
      const omt = 1 - s;
      sy = omt * omt * m01y + 2 * omt * s * p1y + s * s * m12y;
      sz = omt * omt * m01z + 2 * omt * s * p1z + s * s * m12z;
      ty = 2 * omt * (p1y - m01y) + 2 * s * (m12y - p1y);
      tz = 2 * omt * (p1z - m01z) + 2 * s * (m12z - p1z);
    } else if (u <= t3) {
      const s = (u - t2) / Math.max(t3 - t2, 1e-4);
      const omt = 1 - s;
      sy = omt * omt * m12y + 2 * omt * s * p2y + s * s * m23y;
      sz = omt * omt * m12z + 2 * omt * s * p2z + s * s * m23z;
      ty = 2 * omt * (p2y - m12y) + 2 * s * (m23y - p2y);
      tz = 2 * omt * (p2z - m12z) + 2 * s * (m23z - p2z);
    } else {
      const s = (u - t3) / Math.max(1 - t3, 1e-4);
      sy = THREE.MathUtils.lerp(m23y, p3y, s);
      sz = THREE.MathUtils.lerp(m23z, p3z, s);
      ty = p3y - m23y;
      tz = p3z - m23z;
    }

    const tLen = Math.hypot(ty, tz) || 1;
    ty /= tLen;
    tz /= tLen;

    // Gentle organic web flare at knuckle base (u < 0.22) + smooth monotonic distal taper
    const webFlare = u < 0.22 ? Math.pow(1 - u / 0.22, 2) * 0.045 : 0;
    let baseR = r0;
    const mid1 = l1 / totalL;
    const mid2 = (l1 + l2) / totalL;
    if (u <= mid1) {
      baseR = THREE.MathUtils.lerp(r0, r1, u / mid1);
    } else if (u <= mid2) {
      baseR = THREE.MathUtils.lerp(r1, r2, (u - mid1) / (mid2 - mid1));
    } else {
      baseR = THREE.MathUtils.lerp(r2, r3, (u - mid2) / (1 - mid2));
    }

    return { y: sy, z: sz, ty, tz, r: baseR + webFlare + radialPad };
  };

  const ringVerts = FINGER_RADIAL_SEGMENTS + 1;
  const endSpine = evalSpine(1);
  const domeLen = (r3 + radialPad) * 0.94;

  for (let i = 0; i <= FINGER_TOTAL_RINGS; i++) {
    let sy = 0;
    let sz = 0;
    let ty = 0;
    let tz = -1;
    let rx = 0.1;
    let ry = 0.1;
    let domeTilt = 0;

    if (i <= FINGER_SHAFT_RINGS) {
      const u = i / FINGER_SHAFT_RINGS;
      const sp = evalSpine(u);
      sy = sp.y;
      sz = sp.z;
      ty = sp.ty;
      tz = sp.tz;
      rx = sp.r * 1.12;
      ry = sp.r * 0.78;
    } else {
      const dIdx = i - FINGER_SHAFT_RINGS;
      const phi = (dIdx / FINGER_DOME_RINGS) * (Math.PI / 2);
      const radScale = Math.max(0.002, Math.cos(phi));
      const fwd = Math.sin(phi) * domeLen;
      sy = endSpine.y + endSpine.ty * fwd;
      sz = endSpine.z + endSpine.tz * fwd;
      ty = endSpine.ty;
      tz = endSpine.tz;
      rx = (r3 + radialPad) * 1.12 * radScale;
      ry = (r3 + radialPad) * 0.78 * radScale;
      domeTilt = Math.sin(phi);
    }

    const upY = -tz;
    const upZ = ty;
    const domeCos = Math.sqrt(Math.max(0, 1 - domeTilt * domeTilt));

    for (let j = 0; j < ringVerts; j++) {
      const theta = (j / FINGER_RADIAL_SEGMENTS) * Math.PI * 2;
      const cT = Math.cos(theta);
      const sT = Math.sin(theta);

      const vx = cT * rx;
      const vy = sy + sT * ry * upY;
      const vz = sz + sT * ry * upZ;

      let nx = cT * domeCos;
      let ny = sT * domeCos * upY + domeTilt * ty;
      let nz = sT * domeCos * upZ + domeTilt * tz;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen;
      ny /= nLen;
      nz /= nLen;

      const idx = (i * ringVerts + j) * 3;
      posArr[idx] = vx;
      posArr[idx + 1] = vy;
      posArr[idx + 2] = vz;

      normArr[idx] = nx;
      normArr[idx + 1] = ny;
      normArr[idx + 2] = nz;
    }
  }

  posAttr.needsUpdate = true;
  normAttr.needsUpdate = true;
  geo.computeBoundingSphere();
}

/**
 * Builds a seamless multi-ring ergonomic palm-and-wrist cushion curving gracefully
 * from the bottom corners up into the knuckle arch, tucked slightly thinner under
 * finger bases so no knuckle outline seam pokes across the finger roots.
 */
function createSmoothPalmPillowGeometry(side: HandSide, radialPad = 0): THREE.BufferGeometry {
  const s = side === 'left' ? 1 : -1;

  // Wrist sweeps naturally toward bottom-left (left) / bottom-right (right) corner off screen
  const outerCurve = new THREE.SplineCurve([
    new THREE.Vector2(-1.68 * s, 3.65),
    new THREE.Vector2(-1.35 * s, 2.35),
    new THREE.Vector2(-1.42 * s, 1.15),
    new THREE.Vector2(-1.58 * s, 0.05),
    new THREE.Vector2(-1.44 * s, -0.78),
  ]);
  const innerCurve = new THREE.SplineCurve([
    new THREE.Vector2(-0.08 * s, 3.65),
    new THREE.Vector2(0.45 * s, 2.35),
    new THREE.Vector2(1.18 * s, 1.35),
    new THREE.Vector2(1.64 * s, 0.35),
    new THREE.Vector2(1.44 * s, -0.84),
  ]);

  const longSlices = 26;
  const radSegs = 28;
  const ringVerts = radSegs + 1;
  const totalVerts = (longSlices + 1) * ringVerts;

  const positions = new Float32Array(totalVerts * 3);
  const indices: number[] = [];

  for (let i = 0; i <= longSlices; i++) {
    const u = i / longSlices;
    const pOut = outerCurve.getPoint(Math.min(u, 0.98));
    const pIn = innerCurve.getPoint(Math.min(u, 0.98));

    // Smoothly cap the knuckle arch slightly thinner (ry tapers to 0.015) inside finger roots
    const capRound = u > 0.88 ? Math.cos(((u - 0.88) / 0.12) * (Math.PI / 2)) : 1;
    const capAdv = u > 0.88 ? Math.sin(((u - 0.88) / 0.12) * (Math.PI / 2)) * 0.18 : 0;

    const zBase = (pOut.y + pIn.y) * 0.5 - capAdv;
    const cx = (pOut.x + pIn.x) * 0.5;
    const rx = (Math.abs(pIn.x - pOut.x) * 0.5 + radialPad) * Math.max(0.015, capRound);

    // Keep knuckle ridge thickness <= finger root thickness so fingers merge cleanly on top
    const baseThick =
      u < 0.35
        ? THREE.MathUtils.lerp(0.22, 0.21, u / 0.35)
        : THREE.MathUtils.lerp(0.21, 0.15, (u - 0.35) / 0.65);
    const ry = (baseThick + radialPad) * Math.max(0.015, capRound);

    for (let j = 0; j < ringVerts; j++) {
      const theta = (j / radSegs) * Math.PI * 2;
      const cT = Math.cos(theta);
      const sT = Math.sin(theta);

      const sc = Math.sign(cT) * Math.pow(Math.abs(cT), 0.78);
      const ss = Math.sign(sT) * Math.pow(Math.abs(sT), 0.84);

      const knuckleZCurve = Math.cos(theta) * (0.06 * s * (1 - u * 0.3));
      const idx = (i * ringVerts + j) * 3;
      positions[idx] = cx + sc * rx;
      positions[idx + 1] = ss * ry;
      positions[idx + 2] = zBase + knuckleZCurve * 0.5;
    }
  }

  for (let i = 0; i < longSlices; i++) {
    for (let j = 0; j < radSegs; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const d = (i + 1) * ringVerts + (j + 1);
      const c = i * ringVerts + (j + 1);
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a soft rounded fingernail accent cap seated on DistalGroup.
 */
function createNailGeometry(rTip: number, length: number): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(rTip * 0.66, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
  geo.scale(1.0, 0.22, 1.12);
  geo.translate(0, rTip * 0.52, -length + rTip * 0.16);
  return geo;
}

/**
 * Procedural 3D Hand Builder (Rigged Hierarchical Pivots + Seamless Spline Skin + Spring Physics).
 */
export function buildProceduralHand(side: HandSide): ProceduralHandRig {
  const s = side === 'left' ? 1 : -1;
  const wristGroup = new THREE.Group();
  wristGroup.name = `WristGroup_${side}`;

  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];

  const depthPrePassMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: true,
    depthTest: true,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2,
  });
  materialsToDispose.push(depthPrePassMat);

  const createOutlineMaterial = (hex = IDLE_OUTLINE_HEX, opacity = 0.8): THREE.MeshBasicMaterial => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(hex),
      side: THREE.BackSide,
      transparent: true,
      opacity,
      depthWrite: false,
      depthTest: true,
    });
    materialsToDispose.push(mat);
    return mat;
  };

  const createClayMaterial = (tintHex = '#f5dfd0'): THREE.MeshPhysicalMaterial => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(tintHex),
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
      roughness: 0.58,
      metalness: 0.0,
      clearcoat: 0.06,
      clearcoatRoughness: 0.72,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      depthTest: true,
      depthFunc: THREE.LessEqualDepth,
    });
    materialsToDispose.push(mat);
    return mat;
  };

  const addOutlinedSoftMesh = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    outlineGeo: THREE.BufferGeometry,
    fillMat: THREE.Material,
    outlineMat: THREE.Material,
    name: string
  ): { fillMesh: THREE.Mesh; outlineMesh: THREE.Mesh } => {
    const depthMesh = new THREE.Mesh(geo, depthPrePassMat);
    depthMesh.name = `${name}_depthPrePass`;
    depthMesh.renderOrder = 8;
    parent.add(depthMesh);

    const outlineMesh = new THREE.Mesh(outlineGeo, outlineMat);
    outlineMesh.name = `${name}_outline`;
    outlineMesh.renderOrder = 9;
    parent.add(outlineMesh);

    const fillMesh = new THREE.Mesh(geo, fillMat);
    fillMesh.name = name;
    fillMesh.renderOrder = 10;
    parent.add(fillMesh);
    return { fillMesh, outlineMesh };
  };

  const palmMat = createClayMaterial('#f5dfd0');
  const palmOutlineMat = createOutlineMaterial(IDLE_OUTLINE_HEX, 0.74);
  const palmGeo = createSmoothPalmPillowGeometry(side, 0);
  const palmOutlineGeo = createSmoothPalmPillowGeometry(side, 0.024);
  geometriesToDispose.push(palmGeo, palmOutlineGeo);

  const { fillMesh: palmMesh } = addOutlinedSoftMesh(
    wristGroup,
    palmGeo,
    palmOutlineGeo,
    palmMat,
    palmOutlineMat,
    `PalmMesh_${side}`
  );
  palmMesh.position.set(0, -0.02, 0);

  // Anatomical knuckle arc offsets matching palm arch & clear thumb-index separation after wrist yaw
  const baseOffsets: Record<FingerChainName, THREE.Vector3> = {
    pinky: new THREE.Vector3(-1.42 * s, 0.0, -0.68),
    ring: new THREE.Vector3(-0.48 * s, 0.04, -0.88),
    middle: new THREE.Vector3(0.42 * s, 0.05, -0.94),
    index: new THREE.Vector3(1.26 * s, 0.03, -0.88),
    thumb: new THREE.Vector3(1.72 * s, -0.18, 0.62),
  };

  const fingers = {} as Record<FingerChainName, FingerChainRig>;
  const fingerList: FingerChainRig[] = [];

  for (const name of FINGER_CHAIN_NAMES) {
    const spec = FINGER_PROPORTIONS[name];
    const fingerIndex = side === 'left' ? spec.leftFingerIndex : spec.rightFingerIndex;
    const palette = FINGER_THREE_PALETTE[fingerIndex] ?? FINGER_THREE_PALETTE[4]!;
    const accentColor = new THREE.Color(palette.borderHex);
    const softSkinColor = new THREE.Color('#f5dfd0').lerp(new THREE.Color(palette.pastelHex), 0.18);

    const fingerMat = createClayMaterial(`#${softSkinColor.getHexString()}`);
    const fingerOutlineMat = createOutlineMaterial(IDLE_OUTLINE_HEX, 0.78);
    const nailMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(palette.pastelHex).lerp(accentColor, 0.4),
      emissive: accentColor.clone(),
      emissiveIntensity: 0.08,
      roughness: 0.35,
      metalness: 0.02,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      depthTest: true,
    });
    materialsToDispose.push(nailMat);

    const [l1, l2, l3] = spec.lengths;
    const r3 = spec.radii[3];
    const restBaseLocal = baseOffsets[name].clone();
    const restYaw = THREE.MathUtils.degToRad(spec.restYawDeg * s);
    const restPitch = THREE.MathUtils.degToRad(spec.restPitchDeg);

    const basePivot = new THREE.Group();
    basePivot.name = `${name}_BasePivot_${side}`;
    basePivot.position.copy(restBaseLocal);
    basePivot.rotation.set(restPitch, restYaw, 0);
    wristGroup.add(basePivot);

    const proximalGroup = new THREE.Group();
    proximalGroup.name = `${name}_ProximalGroup_${side}`;
    proximalGroup.rotation.x = spec.idleCurl[0];
    basePivot.add(proximalGroup);

    const middleGroup = new THREE.Group();
    middleGroup.name = `${name}_MiddleGroup_${side}`;
    middleGroup.position.set(0, 0, -l1);
    middleGroup.rotation.x = spec.idleCurl[1];
    proximalGroup.add(middleGroup);

    const distalGroup = new THREE.Group();
    distalGroup.name = `${name}_DistalGroup_${side}`;
    distalGroup.position.set(0, 0, -l2);
    distalGroup.rotation.x = spec.idleCurl[2];
    middleGroup.add(distalGroup);

    const skinGeometry = createContinuousFingerGeometry();
    const skinOutlineGeometry = createContinuousFingerGeometry();
    updateContinuousFingerGeometry(skinGeometry, spec.lengths, spec.radii, spec.idleCurl, 0);
    updateContinuousFingerGeometry(skinOutlineGeometry, spec.lengths, spec.radii, spec.idleCurl, 0.026);
    geometriesToDispose.push(skinGeometry, skinOutlineGeometry);

    const { fillMesh: skinMesh, outlineMesh: skinOutlineMesh } = addOutlinedSoftMesh(
      basePivot,
      skinGeometry,
      skinOutlineGeometry,
      fingerMat,
      fingerOutlineMat,
      `${name}_SkinMesh_${side}`
    );

    const nailGeo = createNailGeometry(r3, l3);
    geometriesToDispose.push(nailGeo);
    const nailMesh = new THREE.Mesh(nailGeo, nailMat);
    nailMesh.name = `${name}_NailMesh_${side}`;
    nailMesh.renderOrder = 11;
    distalGroup.add(nailMesh);

    const rig: FingerChainRig = {
      name,
      fingerIndex,
      basePivot,
      proximalGroup,
      middleGroup,
      distalGroup,
      proximalMesh: skinMesh,
      middleMesh: skinMesh,
      distalMesh: skinMesh,
      nailMesh,
      skinMesh,
      skinOutlineMesh,
      skinGeometry,
      skinOutlineGeometry,
      lengths: [...spec.lengths],
      radii: [...spec.radii],
      material: fingerMat,
      outlineMaterial: fingerOutlineMat,
      nailMaterial: nailMat,
      accentColor,
      totalLength: l1 + l2 + l3,
      restBaseLocal,
      restYaw,
      restPitch,
      idleCurl: [...spec.idleCurl],
      curYaw: restYaw,
      velYaw: 0,
      curCurl: [...spec.idleCurl],
      velCurl: [0, 0, 0],
      curBaseOffset: new THREE.Vector3(),
      velBaseOffset: new THREE.Vector3(),
      reachKeyId: null,
      reachTimer: 0,
      shakeTimer: 0,
      glowMix: 0,
    };

    fingers[name] = rig;
    fingerList.push(rig);
  }

  // Ergonomic inward slant (left wrist rotates clockwise toward G, right toward H)
  const restWristYaw = -0.09 * s;
  const restRoll = side === 'left' ? -0.04 : 0.04;
  wristGroup.rotation.set(0, restWristYaw, restRoll);

  return {
    side,
    root: wristGroup,
    wristGroup,
    palmMesh,
    forearmMesh: palmMesh,
    fingers,
    fingerList,
    restWristPos: new THREE.Vector3(),
    curWristPos: new THREE.Vector3(),
    velWristPos: new THREE.Vector3(),
    restWristYaw,
    curWristYaw: restWristYaw,
    velWristYaw: 0,
    curWristTiltX: 0,
    curWristRollZ: restRoll,
    dispose: () => {
      for (const g of geometriesToDispose) {
        g.dispose();
      }
      for (const m of materialsToDispose) {
        m.dispose();
      }
    },
  };
}

export interface FingerSlotMapEntry {
  hand: HandSide;
  chain: FingerChainName;
}

export const SLOT_TO_HAND_CHAIN: Record<string, FingerSlotMapEntry> = {
  L0: { hand: 'left', chain: 'pinky' },
  L1: { hand: 'left', chain: 'ring' },
  L2: { hand: 'left', chain: 'middle' },
  L3: { hand: 'left', chain: 'index' },
  L4: { hand: 'left', chain: 'thumb' },
  R4: { hand: 'right', chain: 'thumb' },
  R5: { hand: 'right', chain: 'index' },
  R6: { hand: 'right', chain: 'middle' },
  R7: { hand: 'right', chain: 'ring' },
  R8: { hand: 'right', chain: 'pinky' },
};

const IDLE_OUTLINE_COLOR = new THREE.Color(IDLE_OUTLINE_HEX);
const ERROR_OUTLINE_COLOR = new THREE.Color(0xe11d48);

/**
 * Updates spring-damped hierarchical pivots, curved lift-strike-rebound trajectories,
 * coupled neighbor sympathy motion, and seamless spline finger skins at 60 FPS.
 */
export function updateProceduralHandRig(
  hand: ProceduralHandRig,
  targets: Record<FingerChainName, FingerTargetInput>,
  elapsed: number,
  dt: number
): void {
  const s = hand.side === 'left' ? 1 : -1;
  const safeDt = Math.min(Math.max(dt, 0.001), 0.045);
  const handOffset = hand.side === 'left' ? 0 : 0.75;
  const breathY = Math.sin(elapsed * 1.7 + handOffset) * 0.022;
  const wristIdleSway = Math.sin(elapsed * 1.05 + handOffset) * 0.014;

  // 1. Coupled wrist accommodation & organic rotation toward active/pressing finger
  let palmShiftX = 0;
  let palmShiftZ = 0;
  let wristReachYaw = 0;
  let activePressDrop = 0;
  let anyForwardReach = 0;
  let anyBackReach = 0;
  let activeChain: FingerChainName | null = null;

  for (const finger of hand.fingerList) {
    const t = targets[finger.name];
    const dx = t.targetWorldX - t.homeWorldX;
    const dz = t.targetWorldZ - t.homeWorldZ;

    if (t.isPressing || t.isGuideTarget) {
      activeChain = finger.name;
      const weight = t.isPressing ? 0.36 : 0.24;
      palmShiftX += THREE.MathUtils.clamp(dx * weight, -0.48, 0.48);
      palmShiftZ += THREE.MathUtils.clamp(dz * weight, -0.56, 0.44);
      wristReachYaw += THREE.MathUtils.clamp(-dx * 0.045, -0.11, 0.11);

      if (dz < -0.2) anyForwardReach = Math.max(anyForwardReach, Math.min(1, -dz / 1.5));
      if (dz > 0.2) anyBackReach = Math.max(anyBackReach, Math.min(1, dz / 1.2));

      if (t.isPressing) {
        // Eased downward strike peaking around pressProgress = 0.38, then cushioning up
        const p = t.pressProgress;
        const strike =
          p < 0.38
            ? Math.sin((p / 0.38) * (Math.PI / 2))
            : Math.cos(((p - 0.38) / 0.62) * (Math.PI / 2));
        activePressDrop = Math.max(activePressDrop, Math.max(0, strike) * 0.055);
      }
    }
  }

  // Spring-integrate WristGroup position & natural yaw
  const goalWristX = hand.restWristPos.x + palmShiftX + wristIdleSway;
  const goalWristY = hand.restWristPos.y + breathY - activePressDrop;
  const goalWristZ = hand.restWristPos.z + palmShiftZ;

  [hand.curWristPos.x, hand.velWristPos.x] = stepSpring(
    hand.curWristPos.x,
    hand.velWristPos.x,
    goalWristX,
    130,
    19,
    safeDt
  );
  [hand.curWristPos.y, hand.velWristPos.y] = stepSpring(
    hand.curWristPos.y,
    hand.velWristPos.y,
    goalWristY,
    160,
    20,
    safeDt
  );
  [hand.curWristPos.z, hand.velWristPos.z] = stepSpring(
    hand.curWristPos.z,
    hand.velWristPos.z,
    goalWristZ,
    130,
    19,
    safeDt
  );
  hand.wristGroup.position.copy(hand.curWristPos);

  const goalWristYaw = hand.restWristYaw + wristReachYaw;
  [hand.curWristYaw, hand.velWristYaw] = stepSpring(
    hand.curWristYaw,
    hand.velWristYaw,
    goalWristYaw,
    120,
    18,
    safeDt
  );

  const goalTiltX = THREE.MathUtils.clamp(-palmShiftZ * 0.095, -0.11, 0.085);
  const goalRollZ = (hand.side === 'left' ? -0.04 : 0.04) - palmShiftX * 0.045;
  const tiltLerp = Math.min(1, safeDt * 12);
  hand.curWristTiltX += (goalTiltX - hand.curWristTiltX) * tiltLerp;
  hand.curWristRollZ += (goalRollZ - hand.curWristRollZ) * tiltLerp;
  hand.wristGroup.rotation.set(hand.curWristTiltX, hand.curWristYaw, hand.curWristRollZ);

  // 2. Update each finger with spring physics, arched strike, and neighbor sympathy motion
  hand.fingerList.forEach((finger, fIdx) => {
    const t = targets[finger.name];
    const dx = t.targetWorldX - t.homeWorldX;
    const dz = t.targetWorldZ - t.homeWorldZ;
    const isThumb = finger.name === 'thumb';

    // Phase-staggered organic breathing wave across fingers (never metronome-locked!)
    const fWave = Math.sin(elapsed * 1.7 + handOffset + fIdx * 0.45);
    let goalYaw = finger.restYaw;
    let goalBaseX = 0;
    let goalBaseZ = 0;
    let c0 = finger.idleCurl[0] + fWave * 0.025;
    let c1 = finger.idleCurl[1] + fWave * 0.022;
    let c2 = finger.idleCurl[2] + fWave * 0.018;

    // Sympathetic micro-release on neighboring non-active fingers when hand reaches a far row
    if (!t.isPressing && !t.isGuideTarget && activeChain && activeChain !== finger.name && !isThumb) {
      if (anyForwardReach > 0.1) {
        c0 += anyForwardReach * 0.06;
        c1 += anyForwardReach * 0.05;
      } else if (anyBackReach > 0.1) {
        c0 += anyBackReach * 0.08;
        c1 += anyBackReach * 0.06;
      }
    }

    if (t.isPressing || t.isGuideTarget || Math.abs(dx) > 0.04 || Math.abs(dz) > 0.04) {
      const remDx = dx - palmShiftX;
      const remDz = dz - palmShiftZ;

      if (isThumb) {
        goalYaw = finger.restYaw - remDx * 0.28;
        goalBaseX = THREE.MathUtils.clamp(remDx * 0.44, -0.35, 0.35);
        goalBaseZ = THREE.MathUtils.clamp(remDz * 0.44, -0.35, 0.35);
      } else {
        goalYaw =
          finger.restYaw -
          THREE.MathUtils.clamp(Math.atan2(remDx, Math.max(0.95, finger.totalLength)), -0.52, 0.52);
        goalBaseX = THREE.MathUtils.clamp(remDx * 0.12, -0.14, 0.14);
        if (remDz < -0.1) {
          const ext = THREE.MathUtils.clamp(-remDz / 1.75, 0, 1);
          c0 = THREE.MathUtils.lerp(c0, 0.02, ext);
          c1 = THREE.MathUtils.lerp(c1, -0.03, ext);
          c2 = THREE.MathUtils.lerp(c2, -0.06, ext);
          goalBaseZ = THREE.MathUtils.clamp(remDz * 0.24, -0.34, 0);
        } else if (remDz > 0.1) {
          const flex = THREE.MathUtils.clamp(remDz / 1.2, 0, 1);
          c0 = THREE.MathUtils.lerp(c0, -0.38, flex);
          c1 = THREE.MathUtils.lerp(c1, -0.54, flex);
          c2 = THREE.MathUtils.lerp(c2, -0.44, flex);
          goalBaseZ = THREE.MathUtils.clamp(remDz * 0.35, 0, 0.42);
        }
      }
    }

    // Smooth curved tap trajectory (quick anticipation arc -> firm tap -> eased follow-through lift)
    if (t.isPressing) {
      const p = t.pressProgress;
      const strikeCurve =
        p < 0.35
          ? Math.sin((p / 0.35) * (Math.PI / 2))
          : p < 0.72
            ? Math.cos(((p - 0.35) / 0.37) * (Math.PI / 2))
            : -Math.sin(((p - 0.72) / 0.28) * Math.PI) * 0.24; // Soft organic rebound lift
      c0 -= strikeCurve * 0.17;
      c1 -= strikeCurve * 0.23;
      c2 -= strikeCurve * 0.19;
    } else if (t.isGuideTarget) {
      const hoverPulse = 0.065 + Math.sin(elapsed * 4.4) * 0.032;
      c0 += hoverPulse;
      c1 += hoverPulse * 0.5;
    }

    // Spring parameters: brisk responsive strike, silky slightly underdamped return
    const k = t.isPressing ? 340 : 175;
    const d = t.isPressing ? 27 : 20;

    [finger.curYaw, finger.velYaw] = stepSpring(finger.curYaw, finger.velYaw, goalYaw, k, d, safeDt);
    [finger.curCurl[0], finger.velCurl[0]] = stepSpring(
      finger.curCurl[0],
      finger.velCurl[0],
      c0,
      k,
      d,
      safeDt
    );
    [finger.curCurl[1], finger.velCurl[1]] = stepSpring(
      finger.curCurl[1],
      finger.velCurl[1],
      c1,
      k,
      d,
      safeDt
    );
    [finger.curCurl[2], finger.velCurl[2]] = stepSpring(
      finger.curCurl[2],
      finger.velCurl[2],
      c2,
      k,
      d,
      safeDt
    );
    [finger.curBaseOffset.x, finger.velBaseOffset.x] = stepSpring(
      finger.curBaseOffset.x,
      finger.velBaseOffset.x,
      goalBaseX,
      k,
      d,
      safeDt
    );
    [finger.curBaseOffset.z, finger.velBaseOffset.z] = stepSpring(
      finger.curBaseOffset.z,
      finger.velBaseOffset.z,
      goalBaseZ,
      k,
      d,
      safeDt
    );

    // Friendly damped flinch shake on wrong key press
    let shakeRoll = 0;
    let errorLift = 0;
    if (t.isErrorShake && finger.shakeTimer > 0) {
      const decay = finger.shakeTimer / 0.3;
      shakeRoll = Math.sin(finger.shakeTimer * 38) * 0.14 * decay * s;
      errorLift = Math.sin(decay * Math.PI) * 0.09;
    }

    finger.basePivot.position.set(
      finger.restBaseLocal.x + finger.curBaseOffset.x,
      finger.restBaseLocal.y,
      finger.restBaseLocal.z + finger.curBaseOffset.z
    );
    finger.basePivot.rotation.set(finger.restPitch, finger.curYaw, shakeRoll);

    const activeCurls: [number, number, number] = [
      finger.curCurl[0] + errorLift,
      finger.curCurl[1],
      finger.curCurl[2],
    ];
    finger.proximalGroup.rotation.x = activeCurls[0];
    finger.middleGroup.rotation.x = activeCurls[1];
    finger.distalGroup.rotation.x = activeCurls[2];

    const targetGlow = t.isErrorShake ? 1 : t.isGuideTarget || t.isPressing ? 1 : 0;
    finger.glowMix += (targetGlow - finger.glowMix) * Math.min(1, safeDt * 14);

    // Thicken outline slightly on active finger so it pops cleanly just like reference blue stroke
    const activePad = THREE.MathUtils.lerp(0.025, 0.036, finger.glowMix);
    updateContinuousFingerGeometry(finger.skinGeometry, finger.lengths, finger.radii, activeCurls, 0);
    updateContinuousFingerGeometry(
      finger.skinOutlineGeometry,
      finger.lengths,
      finger.radii,
      activeCurls,
      activePad
    );

    if (t.isErrorShake) {
      finger.material.emissive.copy(ERROR_OUTLINE_COLOR);
      finger.material.emissiveIntensity = 0.42 * finger.glowMix;
      finger.material.opacity = THREE.MathUtils.lerp(0.38, 0.52, finger.glowMix);
      finger.outlineMaterial.color.copy(IDLE_OUTLINE_COLOR).lerp(ERROR_OUTLINE_COLOR, finger.glowMix);
      finger.outlineMaterial.opacity = THREE.MathUtils.lerp(0.78, 0.96, finger.glowMix);
      finger.nailMaterial.emissive.copy(ERROR_OUTLINE_COLOR);
      finger.nailMaterial.emissiveIntensity = 0.5 * finger.glowMix;
    } else {
      finger.material.emissive.copy(finger.accentColor);
      finger.material.emissiveIntensity = 0.24 * finger.glowMix;
      finger.material.opacity = THREE.MathUtils.lerp(0.38, 0.5, finger.glowMix);
      finger.outlineMaterial.color.copy(IDLE_OUTLINE_COLOR).lerp(finger.accentColor, finger.glowMix);
      finger.outlineMaterial.opacity = THREE.MathUtils.lerp(0.78, 0.96, finger.glowMix);
      finger.nailMaterial.emissive.copy(finger.accentColor);
      finger.nailMaterial.emissiveIntensity = 0.08 + 0.45 * finger.glowMix;
    }
  });
}

export interface ScreenVec2 {
  x: number;
  y: number;
}

export interface ProjectedFingerPoints {
  base: ScreenVec2;
  pip: ScreenVec2;
  dip: ScreenVec2;
  tip: ScreenVec2;
  halfW: number;
}

export interface ProjectedHandFrame {
  sign: -1 | 1; // -1 left hand, +1 right hand
  u: number; // ~1 keycap spacing in screen pixels
  canvasH: number;
  fingers: [
    ProjectedFingerPoints,
    ProjectedFingerPoints,
    ProjectedFingerPoints,
    ProjectedFingerPoints,
    ProjectedFingerPoints,
  ];
  palmHeel: ScreenVec2;
  wristOut: ScreenVec2;
  thumbHeel: ScreenVec2;
  wristIn: ScreenVec2;
  activeIdx: number | null;
}

const _projTmp = new THREE.Vector3();

function projectLocalPoint(
  obj: THREE.Object3D,
  lx: number,
  ly: number,
  lz: number,
  camera: THREE.Camera,
  canvasW: number,
  canvasH: number
): ScreenVec2 {
  _projTmp.set(lx, ly, lz);
  obj.localToWorld(_projTmp);
  _projTmp.project(camera);
  return {
    x: (_projTmp.x * 0.5 + 0.5) * canvasW,
    y: (-_projTmp.y * 0.5 + 0.5) * canvasH,
  };
}

/**
 * Projects the live 3D spring-physics skeleton (basePivot -> middleGroup -> distalGroup -> tip)
 * and palm/wrist anchors through Three.js's camera into crisp screen coordinates for human
 * anatomical line-art rendering.
 */
export function projectHandToScreen(
  hand: ProceduralHandRig,
  camera: THREE.Camera,
  canvasW: number,
  canvasH: number,
  uPixels: number,
  activeChain: FingerChainName | null
): ProjectedHandFrame {
  hand.root.updateMatrixWorld(true);
  const s = hand.side === 'left' ? 1 : -1;
  const sign: -1 | 1 = hand.side === 'left' ? -1 : 1;

  const widthFactors: Record<FingerChainName, number> = {
    pinky: 0.27,
    ring: 0.315,
    middle: 0.335,
    index: 0.325,
    thumb: 0.305,
  };

  let activeIdx: number | null = null;
  const projFingers: ProjectedFingerPoints[] = [];

  FINGER_CHAIN_NAMES.forEach((chain, idx) => {
    const rig = hand.fingers[chain];
    if (chain === activeChain) activeIdx = idx;

    const base = projectLocalPoint(rig.basePivot, 0, 0, 0, camera, canvasW, canvasH);
    const pip = projectLocalPoint(rig.middleGroup, 0, 0, 0, camera, canvasW, canvasH);
    const dip = projectLocalPoint(rig.distalGroup, 0, 0, 0, camera, canvasW, canvasH);
    const tip = projectLocalPoint(rig.distalGroup, 0, 0, -rig.lengths[2], camera, canvasW, canvasH);

    projFingers.push({
      base,
      pip,
      dip,
      tip,
      halfW: widthFactors[chain] * uPixels,
    });
  });

  const palmHeel = projectLocalPoint(hand.wristGroup, -1.52 * s, 0, 0.72, camera, canvasW, canvasH);
  const wristOut = projectLocalPoint(hand.wristGroup, -1.48 * s, 0, 3.35, camera, canvasW, canvasH);
  const thumbHeel = projectLocalPoint(hand.wristGroup, 1.38 * s, 0, 1.45, camera, canvasW, canvasH);
  const wristIn = projectLocalPoint(hand.wristGroup, 0.16 * s, 0, 3.35, camera, canvasW, canvasH);

  return {
    sign,
    u: uPixels,
    canvasH,
    fingers: projFingers as ProjectedHandFrame['fingers'],
    palmHeel,
    wristOut,
    thumbHeel,
    wristIn,
    activeIdx,
  };
}

/**
 * Generates ultra-smooth, C1-continuous anatomical human hand contours from the 3D spring
 * skeleton projection (zero robot joints, natural flexed shafts via PIP/DIP joints, soft U-webs,
 * clean curved thumbnail, and vivid colored outline around only the active finger).
 */
export function buildHumanHandSvgPaths(frame: ProjectedHandFrame): {
  silhouetteD: string;
  detailsD: string;
  activeFingerD: string;
} {
  const { sign, u, canvasH, fingers, palmHeel, wristOut, thumbHeel, wristIn, activeIdx } = frame;
  const vDirX = -sign; // +1 left->right on left hand, -1 right->left on right hand
  const fmt = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;

  interface FingerScreenGeom {
    rootOut: ScreenVec2;
    midOut: ScreenVec2;
    shOut: ScreenVec2;
    apex: ScreenVec2;
    shIn: ScreenVec2;
    midIn: ScreenVec2;
    rootIn: ScreenVec2;
    tipCenter: ScreenVec2;
    uBase: ScreenVec2;
    uTip: ScreenVec2;
    nBase: ScreenVec2;
    nTip: ScreenVec2;
    r: number;
    lowerLen: number;
    upperLen: number;
    base: ScreenVec2;
  }

  const buildGeom = (f: ProjectedFingerPoints, isThumb: boolean): FingerScreenGeom => {
    // Direction of lower shaft (base -> dip) and upper shaft (pip -> tip)
    let ldx = f.dip.x - f.base.x;
    let ldy = f.dip.y - f.base.y;
    const lRaw = Math.hypot(ldx, ldy) || 1;
    ldx /= lRaw;
    ldy /= lRaw;

    let udx = f.tip.x - f.pip.x;
    let udy = f.tip.y - f.pip.y;
    const uRaw = Math.hypot(udx, udy) || 1;
    udx /= uRaw;
    udy /= uRaw;

    // Ensure fingers always face cleanly upward on screen
    if (ldy > -0.25) {
      ldy = -0.25;
      ldx = Math.sign(ldx || (isThumb ? -sign : 0.001)) * Math.sqrt(1 - ldy * ldy);
    }
    if (udy > -0.25) {
      udy = -0.25;
      udx = Math.sign(udx || (isThumb ? -sign : 0.001)) * Math.sqrt(1 - udy * udy);
    }

    const nBase = { x: sign * -ldy, y: sign * ldx };
    const nTip = { x: sign * -udy, y: sign * udx };
    const nMid = {
      x: (nBase.x + nTip.x) * 0.5,
      y: (nBase.y + nTip.y) * 0.5,
    };
    const nMidLen = Math.hypot(nMid.x, nMid.y) || 1;
    nMid.x /= nMidLen;
    nMid.y /= nMidLen;

    const r = f.halfW;
    const rBase = r * 1.08;
    const tipCenter = {
      x: f.tip.x - udx * (r * 0.08),
      y: f.tip.y - udy * (r * 0.08),
    };

    // Slightly tuck root down to knuckle line so webs stay cleanly near bottom row even on Top Row reach
    const rootOrigin = {
      x: f.base.x,
      y: Math.max(f.base.y, tipCenter.y + 0.62 * u),
    };
    const midPt = {
      x: THREE.MathUtils.lerp((rootOrigin.x + tipCenter.x) * 0.5, f.pip.x, 0.55),
      y: THREE.MathUtils.lerp((rootOrigin.y + tipCenter.y) * 0.5, f.pip.y, 0.55),
    };

    const rootOut = { x: rootOrigin.x + nBase.x * rBase, y: rootOrigin.y + nBase.y * rBase };
    const rootIn = { x: rootOrigin.x - nBase.x * rBase, y: rootOrigin.y - nBase.y * rBase };
    const midOut = { x: midPt.x + nMid.x * (r * 1.03), y: midPt.y + nMid.y * (r * 1.03) };
    const midIn = { x: midPt.x - nMid.x * (r * 1.03), y: midPt.y - nMid.y * (r * 1.03) };
    const shOut = { x: tipCenter.x + nTip.x * r, y: tipCenter.y + nTip.y * r };
    const shIn = { x: tipCenter.x - nTip.x * r, y: tipCenter.y - nTip.y * r };
    const apex = { x: tipCenter.x + udx * (r * 1.05), y: tipCenter.y + udy * (r * 1.05) };

    const lowerLen = Math.max(Math.hypot(midPt.x - rootOrigin.x, midPt.y - rootOrigin.y), 0.22 * u);
    const upperLen = Math.max(Math.hypot(tipCenter.x - midPt.x, tipCenter.y - midPt.y), 0.22 * u);

    return {
      rootOut,
      midOut,
      shOut,
      apex,
      shIn,
      midIn,
      rootIn,
      tipCenter,
      uBase: { x: ldx, y: ldy },
      uTip: { x: udx, y: udy },
      nBase,
      nTip,
      r,
      lowerLen,
      upperLen,
      base: rootOrigin,
    };
  };

  const g0 = buildGeom(fingers[0], false);
  const g1 = buildGeom(fingers[1], false);
  const g2 = buildGeom(fingers[2], false);
  const g3 = buildGeom(fingers[3], false);
  const g4 = buildGeom(fingers[4], true);
  const geoms = [g0, g1, g2, g3, g4];

  const shaftUp = (g: FingerScreenGeom) => {
    const h1 = g.lowerLen * 0.36;
    const h2 = g.upperLen * 0.36;
    const mDirX = (g.uBase.x + g.uTip.x) * 0.5;
    const mDirY = (g.uBase.y + g.uTip.y) * 0.5;
    const mLen = Math.hypot(mDirX, mDirY) || 1;
    const mx = mDirX / mLen;
    const my = mDirY / mLen;
    return [
      `C ${fmt(g.rootOut.x + g.uBase.x * h1, g.rootOut.y + g.uBase.y * h1)}, ${fmt(g.midOut.x - mx * h1, g.midOut.y - my * h1)}, ${fmt(g.midOut.x, g.midOut.y)}`,
      `C ${fmt(g.midOut.x + mx * h2, g.midOut.y + my * h2)}, ${fmt(g.shOut.x - g.uTip.x * h2, g.shOut.y - g.uTip.y * h2)}, ${fmt(g.shOut.x, g.shOut.y)}`,
    ];
  };

  const tipDome = (g: FingerScreenGeom) => {
    const kSide = g.r * 0.6;
    const kApex = g.r * 0.56;
    return [
      `C ${fmt(g.shOut.x + g.uTip.x * kSide, g.shOut.y + g.uTip.y * kSide)}, ${fmt(g.apex.x + g.nTip.x * kApex, g.apex.y + g.nTip.y * kApex)}, ${fmt(g.apex.x, g.apex.y)}`,
      `C ${fmt(g.apex.x - g.nTip.x * kApex, g.apex.y - g.nTip.y * kApex)}, ${fmt(g.shIn.x + g.uTip.x * kSide, g.shIn.y + g.uTip.y * kSide)}, ${fmt(g.shIn.x, g.shIn.y)}`,
    ];
  };

  const shaftDown = (g: FingerScreenGeom) => {
    const h1 = g.lowerLen * 0.36;
    const h2 = g.upperLen * 0.36;
    const mDirX = (g.uBase.x + g.uTip.x) * 0.5;
    const mDirY = (g.uBase.y + g.uTip.y) * 0.5;
    const mLen = Math.hypot(mDirX, mDirY) || 1;
    const mx = mDirX / mLen;
    const my = mDirY / mLen;
    return [
      `C ${fmt(g.shIn.x - g.uTip.x * h2, g.shIn.y - g.uTip.y * h2)}, ${fmt(g.midIn.x + mx * h2, g.midIn.y + my * h2)}, ${fmt(g.midIn.x, g.midIn.y)}`,
      `C ${fmt(g.midIn.x - mx * h1, g.midIn.y - my * h1)}, ${fmt(g.rootIn.x + g.uBase.x * h1, g.rootIn.y + g.uBase.y * h1)}, ${fmt(g.rootIn.x, g.rootIn.y)}`,
    ];
  };

  const makeValley = (a: FingerScreenGeom, b: FingerScreenGeom, drop: number): ScreenVec2 => ({
    x: (a.rootIn.x + b.rootOut.x) * 0.5,
    y: Math.max(Math.max(a.base.y, b.base.y) + drop * u, Math.max(a.rootIn.y, b.rootOut.y) + 0.08 * u),
  });

  const v01 = makeValley(g0, g1, 0.05);
  const v12 = makeValley(g1, g2, 0.0);
  const v23 = makeValley(g2, g3, 0.04);

  const valleyDown = (a: FingerScreenGeom, v: ScreenVec2) => {
    const dxIn = Math.max(Math.abs(v.x - a.rootIn.x), 0.06 * u);
    const dyIn = Math.max(v.y - a.rootIn.y, 0.08 * u);
    return `C ${fmt(a.rootIn.x - a.uBase.x * (dyIn * 0.54), a.rootIn.y - a.uBase.y * (dyIn * 0.54))}, ${fmt(v.x - vDirX * (dxIn * 0.65), v.y)}, ${fmt(v.x, v.y)}`;
  };

  const valleyUp = (v: ScreenVec2, b: FingerScreenGeom) => {
    const dxOut = Math.max(Math.abs(b.rootOut.x - v.x), 0.06 * u);
    const dyOut = Math.max(v.y - b.rootOut.y, 0.08 * u);
    return `C ${fmt(v.x + vDirX * (dxOut * 0.65), v.y)}, ${fmt(b.rootOut.x - b.uBase.x * (dyOut * 0.54), b.rootOut.y - b.uBase.y * (dyOut * 0.54))}, ${fmt(b.rootOut.x, b.rootOut.y)}`;
  };

  // Smooth thumb-index saddle guaranteed strictly between g3.rootIn & g4.rootOut horizontally and below both vertically
  const saddleX =
    sign === -1
      ? Math.min(Math.max(g3.rootIn.x + 0.08 * u, (g3.rootIn.x + g4.rootOut.x) * 0.5), g4.rootOut.x - 0.05 * u)
      : Math.max(Math.min(g3.rootIn.x - 0.08 * u, (g3.rootIn.x + g4.rootOut.x) * 0.5), g4.rootOut.x + 0.05 * u);
  const saddleY = Math.max(g3.rootIn.y + 0.52 * u, g4.rootOut.y + 0.14 * u);
  const saddle: ScreenVec2 = { x: saddleX, y: saddleY };

  const saddleTanSpan = Math.max(0.14 * u, Math.abs(g4.rootOut.x - g3.rootIn.x) * 0.42);
  const saddleDown = `C ${fmt(g3.rootIn.x - g3.uBase.x * ((saddle.y - g3.rootIn.y) * 0.52), g3.rootIn.y - g3.uBase.y * ((saddle.y - g3.rootIn.y) * 0.52))}, ${fmt(saddle.x - vDirX * saddleTanSpan, saddle.y)}, ${fmt(saddle.x, saddle.y)}`;
  const saddleUp = `C ${fmt(saddle.x + vDirX * (saddleTanSpan * 0.85), saddle.y)}, ${fmt(g4.rootOut.x - g4.uBase.x * Math.max(0.14 * u, (saddle.y - g4.rootOut.y) * 0.65), g4.rootOut.y - g4.uBase.y * Math.max(0.14 * u, (saddle.y - g4.rootOut.y) * 0.65))}, ${fmt(g4.rootOut.x, g4.rootOut.y)}`;

  // Outer palm heel & forearm extending gracefully off the bottom edge
  const botY = Math.max(canvasH + 24, wristOut.y, wristIn.y, thumbHeel.y + 0.8 * u);
  const outWristPt = { x: wristOut.x, y: botY };
  const inWristPt = { x: wristIn.x, y: botY };
  const palmOutAnchor = {
    x: Math.min(palmHeel.x, g0.rootOut.x - 0.18 * u) * (sign === -1 ? 1 : 0) +
      Math.max(palmHeel.x, g0.rootOut.x + 0.18 * u) * (sign === 1 ? 1 : 0),
    y: Math.max(palmHeel.y, g0.rootOut.y + 0.58 * u),
  };

  const palmOutSeg1 = `C ${fmt(outWristPt.x - sign * 0.08 * u, botY - 0.6 * u)}, ${fmt(palmOutAnchor.x + sign * 0.1 * u, palmOutAnchor.y + 0.48 * u)}, ${fmt(palmOutAnchor.x, palmOutAnchor.y)}`;
  const palmOutSeg2 = `C ${fmt(palmOutAnchor.x - sign * 0.1 * u, palmOutAnchor.y - 0.48 * u)}, ${fmt(g0.rootOut.x - g0.uBase.x * (0.34 * u), g0.rootOut.y - g0.uBase.y * (0.34 * u))}, ${fmt(g0.rootOut.x, g0.rootOut.y)}`;

  const heelPt = {
    x: thumbHeel.x,
    y: Math.max(thumbHeel.y, g4.rootIn.y + 0.48 * u, saddle.y + 0.36 * u),
  };
  const heelDir = {
    x: (inWristPt.x - heelPt.x) * 0.35 + sign * 0.08 * u,
    y: Math.max(0.45 * u, (botY - heelPt.y) * 0.45),
  };
  const heelNorm = Math.hypot(heelDir.x, heelDir.y) || 1;
  heelDir.x /= heelNorm;
  heelDir.y /= heelNorm;

  const thumbHeelSeg1 = `C ${fmt(g4.rootIn.x - g4.uBase.x * (0.24 * u), g4.rootIn.y - g4.uBase.y * (0.24 * u))}, ${fmt(heelPt.x - heelDir.x * (0.24 * u), heelPt.y - heelDir.y * (0.24 * u))}, ${fmt(heelPt.x, heelPt.y)}`;
  const thumbHeelSeg2 = `C ${fmt(heelPt.x + heelDir.x * (0.38 * u), heelPt.y + heelDir.y * (0.38 * u))}, ${fmt(inWristPt.x - sign * 0.04 * u, botY - 0.48 * u)}, ${fmt(inWristPt.x, botY)}`;

  const silhouetteD = [
    `M ${fmt(outWristPt.x, outWristPt.y)}`,
    palmOutSeg1,
    palmOutSeg2,
    ...shaftUp(g0),
    ...tipDome(g0),
    ...shaftDown(g0),
    valleyDown(g0, v01),
    valleyUp(v01, g1),
    ...shaftUp(g1),
    ...tipDome(g1),
    ...shaftDown(g1),
    valleyDown(g1, v12),
    valleyUp(v12, g2),
    ...shaftUp(g2),
    ...tipDome(g2),
    ...shaftDown(g2),
    valleyDown(g2, v23),
    valleyUp(v23, g3),
    ...shaftUp(g3),
    ...tipDome(g3),
    ...shaftDown(g3),
    saddleDown,
    saddleUp,
    ...shaftUp(g4),
    ...tipDome(g4),
    ...shaftDown(g4),
    thumbHeelSeg1,
    thumbHeelSeg2,
    'Z',
  ].join(' ');

  // Delicate web creases + inner curved thumbnail
  const nailStart = {
    x: g4.tipCenter.x + g4.uTip.x * (g4.r * 0.62) + g4.nTip.x * (g4.r * 0.28),
    y: g4.tipCenter.y + g4.uTip.y * (g4.r * 0.62) + g4.nTip.y * (g4.r * 0.28),
  };
  const nailMid = {
    x: g4.tipCenter.x + g4.uTip.x * (g4.r * 0.14) - g4.nTip.x * (g4.r * 0.1),
    y: g4.tipCenter.y + g4.uTip.y * (g4.r * 0.14) - g4.nTip.y * (g4.r * 0.1),
  };
  const nailEnd = {
    x: g4.tipCenter.x - g4.uTip.x * (g4.r * 0.26) + g4.nTip.x * (g4.r * 0.4),
    y: g4.tipCenter.y - g4.uTip.y * (g4.r * 0.26) + g4.nTip.y * (g4.r * 0.4),
  };

  const avgDown = (a: FingerScreenGeom, b: FingerScreenGeom) => ({
    x: -(a.uBase.x + b.uBase.x) * 0.5,
    y: -(a.uBase.y + b.uBase.y) * 0.5,
  });
  const d01 = avgDown(g0, g1);
  const d12 = avgDown(g1, g2);
  const d23 = avgDown(g2, g3);

  const detailsD = [
    `M ${fmt(v01.x, v01.y)} Q ${fmt(v01.x + d01.x * 0.08 * u, v01.y + d01.y * 0.08 * u)}, ${fmt(v01.x + d01.x * 0.16 * u, v01.y + d01.y * 0.16 * u)}`,
    `M ${fmt(v12.x, v12.y)} Q ${fmt(v12.x + d12.x * 0.09 * u, v12.y + d12.y * 0.09 * u)}, ${fmt(v12.x + d12.x * 0.18 * u, v12.y + d12.y * 0.18 * u)}`,
    `M ${fmt(v23.x, v23.y)} Q ${fmt(v23.x + d23.x * 0.08 * u, v23.y + d23.y * 0.08 * u)}, ${fmt(v23.x + d23.x * 0.17 * u, v23.y + d23.y * 0.17 * u)}`,
    `M ${fmt(nailStart.x, nailStart.y)} Q ${fmt(nailMid.x, nailMid.y)}, ${fmt(nailEnd.x, nailEnd.y)}`,
  ].join(' ');

  let activeFingerD = '';
  if (activeIdx !== null && activeIdx >= 0 && activeIdx <= 4) {
    const g = geoms[activeIdx]!;
    if (activeIdx === 0) {
      activeFingerD = [
        `M ${fmt(g0.rootOut.x - g0.uBase.x * (0.26 * u), g0.rootOut.y - g0.uBase.y * (0.26 * u))}`,
        `L ${fmt(g0.rootOut.x, g0.rootOut.y)}`,
        ...shaftUp(g0),
        ...tipDome(g0),
        ...shaftDown(g0),
        valleyDown(g0, v01),
      ].join(' ');
    } else if (activeIdx === 1) {
      activeFingerD = [
        `M ${fmt(v01.x, v01.y)}`,
        valleyUp(v01, g1),
        ...shaftUp(g1),
        ...tipDome(g1),
        ...shaftDown(g1),
        valleyDown(g1, v12),
      ].join(' ');
    } else if (activeIdx === 2) {
      activeFingerD = [
        `M ${fmt(v12.x, v12.y)}`,
        valleyUp(v12, g2),
        ...shaftUp(g2),
        ...tipDome(g2),
        ...shaftDown(g2),
        valleyDown(g2, v23),
      ].join(' ');
    } else if (activeIdx === 3) {
      activeFingerD = [
        `M ${fmt(v23.x + d23.x * 0.14 * u, v23.y + d23.y * 0.14 * u)}`,
        `L ${fmt(v23.x, v23.y)}`,
        valleyUp(v23, g3),
        ...shaftUp(g3),
        ...tipDome(g3),
        ...shaftDown(g3),
        saddleDown,
      ].join(' ');
    } else {
      activeFingerD = [
        `M ${fmt(saddle.x, saddle.y)}`,
        saddleUp,
        ...shaftUp(g),
        ...tipDome(g),
        ...shaftDown(g),
        `C ${fmt(g.rootIn.x - g.uBase.x * (0.18 * u), g.rootIn.y - g.uBase.y * (0.18 * u))}, ${fmt(heelPt.x - heelDir.x * (0.28 * u), heelPt.y - heelDir.y * (0.28 * u))}, ${fmt(g.rootIn.x - g.uBase.x * (0.34 * u), g.rootIn.y - g.uBase.y * (0.34 * u))}`,
      ].join(' ');
    }
  }

  return { silhouetteD, detailsD, activeFingerD };
}
