import { Canvas } from '@react-three/fiber';
import { EnhancedSakuraInner } from './SakuraPetals';

const isMobile = typeof window !== 'undefined' &&
  ('ontouchstart' in window || navigator.maxTouchPoints > 0);

interface Props {
  isDark: boolean;
  enabled: boolean;
}

export default function GlobalSakuraBackground({ isDark, enabled }: Props) {
  if (!enabled) return null;

  return (
    <div
      id="sakura-global-canvas"
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2,
        pointerEvents: 'none',
        userSelect: 'none',
      }}
    >
      <Canvas
        camera={{ position: [0, 0, 15], fov: 35 }}
        gl={{ alpha: true, antialias: false, powerPreference: 'default' }}
        dpr={Math.min(window.devicePixelRatio, 1.5)}
        frameloop="always"
        style={{ width: '100%', height: '100%' }}
      >
        <EnhancedSakuraInner
          count={isMobile ? 60 : 100}
          dark={isDark}
          enableGust={!isMobile}
          enableParallax={!isMobile}
        />
      </Canvas>
    </div>
  );
}
