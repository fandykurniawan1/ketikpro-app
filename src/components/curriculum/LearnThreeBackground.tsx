import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface LearnThreeBackgroundProps {
  hoveredKeysRef: React.MutableRefObject<string[]>;
  hoverPulseRef: React.MutableRefObject<number>;
}

interface FloatingKeycapItem {
  group: THREE.Group;
  label: string;
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  phase: number;
  floatAmp: number;
  floatFreq: number;
  rotSpeedX: number;
  rotSpeedY: number;
  topMaterial: THREE.MeshStandardMaterial;
  baseEmissiveHex: number;
}

const KEYCAP_SPECS: Array<{
  label: string;
  bgHex: string;
  borderHex: string;
  textHex: string;
  emissiveHex: number;
  pos: [number, number, number];
  scale: number;
}> = [
  { label: 'F', bgHex: '#ffedd5', borderHex: '#fb923c', textHex: '#c2410c', emissiveHex: 0xf97316, pos: [-7.4, 3.3, -3.2], scale: 1.08 },
  { label: 'J', bgHex: '#dbeafe', borderHex: '#38bdf8', textHex: '#0369a1', emissiveHex: 0x0ea5e9, pos: [7.6, 3.1, -3.0], scale: 1.08 },
  { label: 'D', bgHex: '#dcfce7', borderHex: '#34d399', textHex: '#047857', emissiveHex: 0x10b981, pos: [-8.6, -0.4, -4.4], scale: 0.96 },
  { label: 'K', bgHex: '#f3e8ff', borderHex: '#c084fc', textHex: '#7e22ce', emissiveHex: 0xa855f7, pos: [8.4, -0.6, -4.2], scale: 0.96 },
  { label: 'A', bgHex: '#ffe4e6', borderHex: '#fb7185', textHex: '#be123c', emissiveHex: 0xf43f5e, pos: [-6.4, -3.6, -2.8], scale: 0.98 },
  { label: ';', bgHex: '#fce7f3', borderHex: '#f472b6', textHex: '#be185d', emissiveHex: 0xec4899, pos: [6.7, -3.4, -2.6], scale: 0.98 },
  { label: 'S', bgHex: '#fef3c7', borderHex: '#fbbf24', textHex: '#b45309', emissiveHex: 0xf59e0b, pos: [-3.2, 4.3, -5.5], scale: 0.88 },
  { label: 'L', bgHex: '#fae8ff', borderHex: '#e879f9', textHex: '#a21caf', emissiveHex: 0xd946ef, pos: [3.4, 4.2, -5.6], scale: 0.88 },
  { label: 'R', bgHex: '#cffafe', borderHex: '#22d3ee', textHex: '#0e7490', emissiveHex: 0x06b6d4, pos: [-3.6, -4.2, -5.2], scale: 0.85 },
  { label: 'U', bgHex: '#ffedd5', borderHex: '#fdba74', textHex: '#ea580c', emissiveHex: 0xf97316, pos: [3.5, -4.1, -5.4], scale: 0.85 },
];

