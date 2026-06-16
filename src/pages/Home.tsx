import { useEditorStore } from '@/store/useEditorStore';
import { Toolbar } from '@/components/Toolbar';
import { Canvas } from '@/components/Canvas';
import { ControlPanel } from '@/components/ControlPanel';
import { Image } from 'lucide-react';

export default function Home() {
  const { image } = useEditorStore();

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-[#0f0f1a] via-[#1a1a2e] to-[#16213e] overflow-hidden">
      <header className="h-14 flex items-center px-4 bg-gray-900/80 backdrop-blur border-b border-gray-800 animate-fade-in">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <Image className="w-4 h-4 text-white" />
          </div>
          <h1 className="text-lg font-bold bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
            图片编辑器
          </h1>
        </div>

        {image.originalImage && (
          <div className="ml-auto flex items-center gap-4 text-sm">
            <div className="text-gray-400">
              尺寸: <span className="text-cyan-400 font-mono">{image.width} × {image.height} px</span>
            </div>
          </div>
        )}
      </header>

      <div className="flex-1 flex overflow-hidden">
        <div className="animate-slide-in-left" style={{ animationDelay: '0.1s' }}>
          <Toolbar />
        </div>

        <main className="flex-1 p-4 animate-fade-in" style={{ animationDelay: '0.2s' }}>
          <div className="h-full rounded-xl overflow-hidden border border-gray-700/50 shadow-2xl">
            <Canvas />
          </div>
        </main>

        <div className="animate-slide-in-right" style={{ animationDelay: '0.3s' }}>
          <ControlPanel />
        </div>
      </div>

      <footer className="h-8 flex items-center px-4 bg-gray-900/60 backdrop-blur border-t border-gray-800">
        <div className="text-xs text-gray-500 flex items-center gap-4">
          <span>💡 所有处理均在本地完成，不会上传您的图片</span>
          <span className="text-gray-700">|</span>
          <span>支持 JPG / PNG / GIF / WebP 格式</span>
        </div>
      </footer>
    </div>
  );
}