import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useEditorStore } from '@/store/useEditorStore';
import { applyColorFilters, getRotatedDimensions } from '@/utils/imageProcessor';
import { CropOverlay } from './CropOverlay';
import { WatermarkComponent } from './Watermark';
import { UploadArea } from './UploadArea';

export const Canvas: React.FC = () => {
  const { image, transform, color, watermarks, crop } = useEditorStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [scale, setScale] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [canvasDimensions, setCanvasDimensions] = useState({ width: 0, height: 0 });
  const animationRef = useRef<number>();

  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setContainerSize({ width: rect.width, height: rect.height });
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useEffect(() => {
    if (!image.originalImage || containerSize.width === 0 || containerSize.height === 0) return;

    const rotated = getRotatedDimensions(image.width, image.height, transform.rotation);
    
    const padding = 40;
    const availableWidth = containerSize.width - padding;
    const availableHeight = containerSize.height - padding;
    
    const scaleX = availableWidth / rotated.width;
    const scaleY = availableHeight / rotated.height;
    const newScale = Math.min(scaleX, scaleY, 1);

    setScale(newScale);

    const canvasWidth = Math.round(rotated.width * newScale);
    const canvasHeight = Math.round(rotated.height * newScale);
    setCanvasDimensions({ width: rotated.width, height: rotated.height });
    setOffsetX((containerSize.width - canvasWidth) / 2);
    setOffsetY((containerSize.height - canvasHeight) / 2);

    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = canvasWidth;
      canvas.height = canvasHeight;
    }
  }, [image, transform.rotation, containerSize]);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');

    if (!canvas || !ctx || !image.originalImage) return;

    applyColorFilters(
      ctx,
      image.originalImage,
      color.brightness,
      color.contrast,
      color.saturation,
      transform.rotation,
      transform.flipH,
      transform.flipV
    );

    animationRef.current = requestAnimationFrame(render);
  }, [image, color, transform]);

  useEffect(() => {
    render();
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [render]);

  if (!image.originalImage) {
    return (
      <div ref={containerRef} className="relative w-full h-full">
        <UploadArea />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-gray-900"
      style={{
        backgroundImage:
          'linear-gradient(45deg, #1f2937 25%, transparent 25%), linear-gradient(-45deg, #1f2937 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1f2937 75%), linear-gradient(-45deg, transparent 75%, #1f2937 75%)',
        backgroundSize: '20px 20px',
        backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
      }}
      onClick={() => {
        if (useEditorStore.getState().selectedWatermarkId) {
          useEditorStore.getState().dispatch({ type: 'SELECT_WATERMARK', payload: null });
        }
      }}
    >
      <canvas
        ref={canvasRef}
        className="absolute shadow-2xl rounded-lg"
        style={{
          left: offsetX,
          top: offsetY,
        }}
      />

      {watermarks.map((wm) => (
        <WatermarkComponent
          key={wm.id}
          watermark={wm}
          scale={scale}
          offsetX={offsetX}
          offsetY={offsetY}
          containerRef={containerRef}
          rotation={transform.rotation}
          rotatedCanvasWidth={canvasDimensions.width}
          rotatedCanvasHeight={canvasDimensions.height}
          originalImageWidth={image.width}
          originalImageHeight={image.height}
        />
      ))}

      {crop.active && (
        <CropOverlay
          containerWidth={containerSize.width}
          containerHeight={containerSize.height}
          imageWidth={image.width}
          imageHeight={image.height}
          scale={scale}
          offsetX={offsetX}
          offsetY={offsetY}
          rotation={transform.rotation}
          rotatedCanvasWidth={canvasDimensions.width}
          rotatedCanvasHeight={canvasDimensions.height}
        />
      )}
    </div>
  );
};
