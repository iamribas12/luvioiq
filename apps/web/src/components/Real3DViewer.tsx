import { lazy, Suspense } from 'react';
import type { Hotspot3DItem, Real3DModelInnerProps } from './Real3DModelInner';

const LazyReal3DModel = lazy(() => import('./Real3DModelInner'));

export type { Hotspot3DItem };

export function Real3DViewer({
  className = 'h-64 w-full',
  ...props
}: Real3DModelInnerProps) {
  return (
    <div className={`relative select-none ${className}`}>
      <Suspense
        fallback={
          <div className="flex h-full w-full items-center justify-center">
            <div className="flex flex-col items-center gap-2 text-[11px] font-medium text-zinc-400">
              <div
                className="h-10 w-10 animate-spin rounded-full border-2 border-zinc-300 border-t-[#5B5FEF]"
                aria-hidden="true"
              />
              <span>Loading 3D Engine…</span>
            </div>
          </div>
        }
      >
        <LazyReal3DModel className="h-full w-full" {...props} />
      </Suspense>
    </div>
  );
}
