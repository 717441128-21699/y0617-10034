import React, { useCallback, useRef, useState } from 'react';
import { GripVertical, Trash2 } from 'lucide-react';
import { useEditorStore } from '@/store/useEditorStore';
import type { Watermark as WatermarkType } from '@/types';

interface WatermarkProps {
  watermark: WatermarkType;
  scale: number;
  offsetX: number;
  offsetY: number;
  containerRef: React.RefObject<HTMLDivElement>;
  rotation: number;
  rotatedCanvasWidth: number;
  rotatedCanvasHeight: number;
  originalImageWidth: number;
  originalImageHeight: number;
}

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

export const WatermarkComponent: React.FC<WatermarkProps> = ({
  watermark,
  scale,
  offsetX,
  offsetY,
  containerRef,
  rotation,
  rotatedCanvasWidth,
  rotatedCanvasHeight,
  originalImageWidth,
  originalImageHeight,
}) => {
  const dispatch = useEditorStore((state) => state.dispatch);
  const selectedWatermarkId = useEditorStore((state) => state.selectedWatermarkId);
  const isSelected = selectedWatermarkId === watermark.id;
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, wmX: 0, wmY: 0 });

  const rotatedCenterX = rotatedCanvasWidth / 2;
  const rotatedCenterY = rotatedCanvasHeight / 2;
  const imgCenterX = originalImageWidth / 2;
  const imgCenterY = originalImageHeight / 2;

  const getDisplayPosition = useCallback(() => {
    if (rotation === 0) {
      return {
        x: offsetX + watermark.x * scale,
        y: offsetY + watermark.y * scale,
      };
    }

    const rotatedPoint = rotatePoint(
      watermark.x,
      watermark.y,
      imgCenterX,
      imgCenterY,
      rotation
    );

    const offsetToRotatedCenterX = rotatedPoint.x - imgCenterX;
    const offsetToRotatedCenterY = rotatedPoint.y - imgCenterY;

    const finalX = rotatedCenterX + offsetToRotatedCenterX;
    const finalY = rotatedCenterY + offsetToRotatedCenterY;

    return {
      x: offsetX + finalX * scale,
      y: offsetY + finalY * scale,
    };
  }, [
    watermark.x,
    watermark.y,
    rotation,
    scale,
    offsetX,
    offsetY,
    rotatedCenterX,
    rotatedCenterY,
    imgCenterX,
    imgCenterY,
  ]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (!containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const canvasMouseX = (e.clientX - rect.left - offsetX) / scale;
      const canvasMouseY = (e.clientY - rect.top - offsetY) / scale;

      let imageX: number, imageY: number;

      if (rotation === 0) {
        imageX = canvasMouseX;
        imageY = canvasMouseY;
      } else {
        const offsetFromRotatedCenterX = canvasMouseX - rotatedCenterX;
        const offsetFromRotatedCenterY = canvasMouseY - rotatedCenterY;

        const unrotated = inverseRotatePoint(
          imgCenterX + offsetFromRotatedCenterX,
          imgCenterY + offsetFromRotatedCenterY,
          imgCenterX,
          imgCenterY,
          rotation
        );
        imageX = unrotated.x;
        imageY = unrotated.y;
      }

      setIsDragging(true);
      dragStartRef.current = {
        x: imageX,
        y: imageY,
        wmX: watermark.x,
        wmY: watermark.y,
      };

      dispatch({ type: 'SELECT_WATERMARK', payload: watermark.id });
    },
    [
      watermark.id,
      watermark.x,
      watermark.y,
      scale,
      offsetX,
      offsetY,
      rotation,
      rotatedCenterX,
      rotatedCenterY,
      imgCenterX,
      imgCenterY,
      containerRef,
      dispatch,
    ]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging || !containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const canvasMouseX = (e.clientX - rect.left - offsetX) / scale;
      const canvasMouseY = (e.clientY - rect.top - offsetY) / scale;

      let imageX: number, imageY: number;

      if (rotation === 0) {
        imageX = canvasMouseX;
        imageY = canvasMouseY;
      } else {
        const offsetFromRotatedCenterX = canvasMouseX - rotatedCenterX;
        const offsetFromRotatedCenterY = canvasMouseY - rotatedCenterY;

        const unrotated = inverseRotatePoint(
          imgCenterX + offsetFromRotatedCenterX,
          imgCenterY + offsetFromRotatedCenterY,
          imgCenterX,
          imgCenterY,
          rotation
        );
        imageX = unrotated.x;
        imageY = unrotated.y;
      }

      const dx = imageX - dragStartRef.current.x;
      const dy = imageY - dragStartRef.current.y;

      dispatch({
        type: 'UPDATE_WATERMARK',
        payload: {
          id: watermark.id,
          updates: {
            x: dragStartRef.current.wmX + dx,
            y: dragStartRef.current.wmY + dy,
          },
        },
      });
    },
    [
      isDragging,
      watermark.id,
      scale,
      offsetX,
      offsetY,
      rotation,
      rotatedCenterX,
      rotatedCenterY,
      imgCenterX,
      imgCenterY,
      containerRef,
      dispatch,
    ]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  React.useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  const handleDelete = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      dispatch({ type: 'DELETE_WATERMARK', payload: watermark.id });
    },
    [watermark.id, dispatch]
  );

  const displayPos = getDisplayPosition();

  return (
    <div
      onMouseDown={handleMouseDown}
      className={`absolute select-none cursor-move transition-all ${
        isSelected ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-transparent' : ''
      }`}
      style={{
        left: displayPos.x,
        top: displayPos.y,
        fontFamily: watermark.fontFamily,
        fontSize: watermark.fontSize * scale,
        color: watermark.color,
        textShadow: '1px 1px 2px rgba(0,0,0,0.8)',
        whiteSpace: 'nowrap',
        transform: `rotate(${rotation}deg)`,
        transformOrigin: 'top left',
      }}
    >
      {isSelected && (
        <div
          className="absolute -top-8 left-0 flex items-center gap-1 bg-gray-800/90 backdrop-blur px-2 py-1 rounded text-xs"
          style={{ transform: `rotate(${-rotation}deg)`, transformOrigin: 'bottom left' }}
        >
          <GripVertical className="w-3 h-3 text-gray-400" />
          <span className="text-gray-300">拖动移动</span>
          <button
            onClick={handleDelete}
            className="ml-2 p-0.5 hover:bg-red-500/30 rounded transition-colors"
          >
            <Trash2 className="w-3 h-3 text-red-400" />
          </button>
        </div>
      )}
      {watermark.text}
    </div>
  );
};
