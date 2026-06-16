import type { Watermark } from '@/types';
import { applyColorFilters, getRotatedDimensions } from './imageProcessor';

export function renderFinalCanvas(
  image: HTMLImageElement,
  brightness: number,
  contrast: number,
  saturation: number,
  rotation: number,
  flipH: boolean,
  flipV: boolean,
  watermarks: Watermark[]
): HTMLCanvasElement {
  const rotated = getRotatedDimensions(image.width, image.height, rotation);
  const canvas = document.createElement('canvas');
  canvas.width = rotated.width;
  canvas.height = rotated.height;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('无法创建Canvas上下文');
  }
  
  applyColorFilters(ctx, image, brightness, contrast, saturation, rotation, flipH, flipV);
  
  watermarks.forEach((wm) => {
    ctx.save();
    ctx.font = `${wm.fontSize}px ${wm.fontFamily}`;
    ctx.fillStyle = wm.color;
    ctx.textBaseline = 'top';
    
    if (rotation !== 0) {
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      const offsetX = -image.width / 2;
      const offsetY = -image.height / 2;
      ctx.fillText(wm.text, offsetX + wm.x, offsetY + wm.y);
    } else {
      ctx.fillText(wm.text, wm.x, wm.y);
    }
    
    ctx.restore();
  });
  
  return canvas;
}

export function exportAsPNG(canvas: HTMLCanvasElement, filename: string = 'image'): void {
  const link = document.createElement('a');
  link.download = `${filename}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function exportAsJPEG(
  canvas: HTMLCanvasElement,
  quality: number = 0.9,
  filename: string = 'image'
): Promise<void> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('导出失败'));
          return;
        }
        
        const link = document.createElement('a');
        link.download = `${filename}.jpg`;
        link.href = URL.createObjectURL(blob);
        link.click();
        URL.revokeObjectURL(link.href);
        resolve();
      },
      'image/jpeg',
      quality
    );
  });
}

export async function exportImage(
  image: HTMLImageElement,
  brightness: number,
  contrast: number,
  saturation: number,
  rotation: number,
  flipH: boolean,
  flipV: boolean,
  watermarks: Watermark[],
  format: 'png' | 'jpeg',
  quality: number = 0.9,
  filename: string = 'edited-image'
): Promise<void> {
  const canvas = renderFinalCanvas(
    image,
    brightness,
    contrast,
    saturation,
    rotation,
    flipH,
    flipV,
    watermarks
  );
  
  if (format === 'png') {
    exportAsPNG(canvas, filename);
  } else {
    await exportAsJPEG(canvas, quality, filename);
  }
}