function createKeycapTexture(label: string, bgHex: string, borderHex: string, textHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Soft pastel gradient base
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, bgHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Rounded inner cap border
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.roundRect(18, 18, 220, 220, 42);
    ctx.stroke();

    // Subtle glossy shine at top-left
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.roundRect(36, 32, 184, 34, 16);
    ctx.fill();

    // Bold monospace letter
    ctx.fillStyle = textHex;
    ctx.font = '900 124px "JetBrains Mono", "Space Grotesk", ui-monospace, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 134);

    // Tactile bump on F and J
    if (label === 'F' || label === 'J') {
      ctx.fillStyle = borderHex;
      ctx.beginPath();
      ctx.roundRect(96, 200, 64, 10, 5);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.45, 'rgba(255, 237, 213, 0.65)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRoundedKeycapGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const s = 0.64;
  const r = 0.16;
  shape.moveTo(-s + r, -s);
  shape.lineTo(s - r, -s);
  shape.quadraticCurveTo(s, -s, s, -s + r);
  shape.lineTo(s, s - r);
  shape.quadraticCurveTo(s, s, s - r, s);
  shape.lineTo(-s + r, s);
  shape.quadraticCurveTo(-s, s, -s, s - r);
  shape.lineTo(-s, -s + r);
  shape.quadraticCurveTo(-s, -s, -s + r, -s);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.12,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

export const LearnThreeBackground: React.FC<LearnThreeBackgroundProps> = ({
  hoveredKeysRef,
  hoverPulseRef,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const initW = Math.max(container.clientWidth || window.innerWidth, 320);
    const initH = Math.max(container.clientHeight || window.innerHeight, 320);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, initW / initH, 0.1, 60);
    camera.position.set(0, 0, 12.5);

    // Warm soft lighting
    const hemiLight = new THREE.HemisphereLight(0xfffbeb, 0xfed7aa, 1.35);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.1);
    keyLight.position.set(6, 9, 10);
    scene.add(keyLight);

    const pulseLight = new THREE.PointLight(0xfb923c, 0.8, 28);
    pulseLight.position.set(0, 1.5, 6);
    scene.add(pulseLight);

    // Shared keycap geometry + top cap face
    const bodyGeo = createRoundedKeycapGeometry();
    const faceGeo = new THREE.PlaneGeometry(1.12, 1.12);
    const texturesToDispose: THREE.Texture[] = [];
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const keycapItems: FloatingKeycapItem[] = KEYCAP_SPECS.map((spec, idx) => {
      const capGroup = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(spec.borderHex).lerp(new THREE.Color('#ffffff'), 0.45),
        roughness: 0.35,
        metalness: 0.08,
        transparent: true,
        opacity: 0.86,
      });
      const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
      capGroup.add(bodyMesh);

      const faceTex = createKeycapTexture(spec.label, spec.bgHex, spec.borderHex, spec.textHex);
      texturesToDispose.push(faceTex);
      const topMat = new THREE.MeshStandardMaterial({
        map: faceTex,
        roughness: 0.25,
        metalness: 0.05,
        emissive: new THREE.Color(spec.emissiveHex),
        emissiveIntensity: 0.06,
        transparent: true,
        opacity: 0.94,
      });
      const faceMesh = new THREE.Mesh(faceGeo, topMat);
      faceMesh.position.z = 0.31;
      capGroup.add(faceMesh);

      capGroup.position.set(...spec.pos);
      capGroup.scale.setScalar(spec.scale);
      const baseRot = new THREE.Euler(
        (idx % 2 === 0 ? 1 : -1) * 0.22,
        (idx % 3 === 0 ? -1 : 1) * 0.28,
        (idx % 2 === 0 ? -1 : 1) * 0.14
      );
      capGroup.rotation.copy(baseRot);
      worldGroup.add(capGroup);

      return {
        group: capGroup,
        label: spec.label.toLowerCase(),
        basePos: new THREE.Vector3(...spec.pos),
        baseRot,
        phase: idx * 0.95,
        floatAmp: 0.22 + (idx % 3) * 0.06,
        floatFreq: 0.42 + (idx % 4) * 0.08,
        rotSpeedX: (idx % 2 === 0 ? 1 : -1) * 0.14,
        rotSpeedY: (idx % 3 === 0 ? 1 : -1) * 0.2,
        topMaterial: topMat,
        baseEmissiveHex: spec.emissiveHex,
      };
    });

    // Floating pastel light particles
    const particleCount = 72;
    const pPositions = new Float32Array(particleCount * 3);
    const pColors = new Float32Array(particleCount * 3);
    const pPalette = [
      new THREE.Color('#fb923c'),
      new THREE.Color('#fbbf24'),
      new THREE.Color('#38bdf8'),
      new THREE.Color('#34d399'),
      new THREE.Color('#f472b6'),
    ];
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 22;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 14;
      pPositions[i * 3 + 2] = -2 - Math.random() * 7;
      const col = pPalette[i % pPalette.length]!;
      pColors[i * 3] = col.r;
      pColors[i * 3 + 1] = col.g;
      pColors[i * 3 + 2] = col.b;
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
    const pTex = createSoftParticleTexture();
    texturesToDispose.push(pTex);
    const pMat = new THREE.PointsMaterial({
      size: 0.42,
      map: pTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Distant rotating colorful mini confetti & star gems
    const confettiGeo = new THREE.OctahedronGeometry(0.16, 0);
    const confettiPalette = [0xfb923c, 0xfbbf24, 0x38bdf8, 0x34d399, 0xe879f9, 0xfb7185];
    const confettiItems: Array<{
      mesh: THREE.Mesh;
      baseY: number;
      phase: number;
      speedY: number;
      spinX: number;
      spinY: number;
    }> = [];
    for (let i = 0; i < 24; i++) {
      const cMat = new THREE.MeshStandardMaterial({
        color: confettiPalette[i % confettiPalette.length]!,
        emissive: confettiPalette[i % confettiPalette.length]!,
        emissiveIntensity: 0.25,
        roughness: 0.3,
        transparent: true,
        opacity: 0.72,
      });
      const cMesh = new THREE.Mesh(confettiGeo, cMat);
      const bx = (Math.random() - 0.5) * 20;
      const by = (Math.random() - 0.5) * 12;
      const bz = -5 - Math.random() * 5.5;
      cMesh.position.set(bx, by, bz);
      cMesh.scale.set(1, 1.35, 0.45);
      worldGroup.add(cMesh);
      confettiItems.push({
        mesh: cMesh,
        baseY: by,
        phase: i * 0.7,
        speedY: 0.45 + (i % 4) * 0.14,
        spinX: (i % 2 === 0 ? 1 : -1) * (0.6 + (i % 3) * 0.25),
        spinY: (i % 3 === 0 ? 1 : -1) * (0.8 + (i % 2) * 0.3),
      });
    }

    // Cursor parallax state
    const targetPointer = { x: 0, y: 0 };
    const currentPointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      targetPointer.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      targetPointer.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    // Responsive sizing
    const handleResize = () => {
      const w = Math.max(container.clientWidth || window.innerWidth, 240);
      const h = Math.max(container.clientHeight || window.innerHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    // Animation loop paused completely when tab hidden via visibilitychange
    let rafId = 0;
    let isDisposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let hoverSpinBoost = 0;
    let lastSeenPulse = hoverPulseRef.current;

    const animate = (now: number) => {
      if (isDisposed || document.hidden) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      if (hoverPulseRef.current !== lastSeenPulse) {
        lastSeenPulse = hoverPulseRef.current;
        hoverSpinBoost = Math.min(1.5, hoverSpinBoost + 0.85);
      }
      hoverSpinBoost = Math.max(0, hoverSpinBoost - dt * 1.4);

      // Frame-rate independent gentle cursor parallax damping
      const pointerAlpha = 1 - Math.exp(-4.2 * dt);
      currentPointer.x += (targetPointer.x - currentPointer.x) * pointerAlpha;
      currentPointer.y += (targetPointer.y - currentPointer.y) * pointerAlpha;

      worldGroup.rotation.y = currentPointer.x * 0.07;
      worldGroup.rotation.x = currentPointer.y * 0.045;
      pulseLight.intensity = 0.72 + hoverSpinBoost * 0.85;

      const hoveredList = hoveredKeysRef.current;
      const glowAlpha = 1 - Math.exp(-6.5 * dt);

      for (const item of keycapItems) {
        const isMatchedKey = hoveredList.includes(item.label);
        const activeBoost = isMatchedKey ? 1.0 : hoverSpinBoost * 0.35;
        const t = elapsed * item.floatFreq + item.phase;

        item.group.position.y = item.basePos.y + Math.sin(t) * item.floatAmp;
        item.group.position.x = item.basePos.x + Math.cos(t * 0.65) * 0.12;
        item.group.rotation.x = item.baseRot.x + Math.sin(t * 0.8) * 0.14 + activeBoost * 0.1;
        item.group.rotation.y =
          item.baseRot.y + Math.cos(t * 0.7) * 0.2 + (isMatchedKey ? Math.sin(elapsed * 2.6) * 0.2 : 0);
        item.group.rotation.z = item.baseRot.z + Math.sin(t * 0.5) * 0.08;

        const targetEmissive = isMatchedKey ? 0.32 : 0.05 + hoverSpinBoost * 0.06;
        item.topMaterial.emissiveIntensity +=
          (targetEmissive - item.topMaterial.emissiveIntensity) * glowAlpha;
      }

      // Soft drift for pastel particles
      particles.rotation.y = elapsed * 0.025 + currentPointer.x * 0.04;
      particles.position.y = Math.sin(elapsed * 0.4) * 0.25;

      // Gentle tumbling confetti & mini stars in the distance
      for (const conf of confettiItems) {
        conf.mesh.position.y = conf.baseY + Math.sin(elapsed * conf.speedY + conf.phase) * 0.45;
        conf.mesh.rotation.x += dt * conf.spinX;
        conf.mesh.rotation.y += dt * conf.spinY;
      }

      renderer.render(scene, camera);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!isDisposed && !rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(animate);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (!document.hidden) {
      rafId = requestAnimationFrame(animate);
    }

    return () => {
      isDisposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', onPointerMove);

      for (const tex of texturesToDispose) {
        tex.dispose();
      }
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [hoveredKeysRef, hoverPulseRef]);

  return (
    <div
      ref={containerRef}
      data-testid="learn-three-background"
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 opacity-50 dark:opacity-35"
    />
  );
};
