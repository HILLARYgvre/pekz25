export const POS_STEPS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100] as const;
export const ZOOM_STEPS = [100, 110, 120, 130, 140, 150, 165] as const;

export type PosStep = (typeof POS_STEPS)[number];
export type ZoomStep = (typeof ZOOM_STEPS)[number];

const OBJECT_POS_CLASS_MAP: Record<string, string> = {
  '0-0': 'object-[0%_0%]',
  '0-10': 'object-[0%_10%]',
  '0-20': 'object-[0%_20%]',
  '0-30': 'object-[0%_30%]',
  '0-40': 'object-[0%_40%]',
  '0-50': 'object-[0%_50%]',
  '0-60': 'object-[0%_60%]',
  '0-70': 'object-[0%_70%]',
  '0-80': 'object-[0%_80%]',
  '0-90': 'object-[0%_90%]',
  '0-100': 'object-[0%_100%]',
  '10-0': 'object-[10%_0%]',
  '10-10': 'object-[10%_10%]',
  '10-20': 'object-[10%_20%]',
  '10-30': 'object-[10%_30%]',
  '10-40': 'object-[10%_40%]',
  '10-50': 'object-[10%_50%]',
  '10-60': 'object-[10%_60%]',
  '10-70': 'object-[10%_70%]',
  '10-80': 'object-[10%_80%]',
  '10-90': 'object-[10%_90%]',
  '10-100': 'object-[10%_100%]',
  '20-0': 'object-[20%_0%]',
  '20-10': 'object-[20%_10%]',
  '20-20': 'object-[20%_20%]',
  '20-30': 'object-[20%_30%]',
  '20-40': 'object-[20%_40%]',
  '20-50': 'object-[20%_50%]',
  '20-60': 'object-[20%_60%]',
  '20-70': 'object-[20%_70%]',
  '20-80': 'object-[20%_80%]',
  '20-90': 'object-[20%_90%]',
  '20-100': 'object-[20%_100%]',
  '30-0': 'object-[30%_0%]',
  '30-10': 'object-[30%_10%]',
  '30-20': 'object-[30%_20%]',
  '30-30': 'object-[30%_30%]',
  '30-40': 'object-[30%_40%]',
  '30-50': 'object-[30%_50%]',
  '30-60': 'object-[30%_60%]',
  '30-70': 'object-[30%_70%]',
  '30-80': 'object-[30%_80%]',
  '30-90': 'object-[30%_90%]',
  '30-100': 'object-[30%_100%]',
  '40-0': 'object-[40%_0%]',
  '40-10': 'object-[40%_10%]',
  '40-20': 'object-[40%_20%]',
  '40-30': 'object-[40%_30%]',
  '40-40': 'object-[40%_40%]',
  '40-50': 'object-[40%_50%]',
  '40-60': 'object-[40%_60%]',
  '40-70': 'object-[40%_70%]',
  '40-80': 'object-[40%_80%]',
  '40-90': 'object-[40%_90%]',
  '40-100': 'object-[40%_100%]',
  '50-0': 'object-[50%_0%]',
  '50-10': 'object-[50%_10%]',
  '50-20': 'object-[50%_20%]',
  '50-30': 'object-[50%_30%]',
  '50-40': 'object-[50%_40%]',
  '50-50': 'object-[50%_50%]',
  '50-60': 'object-[50%_60%]',
  '50-70': 'object-[50%_70%]',
  '50-80': 'object-[50%_80%]',
  '50-90': 'object-[50%_90%]',
  '50-100': 'object-[50%_100%]',
  '60-0': 'object-[60%_0%]',
  '60-10': 'object-[60%_10%]',
  '60-20': 'object-[60%_20%]',
  '60-30': 'object-[60%_30%]',
  '60-40': 'object-[60%_40%]',
  '60-50': 'object-[60%_50%]',
  '60-60': 'object-[60%_60%]',
  '60-70': 'object-[60%_70%]',
  '60-80': 'object-[60%_80%]',
  '60-90': 'object-[60%_90%]',
  '60-100': 'object-[60%_100%]',
  '70-0': 'object-[70%_0%]',
  '70-10': 'object-[70%_10%]',
  '70-20': 'object-[70%_20%]',
  '70-30': 'object-[70%_30%]',
  '70-40': 'object-[70%_40%]',
  '70-50': 'object-[70%_50%]',
  '70-60': 'object-[70%_60%]',
  '70-70': 'object-[70%_70%]',
  '70-80': 'object-[70%_80%]',
  '70-90': 'object-[70%_90%]',
  '70-100': 'object-[70%_100%]',
  '80-0': 'object-[80%_0%]',
  '80-10': 'object-[80%_10%]',
  '80-20': 'object-[80%_20%]',
  '80-30': 'object-[80%_30%]',
  '80-40': 'object-[80%_40%]',
  '80-50': 'object-[80%_50%]',
  '80-60': 'object-[80%_60%]',
  '80-70': 'object-[80%_70%]',
  '80-80': 'object-[80%_80%]',
  '80-90': 'object-[80%_90%]',
  '80-100': 'object-[80%_100%]',
  '90-0': 'object-[90%_0%]',
  '90-10': 'object-[90%_10%]',
  '90-20': 'object-[90%_20%]',
  '90-30': 'object-[90%_30%]',
  '90-40': 'object-[90%_40%]',
  '90-50': 'object-[90%_50%]',
  '90-60': 'object-[90%_60%]',
  '90-70': 'object-[90%_70%]',
  '90-80': 'object-[90%_80%]',
  '90-90': 'object-[90%_90%]',
  '90-100': 'object-[90%_100%]',
  '100-0': 'object-[100%_0%]',
  '100-10': 'object-[100%_10%]',
  '100-20': 'object-[100%_20%]',
  '100-30': 'object-[100%_30%]',
  '100-40': 'object-[100%_40%]',
  '100-50': 'object-[100%_50%]',
  '100-60': 'object-[100%_60%]',
  '100-70': 'object-[100%_70%]',
  '100-80': 'object-[100%_80%]',
  '100-90': 'object-[100%_90%]',
  '100-100': 'object-[100%_100%]',
};

