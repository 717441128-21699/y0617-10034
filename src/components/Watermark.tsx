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
}

export const WatermarkComponent: React.FC<WatermarkProps> = ({
  watermark,
  scale,
  offsetX,
  offsetY,
  containerRef,
}) => {
  const dispatch = useEditorStore((state) => state.dispatch);
  const selectedWatermarkId = useEditorStore((state) => state.selectedWatermarkId);
  const isSelected = selectedWatermarkId === watermark.id;
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, wmX: 0, wmY: 0 });

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (!containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const mouseX = (e.clientX - rect.left - offsetX) / scale;
      const mouseY = (e.clientY - rect.top - offsetY) / scale;

      setIsDragging(true);
      dragStartRef.current = {
        x: mouseX,
        y: mouseY,
        wmX: watermark.x,
        wmY: watermark.y,
      };

      dispatch({ type: 'SELECT_WATERMARK', payload: watermark.id });
    },
    [watermark.id, watermark.x, watermark.y, scale, offsetX, offsetY, containerRef, dispatch]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging || !containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const mouseX = (e.clientX - rect.left - offsetX) / scale;
      const mouseY = (e.clientY - rect.top - offsetY) / scale;

      const dx = mouseX - dragStartRef.current.x;
      const dy = mouseY - dragStartRef.current.y;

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
    [isDragging, watermark.id, scale, offsetX, offsetY, containerRef, dispatch]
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

  const displayX = offsetX + watermark.x * scale;
  const displayY = offsetY + watermark.y * scale;

  return (
    <div
      onMouseDown={handleMouseDown}
      className={`absolute select-none cursor-move transition-all ${
        isSelected ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-transparent' : ''
      }`}
      style={{
        left: displayX,
        top: displayY,
        fontFamily: watermark.fontFamily,
        fontSize: watermark.fontSize * scale,
        color: watermark.color,
        textShadow: '1px 1px 2px rgba(0,0,0,0.8)',
        whiteSpace: 'nowrap',
      }}
    >
      {isSelected && (
        <div className="absolute -top-8 left-0 flex items-center gap-1 bg-gray-800/90 backdrop-blur px-2 py-1 rounded text-xs">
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
