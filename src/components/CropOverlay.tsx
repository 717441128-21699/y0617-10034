import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useEditorStore } from '@/store/useEditorStore';

interface CropOverlayProps {
  containerWidth: number;
  containerHeight: number;
  imageWidth: number;
  imageHeight: number;
  scale: number;
  offsetX: number;
  offsetY: number;
  rotation: number;
  rotatedCanvasWidth: number;
  rotatedCanvasHeight: number;
}

type HandleType = 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w';

const ASPECT_RATIOS: Record<string, number | null> = {
  free: null,
  '16:9': 16 / 9,
  '4:3': 4 / 3,
  '1:1': 1,
};

function rotatePoint(
  x: number,
  y: number,
  cx: number,
  cy: number,
  angleDeg: number
): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const nx = cos * (x - cx) - sin * (y - cy) + cx;
  const ny = sin * (x - cx) + cos * (y - cy) + cy;
  return { x: nx, y: ny };
}

function inverseRotatePoint(
  x: number,
  y: number,
  cx: number,
  cy: number,
  angleDeg: number
): { x: number; y: number } {
  return rotatePoint(x, y, cx, cy, -angleDeg);
}

function isPointInRotatedRect(
  px: number,
  py: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  angleDeg: number
): boolean {
  const cx = rx + rw / 2;
  const cy = ry + rh / 2;
  const inv = inverseRotatePoint(px, py, cx, cy, angleDeg);
  return inv.x >= rx && inv.x <= rx + rw && inv.y >= ry && inv.y <= ry + rh;
}

function getRotatedRectCorners(
  x: number,
  y: number,
  w: number,
  h: number,
  angleDeg: number
): Array<{ x: number; y: number }> {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const corners = [
    { x: x, y: y },
    { x: x + w, y: y },
    { x: x + w, y: y + h },
    { x: x, y: y + h },
  ];
  return corners.map((c) => rotatePoint(c.x, c.y, cx, cy, angleDeg));
}

