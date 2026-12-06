import '@google/model-viewer';
import { useEffect, useRef } from 'react';
import {
  applyModelColorSwatch,
  type ModelViewerWithMaterial,
} from '../utils/modelMaterial';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          src?: string;
          poster?: string;
          alt?: string;
          ar?: boolean;
          'ar-modes'?: string;
          'camera-controls'?: boolean;
          'auto-rotate'?: boolean;
          'auto-rotate-delay'?: string;
          'rotation-per-second'?: string;
          'shadow-intensity'?: string;
          'shadow-softness'?: string;
          exposure?: string;
          'interaction-prompt'?: string;
          'touch-action'?: string;
          'camera-orbit'?: string;
          style?: React.CSSProperties;
        },
        HTMLElement
      >;
    }
  }
}

export interface Hotspot3DItem {
  position: string;
  normal: string;
  label: string;
  detail: string;
}

export interface Real3DModelInnerProps {
  src?: string;
  colorHex: string;
  orbitDeg?: number;
  autoRotate?: boolean;
  hotspots?: Hotspot3DItem[];
  activeHotspot?: number;
  onSelectHotspot?: (idx: number) => void;
  className?: string;
}

export default function Real3DModelInner({
  src = '/models/studio-headphones.glb',
  colorHex,
  orbitDeg,
  autoRotate = true,
  hotspots = [],
  activeHotspot = 0,
  onSelectHotspot,
  className = 'h-64 w-full',
}: Real3DModelInnerProps) {
  const viewerRef = useRef<ModelViewerWithMaterial | null>(null);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    const applyColor = () => {
      applyModelColorSwatch(viewer, colorHex);
    };

    applyColor();
    viewer.addEventListener('load', applyColor);
    return () => {
      viewer.removeEventListener('load', applyColor);
    };
  }, [colorHex]);

  return (
    <model-viewer
      ref={(el: HTMLElement | null) => {
        viewerRef.current = el as ModelViewerWithMaterial | null;
      }}
      src={src}
      alt="Interactive 3D Studio Pro Wireless Headphones"
      camera-controls
      touch-action="pan-y"
      ar
      ar-modes="webxr scene-viewer quick-look"
      auto-rotate={autoRotate || undefined}
      auto-rotate-delay="900"
      rotation-per-second="18deg"
      shadow-intensity="0.85"
      shadow-softness="0.9"
      exposure="1.08"
      interaction-prompt="none"
      {...(typeof orbitDeg === 'number'
        ? { 'camera-orbit': `${orbitDeg}deg 76deg 108%` }
        : {})}
      style={{ width: '100%', height: '100%', backgroundColor: 'transparent' }}
      className={className}
    >
      {hotspots.map((hs, idx) => (
        <button
          key={hs.label}
          type="button"
          slot={`hotspot-${idx + 1}`}
          data-position={hs.position}
          data-normal={hs.normal}
          onClick={() => onSelectHotspot?.(idx)}
          className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold shadow-md transition ${
            activeHotspot === idx
              ? 'border-white bg-[#5B5FEF] text-white'
              : 'border-zinc-300 bg-white/95 text-zinc-900 hover:border-[#5B5FEF]'
          }`}
        >
          {hs.label}
        </button>
      ))}
    </model-viewer>
  );
}
