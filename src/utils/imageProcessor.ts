export function adjustBrightness(imageData: ImageData, brightness: number): ImageData {
  const data = imageData.data;
  const factor = (brightness + 100) / 100;
  
  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.min(255, Math.max(0, data[i] * factor));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] * factor));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] * factor));
  }
  
  return imageData;
}

export function adjustContrast(imageData: ImageData, contrast: number): ImageData {
  const data = imageData.data;
  const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));
  
  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.min(255, Math.max(0, factor * (data[i] - 128) + 128));
    data[i + 1] = Math.min(255, Math.max(0, factor * (data[i + 1] - 128) + 128));
    data[i + 2] = Math.min(255, Math.max(0, factor * (data[i + 2] - 128) + 128));
  }
  
  return imageData;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }
  
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  let r, g, b;
  
  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }
  
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

export function adjustSaturation(imageData: ImageData, saturation: number): ImageData {
  const data = imageData.data;
  const saturationFactor = (saturation + 100) / 100;
  
  for (let i = 0; i < data.length; i += 4) {
    const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
    const newS = Math.min(1, Math.max(0, s * saturationFactor));
    const [r, g, b] = hslToRgb(h, newS, l);
    
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }
  
  return imageData;
}

export interface RotatedDimensions {
  width: number;
  height: number;
}

export function getRotatedDimensions(
  originalWidth: number,
  originalHeight: number,
  rotationDeg: number
): RotatedDimensions {
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  
  const newWidth = originalWidth * cos + originalHeight * sin;
  const newHeight = originalWidth * sin + originalHeight * cos;
  
  return {
    width: Math.ceil(newWidth),
    height: Math.ceil(newHeight),
  };
}

export function applyColorFilters(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  brightness: number,
  contrast: number,
  saturation: number,
  rotation: number,
  flipH: boolean,
  flipV: boolean
): void {
  const { width, height } = image;
  
  ctx.save();
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  
  ctx.translate(ctx.canvas.width / 2, ctx.canvas.height / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
  
  ctx.drawImage(image, -width / 2, -height / 2, width, height);
  ctx.restore();
  
  if (brightness !== 0 || contrast !== 0 || saturation !== 0) {
    const imageData = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
    
    if (brightness !== 0) {
      adjustBrightness(imageData, brightness);
    }
    if (contrast !== 0) {
      adjustContrast(imageData, contrast);
    }
    if (saturation !== 0) {
      adjustSaturation(imageData, saturation);
    }
    
    ctx.putImageData(imageData, 0, 0);
  }
}

export function cropImage(
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number
): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      reject(new Error('无法创建Canvas上下文'));
      return;
    }
    
    ctx.drawImage(image, x, y, width, height, 0, 0, width, height);
    
    const newImage = new Image();
    newImage.onload = () => resolve(newImage);
    newImage.onerror = reject;
    newImage.src = canvas.toDataURL();
  });
}