function getBoundingBoxOfRotatedRect(
  x: number,
  y: number,
  w: number,
  h: number,
  angleDeg: number
): { x: number; y: number; width: number; height: number } {
  const corners = getRotatedRectCorners(x, y, w, h, angleDeg);
  const xs = corners.map((c) => c.x);
  const ys = corners.map((c) => c.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

export const CropOverlay: React.FC<CropOverlayProps> = ({
  containerWidth,
  containerHeight,
  imageWidth,
  imageHeight,
  scale,
  offsetX,
  offsetY,
  rotation,
  rotatedCanvasWidth,
  rotatedCanvasHeight,
}) => {
  const { crop, dispatch, image } = useEditorStore();
  const [isDragging, setIsDragging] = useState(false);
  const [dragType, setDragType] = useState<HandleType>('move');
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [startRect, setStartRect] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const rotatedCenterX = rotatedCanvasWidth / 2;
  const rotatedCenterY = rotatedCanvasHeight / 2;
  const imgCenterX = imageWidth / 2;
  const imgCenterY = imageHeight / 2;

  const toImageCoords = useCallback(
    (clientX: number, clientY: number) => {
      if (!containerRef.current) return { x: 0, y: 0 };
      const rect = containerRef.current.getBoundingClientRect();
      const canvasX = (clientX - rect.left - offsetX) / scale;
      const canvasY = (clientY - rect.top - offsetY) / scale;

      if (rotation === 0) {
        return { x: canvasX, y: canvasY };
      }

      const offsetFromRotatedCenterX = canvasX - rotatedCenterX;
      const offsetFromRotatedCenterY = canvasY - rotatedCenterY;

      const unrotated = inverseRotatePoint(
        imgCenterX + offsetFromRotatedCenterX,
        imgCenterY + offsetFromRotatedCenterY,
        imgCenterX,
        imgCenterY,
        rotation
      );

      return unrotated;
    },
    [offsetX, offsetY, scale, rotation, rotatedCenterX, rotatedCenterY, imgCenterX, imgCenterY]
  );

  const getDisplayRect = useCallback(() => {
    if (rotation === 0) {
      return {
        x: offsetX + crop.x * scale,
        y: offsetY + crop.y * scale,
        width: crop.width * scale,
        height: crop.height * scale,
      };
    }

    const rotatedPoint = rotatePoint(crop.x, crop.y, imgCenterX, imgCenterY, rotation);
    const offsetFromImgCenterX = rotatedPoint.x - imgCenterX;
    const offsetFromImgCenterY = rotatedPoint.y - imgCenterY;
    const canvasX = rotatedCenterX + offsetFromImgCenterX;
    const canvasY = rotatedCenterY + offsetFromImgCenterY;

    return {
      x: offsetX + canvasX * scale,
      y: offsetY + canvasY * scale,
      width: crop.width * scale,
      height: crop.height * scale,
    };
  }, [crop.x, crop.y, crop.width, crop.height, rotation, scale, offsetX, offsetY, rotatedCenterX, rotatedCenterY, imgCenterX, imgCenterY]);

  const getImageDisplayBounds = useCallback(() => {
    return {
      left: offsetX,
      top: offsetY,
      width: rotatedCanvasWidth * scale,
      height: rotatedCanvasHeight * scale,
    };
  }, [offsetX, offsetY, rotatedCanvasWidth, rotatedCanvasHeight, scale]);

  const applyAspectRatioWithBounds = useCallback(
    (
      x: number,
      y: number,
      width: number,
      height: number,
      type: HandleType,
      ratio: number | null
    ) => {
      if (!ratio) return { x, y, width, height };

      let newX = x;
      let newY = y;
      let newWidth = width;
      let newHeight = height;

      switch (type) {
        case 'se':
        case 'e':
          newHeight = newWidth / ratio;
          break;
        case 'sw':
          newHeight = newWidth / ratio;
          newX = x + width - newWidth;
          break;
        case 'ne':
          newHeight = newWidth / ratio;
          newY = y + height - newHeight;
          break;
        case 'nw':
        case 'n':
        case 'w':
          newHeight = newWidth / ratio;
          newX = x + width - newWidth;
          newY = y + height - newHeight;
          break;
        case 's':
          newWidth = newHeight * ratio;
          break;
        case 'move': {
          if (width / height > ratio) {
            newWidth = height * ratio;
            newX = x + (width - newWidth) / 2;
          } else {
            newHeight = width / ratio;
            newY = y + (height - newHeight) / 2;
          }
          break;
        }
      }

      newX = Math.max(0, Math.min(newX, image.width - newWidth));
      newY = Math.max(0, Math.min(newY, image.height - newHeight));
      newWidth = Math.min(newWidth, image.width - newX);
      newHeight = Math.min(newHeight, image.height - newY);

      if (newWidth < 10) {
        newWidth = 10;
        newHeight = newWidth / ratio;
      }
      if (newHeight < 10) {
        newHeight = 10;
        newWidth = newHeight * ratio;
      }

      return { x: newX, y: newY, width: newWidth, height: newHeight };
    },
    [image.width, image.height]
  );

  useEffect(() => {
    if (crop.active && (crop.width === 0 || crop.height === 0) && image.width > 0) {
      const ratio = ASPECT_RATIOS[crop.aspectRatio];
      let w = image.width * 0.8;
      let h = image.height * 0.8;

      if (ratio) {
        if (w / h > ratio) {
          w = h * ratio;
        } else {
          h = w / ratio;
        }
      }

      dispatch({
        type: 'SET_CROP_RECT',
        payload: {
          x: (image.width - w) / 2,
          y: (image.height - h) / 2,
          width: w,
          height: h,
        },
      });
    }
  }, [crop.active, crop.width, crop.height, crop.aspectRatio, image.width, image.height, dispatch]);

  useEffect(() => {
    if (!crop.active || crop.width === 0 || crop.height === 0) return;

    const ratio = ASPECT_RATIOS[crop.aspectRatio];
    if (!ratio) return;

    const currentRatio = crop.width / crop.height;
    if (Math.abs(currentRatio - ratio) > 0.01) {
      let w = crop.width;
      let h = crop.height;
      let x = crop.x;
      let y = crop.y;

      if (currentRatio > ratio) {
        w = h * ratio;
        x = crop.x + (crop.width - w) / 2;
      } else {
        h = w / ratio;
        y = crop.y + (crop.height - h) / 2;
      }

      x = Math.max(0, Math.min(x, image.width - w));
      y = Math.max(0, Math.min(y, image.height - h));
      w = Math.min(w, image.width - x);
      h = Math.min(h, image.height - y);

      dispatch({
        type: 'SET_CROP_RECT',
        payload: { x, y, width: w, height: h },
      });
    }
  }, [crop.aspectRatio]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent, type: HandleType) => {
      e.preventDefault();
      e.stopPropagation();
      const { x, y } = toImageCoords(e.clientX, e.clientY);
      setIsDragging(true);
      setDragType(type);
      setStartPos({ x, y });
      setStartRect({ x: crop.x, y: crop.y, width: crop.width, height: crop.height });
    },
    [crop.x, crop.y, crop.width, crop.height, toImageCoords]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging) return;

      const { x, y } = toImageCoords(e.clientX, e.clientY);
      const dx = x - startPos.x;
      const dy = y - startPos.y;

      let newX = startRect.x;
      let newY = startRect.y;
      let newWidth = startRect.width;
      let newHeight = startRect.height;

      switch (dragType) {
        case 'move':
          newX = startRect.x + dx;
          newY = startRect.y + dy;
          break;
        case 'nw':
          newX = startRect.x + dx;
          newY = startRect.y + dy;
          newWidth = startRect.width - dx;
          newHeight = startRect.height - dy;
          break;
        case 'ne':
          newY = startRect.y + dy;
          newWidth = startRect.width + dx;
          newHeight = startRect.height - dy;
          break;
        case 'sw':
          newX = startRect.x + dx;
          newWidth = startRect.width - dx;
          newHeight = startRect.height + dy;
          break;
        case 'se':
        case 'e':
          newWidth = startRect.width + dx;
          if (dragType === 'se') {
            newHeight = startRect.height + dy;
          }
          break;
        case 'n':
          newY = startRect.y + dy;
          newHeight = startRect.height - dy;
          break;
        case 's':
          newHeight = startRect.height + dy;
          break;
        case 'w':
          newX = startRect.x + dx;
          newWidth = startRect.width - dx;
          break;
      }

      if (newWidth < 10) {
        if (dragType.includes('w')) {
          newX = startRect.x + startRect.width - 10;
        }
        newWidth = 10;
      }
      if (newHeight < 10) {
        if (dragType.includes('n')) {
          newY = startRect.y + startRect.height - 10;
        }
        newHeight = 10;
      }

      newX = Math.max(0, Math.min(newX, image.width - newWidth));
      newY = Math.max(0, Math.min(newY, image.height - newHeight));
      newWidth = Math.min(newWidth, image.width - newX);
      newHeight = Math.min(newHeight, image.height - newY);

      const ratioApplied = applyAspectRatioWithBounds(
        newX,
        newY,
        newWidth,
        newHeight,
        dragType,
        ASPECT_RATIOS[crop.aspectRatio]
      );

      dispatch({
        type: 'SET_CROP_RECT',
        payload: {
          x: ratioApplied.x,
          y: ratioApplied.y,
          width: ratioApplied.width,
          height: ratioApplied.height,
        },
      });
    },
    [isDragging, dragType, startPos, startRect, toImageCoords, crop.aspectRatio, applyAspectRatioWithBounds, image.width, image.height, dispatch]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  if (!crop.active) return null;

  const displayRect = getDisplayRect();
  const imageBounds = getImageDisplayBounds();

  const renderHandle = (type: HandleType, className: string) => (
    <div
      onMouseDown={(e) => handleMouseDown(e, type)}
      className={`absolute w-4 h-4 bg-white border-2 border-cyan-400 rounded-full cursor-pointer hover:scale-125 transition-transform ${className}`}
    />
  );

  const displayCorners = getRotatedRectCorners(
    displayRect.x,
    displayRect.y,
    displayRect.width,
    displayRect.height,
    rotation
  );

  const minDisplayX = Math.min(...displayCorners.map((c) => c.x));
  const maxDisplayX = Math.max(...displayCorners.map((c) => c.x));
  const minDisplayY = Math.min(...displayCorners.map((c) => c.y));
  const maxDisplayY = Math.max(...displayCorners.map((c) => c.y));

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 pointer-events-auto"
      style={{ width: containerWidth, height: containerHeight }}
    >
      <div
        className="absolute bg-black/60 pointer-events-none"
        style={{
          left: imageBounds.left,
          top: imageBounds.top,
          width: imageBounds.width,
          height: Math.max(0, minDisplayY - imageBounds.top),
        }}
      />
      <div
        className="absolute bg-black/60 pointer-events-none"
        style={{
          left: imageBounds.left,
          top: maxDisplayY,
          width: imageBounds.width,
          height: Math.max(0, imageBounds.top + imageBounds.height - maxDisplayY),
        }}
      />
      <div
        className="absolute bg-black/60 pointer-events-none"
        style={{
          left: imageBounds.left,
          top: minDisplayY,
          width: Math.max(0, minDisplayX - imageBounds.left),
          height: maxDisplayY - minDisplayY,
        }}
      />
      <div
        className="absolute bg-black/60 pointer-events-none"
        style={{
          left: maxDisplayX,
          top: minDisplayY,
          width: Math.max(0, imageBounds.left + imageBounds.width - maxDisplayX),
          height: maxDisplayY - minDisplayY,
        }}
      />

      <div
        onMouseDown={(e) => handleMouseDown(e, 'move')}
        className="absolute cursor-move"
        style={{
          left: displayRect.x,
          top: displayRect.y,
          width: displayRect.width,
          height: displayRect.height,
          transform: `rotate(${rotation}deg)`,
          transformOrigin: 'top left',
        }}
      >
        <div className="absolute inset-0 border-2 border-cyan-400">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
              backgroundSize: `33.33% 33.33%`,
            }}
          />
        </div>

        <div
          className="absolute inset-0"
          style={{
            transform: `rotate(${-rotation}deg)`,
            transformOrigin: 'top left',
          }}
        >
          {renderHandle('nw', '-top-2 -left-2 cursor-nw-resize')}
          {renderHandle('ne', '-top-2 -right-2 cursor-ne-resize')}
          {renderHandle('sw', '-bottom-2 -left-2 cursor-sw-resize')}
          {renderHandle('se', '-bottom-2 -right-2 cursor-se-resize')}
          {renderHandle('n', '-top-2 left-1/2 -translate-x-1/2 cursor-n-resize')}
          {renderHandle('s', '-bottom-2 left-1/2 -translate-x-1/2 cursor-s-resize')}
          {renderHandle('w', 'top-1/2 -left-2 -translate-y-1/2 cursor-w-resize')}
          {renderHandle('e', 'top-1/2 -right-2 -translate-y-1/2 cursor-e-resize')}
        </div>
      </div>

      <div
        className="absolute px-2 py-1 bg-cyan-500 text-white text-xs font-mono rounded pointer-events-none"
        style={{
          left: minDisplayX,
          top: Math.max(0, minDisplayY - 28),
        }}
      >
        {Math.round(crop.width)} × {Math.round(crop.height)} px
        {crop.aspectRatio !== 'free' && ` (${crop.aspectRatio})`}
      </div>
    </div>
  );
};