const ZOOM_CLASS_MAP: Record<number, string> = {
  100: 'scale-100',
  110: 'scale-110',
  120: 'scale-[1.2]',
  130: 'scale-[1.3]',
  140: 'scale-[1.4]',
  150: 'scale-150',
  165: 'scale-[1.65]',
};

export function snapPos(val: number | undefined, fallback: PosStep): PosStep {
  if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
  const clamped = Math.max(0, Math.min(100, val));
  let nearest: PosStep = fallback;
  let minDist = Infinity;
  for (const step of POS_STEPS) {
    const dist = Math.abs(step - clamped);
    if (dist < minDist) {
      minDist = dist;
      nearest = step;
    }
  }
  return nearest;
}

export function snapZoom(val: number | undefined, fallback: ZoomStep = 100): ZoomStep {
  if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
  const clamped = Math.max(100, Math.min(170, val));
  let nearest: ZoomStep = fallback;
  let minDist = Infinity;
  for (const step of ZOOM_STEPS) {
    const dist = Math.abs(step - clamped);
    if (dist < minDist) {
      minDist = dist;
      nearest = step;
    }
  }
  return nearest;
}

export function getObjectPositionClass(posX?: number, posY?: number): string {
  const x = snapPos(posX, 50);
  const y = snapPos(posY, 0);
  return OBJECT_POS_CLASS_MAP[`${x}-${y}`] || 'object-top';
}

export function getImageZoomClass(zoom?: number): string {
  const z = snapZoom(zoom, 100);
  return ZOOM_CLASS_MAP[z] || 'scale-100';
}

export function getOriginClass(posX?: number, posY?: number): string {
  const x = snapPos(posX, 50);
  const y = snapPos(posY, 0);
  if (y <= 30) {
    if (x <= 30) return 'origin-top-left';
    if (x >= 70) return 'origin-top-right';
    return 'origin-top';
  }
  if (y >= 70) {
    if (x <= 30) return 'origin-bottom-left';
    if (x >= 70) return 'origin-bottom-right';
    return 'origin-bottom';
  }
  if (x <= 30) return 'origin-left';
  if (x >= 70) return 'origin-right';
  return 'origin-center';
}
