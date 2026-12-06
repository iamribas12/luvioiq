export interface ModelViewerWithMaterial extends HTMLElement {
  model?: {
    materials?: Array<{
      pbrMetallicRoughness?: {
        setBaseColorFactor: (rgba: [number, number, number, number]) => void;
      };
    }>;
  };
  positionAndNormalFromPoint?: (
    pixelX: number,
    pixelY: number,
  ) => { position: { toString: () => string }; normal: { toString: () => string } } | null;
  activateAR?: () => void;
}

export function hexToRgbaFactor(hex: string): [number, number, number, number] {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [1, 1, 1, 1];
  }
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [r, g, b, 1];
}

export function applyModelColorSwatch(
  viewer: ModelViewerWithMaterial | null,
  hex: string,
): boolean {
  const material = viewer?.model?.materials?.[0];
  if (!material?.pbrMetallicRoughness) return false;
  material.pbrMetallicRoughness.setBaseColorFactor(hexToRgbaFactor(hex));
  return true;
}
