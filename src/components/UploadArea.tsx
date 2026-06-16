import React, { useCallback, useState } from 'react';
import { Upload, Image as ImageIcon } from 'lucide-react';
import { useEditorStore } from '@/store/useEditorStore';

export const UploadArea: React.FC = () => {
  const dispatch = useEditorStore((state) => state.dispatch);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        alert('请上传图片文件');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          dispatch({ type: 'SET_IMAGE', payload: img });
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    },
    [dispatch]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const file = e.dataTransfer.files[0];
      if (file) {
        handleFile(file);
      }
    },
    [handleFile]
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        handleFile(file);
      }
    },
    [handleFile]
  );

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative flex flex-col items-center justify-center w-full h-full min-h-[400px] border-2 border-dashed rounded-xl transition-all duration-300 cursor-pointer ${
        isDragging
          ? 'border-cyan-400 bg-cyan-500/10'
          : 'border-gray-600 hover:border-indigo-500 bg-gray-800/50 hover:bg-gray-800'
      }`}
    >
      <input
        type="file"
        accept="image/*"
        onChange={handleInputChange}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
      <div className="flex flex-col items-center text-center p-8">
        <div
          className={`w-20 h-20 rounded-full flex items-center justify-center mb-6 transition-all duration-300 ${
            isDragging
              ? 'bg-cyan-500/20 scale-110'
              : 'bg-indigo-500/20 hover:bg-indigo-500/30'
          }`}
        >
          {isDragging ? (
            <ImageIcon className="w-10 h-10 text-cyan-400" />
          ) : (
            <Upload className="w-10 h-10 text-indigo-400" />
          )}
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">
          {isDragging ? '释放以上传图片' : '上传图片开始编辑'}
        </h3>
        <p className="text-gray-400 text-sm">
          拖拽图片到此处，或点击选择文件
        </p>
        <p className="text-gray-500 text-xs mt-2">
          支持 JPG、PNG、GIF、WebP 等常见格式
        </p>
      </div>
    </div>
  );
};
