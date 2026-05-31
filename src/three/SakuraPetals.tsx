import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';

// ── Constants ─────────────────────────────────────────────────────────
const GUST_POOL       = 25;
const DRIFT_RADIUS    = 7;
const DRIFT_STRENGTH  = 0.032;
const DRIFT_DECAY     = 0.91;
const PARALLAX_AMP    = 0.4;
const PARALLAX_LERP   = 0.022;
const GUST_THRESHOLD  = 0.009;
const GUST_DECAY_RATE = 0.017;
const GUST_SPAWN_MAX  = 4;
// ─────────────────────────────────────────────────────────────────────

interface Particle {
  t: number; speed: number;
  mx: number; my: number; mz: number;
  cx: number; cy: number; cz: number;
  randomRadiusOffset: number;
  rotX: number; rotY: number;
  wobbleSpeedX: number; wobbleSpeedY: number;
  driftX: number; driftY: number;
  isGustActive: boolean;
  gustLife: number;
  gustVx: number; gustVy: number;
}

export function EnhancedSakuraInner({
  count = 100,
  magnetRadius = 10,
  ringRadius = 12,
  waveSpeed = 0.3,
  waveAmplitude = 1.5,
  particleSize = 0.75,
  lerpSpeed = 0.025,
  colorDark = '#ff5c8a',
  colorLight = '#d4708a',
  autoAnimate = true,
  particleVariance = 1.5,
  rotationSpeed = 0.05,
  depthFactor = 1,
  pulseSpeed = 2,
  fieldStrength = 8,
  dark = false,
  enableGust = true,
  enableParallax = true,
}: {
  count?: number; magnetRadius?: number; ringRadius?: number;
  waveSpeed?: number; waveAmplitude?: number; particleSize?: number;
  lerpSpeed?: number; colorDark?: string; colorLight?: string;
  autoAnimate?: boolean; particleVariance?: number; rotationSpeed?: number;
  depthFactor?: number; pulseSpeed?: number; fieldStrength?: number;
  dark?: boolean; enableGust?: boolean; enableParallax?: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null!);
  const { viewport, camera } = useThree();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const globalMouse = useRef({ x: 0, y: 0 });

  const lastMousePos      = useRef({ x: 0, y: 0 });
  const lastMouseMoveTime = useRef(0);
  const virtualMouse      = useRef({ x: 0, y: 0 });
  const mouseVelocity     = useRef({ x: 0, y: 0 });
  const prevPointer       = useRef({ x: 0, y: 0 });

  const particles = useMemo<Particle[]>(() => {
    const list: Particle[] = [];
    const w = viewport.width  || 100;
    const h = viewport.height || 100;
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * w;
      const y = (Math.random() - 0.5) * h;
      const z = (Math.random() - 0.5) * 20;
      list.push({
        t: Math.random() * 100,
        speed: 0.01 + Math.random() / 200,
        mx: x, my: y, mz: z,
        cx: x, cy: y, cz: z,
        randomRadiusOffset: (Math.random() - 0.5) * 2,
        rotX: Math.random() * Math.PI,
        rotY: Math.random() * Math.PI,
        wobbleSpeedX: (Math.random() - 0.5) * 0.05,
        wobbleSpeedY: (Math.random() - 0.5) * 0.05,
        driftX: 0, driftY: 0,
        isGustActive: false, gustLife: 0,
        gustVx: 0, gustVy: 0,
      });
    }
    return list;
  }, [count, viewport.width, viewport.height]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      globalMouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      globalMouse.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    
    const handleBlast = () => {
      particles.forEach(p => {
        p.isGustActive = true;
        p.gustLife = 1.2 + Math.random() * 0.5;
        const angle = Math.random() * Math.PI * 2;
        const mag = 10 + Math.random() * 15;
        p.gustVx = Math.cos(angle) * mag;
        p.gustVy = Math.sin(angle) * mag;
      });
    };
    window.addEventListener('sakura-blast', handleBlast);
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('sakura-blast', handleBlast);
    };
  }, [particles]);

  useFrame(state => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const { viewport: v } = state;
    const m = globalMouse.current;

    // ── Mouse velocity ──────────────────────────────────────────────
    const dvx = m.x - prevPointer.current.x;
    const dvy = m.y - prevPointer.current.y;
    mouseVelocity.current.x = mouseVelocity.current.x * 0.75 + dvx * 0.25;
    mouseVelocity.current.y = mouseVelocity.current.y * 0.75 + dvy * 0.25;
    prevPointer.current = { x: m.x, y: m.y };
    const mSpeed = Math.sqrt(mouseVelocity.current.x ** 2 + mouseVelocity.current.y ** 2);

    const mouseDelta = Math.sqrt((m.x - lastMousePos.current.x) ** 2 + (m.y - lastMousePos.current.y) ** 2);
    if (mouseDelta > 0.001) {
      lastMouseMoveTime.current = Date.now();
      lastMousePos.current = { x: m.x, y: m.y };
    }

    // ── Smooth virtual mouse + auto-animate ─────────────────────────
    let destX = (m.x * v.width)  / 2;
    let destY = (m.y * v.height) / 2;
    if (autoAnimate && Date.now() - lastMouseMoveTime.current > 2000) {
      const time = state.clock.getElapsedTime();
      destX = Math.sin(time * 0.5) * (v.width  / 4);
      destY = Math.cos(time * 0.5 * 2) * (v.height / 4);
    }
    virtualMouse.current.x += (destX - virtualMouse.current.x) * 0.04;
    virtualMouse.current.y += (destY - virtualMouse.current.y) * 0.04;
    const targetX = virtualMouse.current.x;
    const targetY = virtualMouse.current.y;
    const globalRotation = state.clock.getElapsedTime() * rotationSpeed;

    // ── Camera parallax ─────────────────────────────────────────────
    if (enableParallax) {
      camera.position.x += (m.x * PARALLAX_AMP - camera.position.x) * PARALLAX_LERP;
      camera.position.y += (m.y * PARALLAX_AMP - camera.position.y) * PARALLAX_LERP;
    }

    // ── Gust activation ─────────────────────────────────────────────
    if (enableGust && mSpeed > GUST_THRESHOLD) {
      const slots = Math.min(GUST_SPAWN_MAX, Math.ceil(mSpeed / GUST_THRESHOLD));
      let activated = 0;
      for (let i = count - GUST_POOL; i < count && activated < slots; i++) {
        const p = particles[i];
        if (!p.isGustActive) {
          p.isGustActive = true; p.gustLife = 1.0;
          p.cx = targetX + (Math.random() - 0.5) * 1.5;
          p.cy = targetY + (Math.random() - 0.5) * 1.5;
          p.cz = (Math.random() - 0.5) * 4;
          const angle = Math.atan2(mouseVelocity.current.y, mouseVelocity.current.x) + (Math.random() - 0.5) * 1.2;
          const mag   = mSpeed * v.width * 0.4;
          p.gustVx = Math.cos(angle) * mag;
          p.gustVy = Math.sin(angle) * mag;
          activated++;
        }
      }
    }

    const worldMouseX = (m.x * v.width)  / 2;
    const worldMouseY = (m.y * v.height) / 2;

    // ── Per-particle update ─────────────────────────────────────────
    for (let i = 0; i < count; i++) {
      const p = particles[i];

      // GUST MODE
      if (p.isGustActive) {
        p.gustLife -= GUST_DECAY_RATE;
        if (p.gustLife <= 0) {
          p.isGustActive = false; p.gustLife = 0;
          p.mx = (Math.random() - 0.5) * v.width;
          p.my = v.height / 2 + 2;
          p.cx = p.mx; p.cy = p.my;
          p.driftX = 0; p.driftY = 0;
        } else {
          p.cx += p.gustVx * 0.04;
          p.cy += p.gustVy * 0.04;
          p.gustVx *= 0.93; p.gustVy *= 0.93;
          p.rotX += p.wobbleSpeedX * 2;
          p.rotY += p.wobbleSpeedY * 2;
          const gs = p.gustLife * particleSize * 0.9;
          dummy.position.set(p.cx, p.cy, p.cz);
          dummy.rotation.set(p.rotX, p.rotY, p.t * 0.2);
          dummy.scale.set(gs, gs * 0.6, gs);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
          continue;
        }
      }

      // AMBIENT MODE
      p.t   += p.speed / 2;
      const t = p.t;

      // Flow left and down with individual variance for a natural look
      const windX = 1.5 + Math.sin(p.randomRadiusOffset * 3) * 0.8;
      const windY = 1.2 + Math.cos(p.randomRadiusOffset * 3) * 0.5;

      p.my -= p.speed * windY * 1.5;
      p.mx -= p.speed * windX * 1.5;
      
      if (p.my < -v.height / 2 - 2 || p.mx < -v.width / 2 - 2) {
        if (Math.random() > 0.5) {
          p.my = v.height / 2 + 2;
          p.mx = (Math.random() - 0.5) * v.width + v.width / 4; // Biased slightly to the right
        } else {
          p.mx = v.width / 2 + 2;
          p.my = (Math.random() - 0.5) * v.height + v.height / 4; // Biased slightly to the top
        }
        p.cy = p.my; p.cx = p.mx;
        p.driftX = 0; p.driftY = 0;
      }

      // Proximity drift
      const dxM  = p.cx - worldMouseX;
      const dyM  = p.cy - worldMouseY;
      const distM = Math.sqrt(dxM * dxM + dyM * dyM);
      if (distM < DRIFT_RADIUS && distM > 0.1) {
        const str = DRIFT_STRENGTH * (1 - distM / DRIFT_RADIUS);
        p.driftX += (dxM / distM) * str;
        p.driftY += (dyM / distM) * str;
      }
      p.driftX *= DRIFT_DECAY;
      p.driftY *= DRIFT_DECAY;

      // Magnet ring
      const projFactor  = 1 - p.cz / 50;
      const projTargetX = targetX * projFactor;
      const projTargetY = targetY * projFactor;
      const dx = p.mx - projTargetX;
      const dy = p.my - projTargetY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      let tpx = p.mx + p.driftX;
      let tpy = p.my + p.driftY;
      let tpz = p.mz * depthFactor;

      if (dist < magnetRadius) {
        const angle = Math.atan2(dy, dx) + globalRotation;
        const wave  = Math.sin(t * waveSpeed + angle) * (0.5 * waveAmplitude);
        const dev   = p.randomRadiusOffset * (5 / (fieldStrength + 0.1));
        const r     = ringRadius + wave + dev;
        tpx = projTargetX + r * Math.cos(angle) + p.driftX;
        tpy = projTargetY + r * Math.sin(angle) + p.driftY;
        tpz = p.mz * depthFactor + Math.sin(t) * waveAmplitude * depthFactor;
      }

      p.cx += (tpx - p.cx) * lerpSpeed;
      p.cy += (tpy - p.cy) * lerpSpeed;
      p.cz += (tpz - p.cz) * lerpSpeed;
      p.rotX += p.wobbleSpeedX;
      p.rotY += p.wobbleSpeedY;

      const distFromRing = Math.abs(Math.sqrt((p.cx - projTargetX) ** 2 + (p.cy - projTargetY) ** 2) - ringRadius);
      const sf = Math.max(0, Math.min(1, 1 - distFromRing / 10));
      const fs = (1 + sf * 2.0) * (0.8 + Math.sin(t * pulseSpeed) * 0.2 * particleVariance) * particleSize;

      dummy.position.set(p.cx, p.cy, p.cz);
      dummy.rotation.set(p.rotX, p.rotY, t * 0.2);
      dummy.scale.set(fs, fs * 0.6, fs);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <circleGeometry args={[0.08, 14]} />
      <meshBasicMaterial color={dark ? colorDark : colorLight} transparent opacity={0.65} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

export default function SakuraPetals({ count = 100, dark = false }: { count?: number; dark?: boolean }) {
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
      <Canvas camera={{ position: [0, 0, 15], fov: 35 }} gl={{ alpha: true, antialias: false }}>
        <EnhancedSakuraInner count={count} dark={dark} />
      </Canvas>
    </div>
  );
}
