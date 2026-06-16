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
}

type HandleType = 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w';

export const CropOverlay: React.FC<CropOverlayProps> = ({
  containerWidth,
  containerHeight,
  imageWidth,
  imageHeight,
  scale,
  offsetX,
  offsetY,
}) => {
  const { crop, dispatch, image } = useEditorStore();
  const [isDragging, setIsDragging] = useState(false);
  const [dragType, setDragType] = useState<HandleType>('move');
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [startRect, setStartRect] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const aspectRatios: Record<string, number | null> = {
    free: null,
    '16:9': 16 / 9,
    '4:3': 4 / 3,
    '1:1': 1,
  };

  const imageDisplayWidth = imageWidth * scale;
  const imageDisplayHeight = imageHeight * scale;

  const toImageCoords = useCallback(
    (clientX: number, clientY: number) => {
      if (!containerRef.current) return { x: 0, y: 0 };
      const rect = containerRef.current.getBoundingClientRect();
      const x = (clientX - rect.left - offsetX) / scale;
      const y = (clientY - rect.top - offsetY) / scale;
      return { x, y };
    },
    [offsetX, offsetY, scale]
  );

  const constrainToImage = useCallback(
    (x: number, y: number, width: number, height: number) => {
      const imgW = image.width;
      const imgH = image.height;

      x = Math.max(0, Math.min(x, imgW - width));
      y = Math.max(0, Math.min(y, imgH - height));
      width = Math.min(width, imgW - x);
      height = Math.min(height, imgH - y);

      return { x, y, width, height };
    },
    [image.width, image.height]
  );

  const applyAspectRatio = useCallback(
    (x: number, y: number, width: number, height: number, type: HandleType) => {
      const ratio = aspectRatios[crop.aspectRatio];
      if (!ratio) return { x, y, width, height };

      let newWidth = width;
      let newHeight = height;

      if (type.includes('e') || type.includes('w')) {
        newHeight = width / ratio;
      } else if (type.includes('n') || type.includes('s')) {
        newWidth = height * ratio;
      } else {
        if (width / height > ratio) {
          newHeight = width / ratio;
        } else {
          newWidth = height * ratio;
        }
      }

      if (type === 'nw') {
        x = crop.x + crop.width - newWidth;
        y = crop.y + crop.height - newHeight;
      } else if (type === 'ne') {
        y = crop.y + crop.height - newHeight;
      } else if (type === 'sw') {
        x = crop.x + crop.width - newWidth;
      }

      return { x, y, width: newWidth, height: newHeight };
    },
    [crop.aspectRatio, crop.x, crop.y, crop.width, crop.height]
  );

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
          newWidth = startRect.width + dx;
          newHeight = startRect.height + dy;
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
        case 'e':
          newWidth = startRect.width + dx;
          break;
      }

      if (newWidth < 10) newWidth = 10;
      if (newHeight < 10) newHeight = 10;

      const ratioApplied = applyAspectRatio(newX, newY, newWidth, newHeight, dragType);
      const constrained = constrainToImage(
        ratioApplied.x,
        ratioApplied.y,
        ratioApplied.width,
        ratioApplied.height
      );

      dispatch({
        type: 'SET_CROP_RECT',
        payload: constrained,
      });
    },
    [isDragging, dragType, startPos, startRect, toImageCoords, applyAspectRatio, constrainToImage, dispatch]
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

  useEffect(() => {
    if (crop.active && crop.width === 0 && crop.height === 0 && image.width > 0) {
      dispatch({
        type: 'SET_CROP_RECT',
        payload: {
          x: image.width * 0.1,
          y: image.height * 0.1,
          width: image.width * 0.8,
          height: image.height * 0.8,
        },
      });
    }
  }, [crop.active, crop.width, crop.height, image.width, image.height, dispatch]);

  if (!crop.active) return null;

  const cropDisplayX = offsetX + crop.x * scale;
  const cropDisplayY = offsetY + crop.y * scale;
  const cropDisplayWidth = crop.width * scale;
  const cropDisplayHeight = crop.height * scale;

  const renderHandle = (type: HandleType, className: string) => (
    <div
      onMouseDown={(e) => handleMouseDown(e, type)}
      className={`absolute w-4 h-4 bg-white border-2 border-cyan-400 rounded-full cursor-pointer hover:scale-125 transition-transform ${className}`}
    />
  );

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 pointer-events-auto"
      style={{ width: containerWidth, height: containerHeight }}
    >
      <div
        className="absolute bg-black/60 pointer-events-none"
        style={{
          left: offsetX,
          top: offsetY,
          width: imageDisplayWidth,
          height: cropDisplayY - offsetY,
        }}
      />
      <div
        className="absolute bg-black/60 pointer-events-none"
        style={{
          left: offsetX,
          top: cropDisplayY + cropDisplayHeight,
          width: imageDisplayWidth,
          height: offsetY + imageDisplayHeight - (cropDisplayY + cropDisplayHeight),
        }}
      />
      <div
        className="absolute bg-black/60 pointer-events-none"
        style={{
          left: offsetX,
          top: cropDisplayY,
          width: cropDisplayX - offsetX,
          height: cropDisplayHeight,
        }}
      />
      <div
        className="absolute bg-black/60 pointer-events-none"
        style={{
          left: cropDisplayX + cropDisplayWidth,
          top: cropDisplayY,
          width: offsetX + imageDisplayWidth - (cropDisplayX + cropDisplayWidth),
          height: cropDisplayHeight,
        }}
      />

      <div
        onMouseDown={(e) => handleMouseDown(e, 'move')}
        className="absolute border-2 border-cyan-400 cursor-move"
        style={{
          left: cropDisplayX,
          top: cropDisplayY,
          width: cropDisplayWidth,
          height: cropDisplayHeight,
        }}
      >
        <div
          className="absolute inset-0 border border-white/30"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
            backgroundSize: `${cropDisplayWidth / 3}px ${cropDisplayHeight / 3}px`,
          }}
        />

        {renderHandle('nw', '-top-2 -left-2 cursor-nw-resize')}
        {renderHandle('ne', '-top-2 -right-2 cursor-ne-resize')}
        {renderHandle('sw', '-bottom-2 -left-2 cursor-sw-resize')}
        {renderHandle('se', '-bottom-2 -right-2 cursor-se-resize')}
        {renderHandle('n', '-top-2 left-1/2 -translate-x-1/2 cursor-n-resize')}
        {renderHandle('s', '-bottom-2 left-1/2 -translate-x-1/2 cursor-s-resize')}
        {renderHandle('w', 'top-1/2 -left-2 -translate-y-1/2 cursor-w-resize')}
        {renderHandle('e', 'top-1/2 -right-2 -translate-y-1/2 cursor-e-resize')}
      </div>

      <div
        className="absolute px-2 py-1 bg-cyan-500 text-white text-xs font-mono rounded pointer-events-none"
        style={{
          left: cropDisplayX,
          top: cropDisplayY - 28,
        }}
      >
        {Math.round(crop.width)} × {Math.round(crop.height)}
      </div>
    </div>
  );
};
