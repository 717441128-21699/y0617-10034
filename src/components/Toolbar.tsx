import React from 'react';
import {
  Upload,
  Crop,
  RotateCcw,
  Palette,
  Type,
  Download,
} from 'lucide-react';
import { useEditorStore } from '@/store/useEditorStore';
import type { ToolType } from '@/types';

export const Toolbar: React.FC = () => {
  const { activeTool, dispatch, image } = useEditorStore();

  const tools: { type: ToolType; icon: React.ReactNode; label: string }[] = [
    { type: 'upload', icon: <Upload className="w-5 h-5" />, label: '上传' },
    { type: 'crop', icon: <Crop className="w-5 h-5" />, label: '裁剪' },
    { type: 'transform', icon: <RotateCcw className="w-5 h-5" />, label: '变换' },
    { type: 'color', icon: <Palette className="w-5 h-5" />, label: '色彩' },
    { type: 'watermark', icon: <Type className="w-5 h-5" />, label: '水印' },
    { type: 'export', icon: <Download className="w-5 h-5" />, label: '导出' },
  ];

  const handleToolClick = (type: ToolType) => {
    if (type === 'upload') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
              dispatch({ type: 'SET_IMAGE', payload: img });
            };
            img.src = ev.target?.result as string;
          };
          reader.readAsDataURL(file);
        }
      };
      input.click();
      return;
    }

    if (type === 'crop' && image.originalImage) {
      dispatch({ type: 'SET_CROP_ACTIVE', payload: !useEditorStore.getState().crop.active });
    }

    dispatch({ type: 'SET_ACTIVE_TOOL', payload: type });
  };

  return (
    <div className="w-20 bg-gray-800/80 backdrop-blur border-r border-gray-700 flex flex-col items-center py-4 gap-2">
      <div className="mb-4">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg">
          <Palette className="w-6 h-6 text-white" />
        </div>
      </div>

      {tools.map((tool) => (
        <button
          key={tool.type}
          onClick={() => handleToolClick(tool.type)}
          className={`group relative flex flex-col items-center justify-center w-14 h-14 rounded-xl transition-all duration-200 ${
            activeTool === tool.type
              ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30 scale-105'
              : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
          }`}
        >
          {tool.icon}
          <span className="text-[10px] mt-1 font-medium">{tool.label}</span>

          <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
            {tool.label}
          </div>
        </button>
      ))}
    </div>
  );
};
