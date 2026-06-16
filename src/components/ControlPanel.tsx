import React, { useState } from 'react';
import {
  RotateCcw,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Check,
  X,
  RotateCw as RotateIcon,
  Plus,
  Trash2,
  Download,
  Image as ImageIcon,
} from 'lucide-react';
import { useEditorStore } from '@/store/useEditorStore';
import { Slider } from './Slider';
import { exportImage } from '@/utils/exportUtils';

export const ControlPanel: React.FC = () => {
  const {
    activeTool,
    crop,
    transform,
    color,
    watermarks,
    selectedWatermarkId,
    exportSettings,
    image,
    dispatch,
    applyCrop,
    addWatermark,
  } = useEditorStore();

  const [watermarkText, setWatermarkText] = useState('水印文字');
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  const selectedWatermark = watermarks.find((wm) => wm.id === selectedWatermarkId);

  const handleApplyCrop = async () => {
    await applyCrop();
    dispatch({ type: 'SET_CROP_ACTIVE', payload: false });
  };

  const handleCancelCrop = () => {
    dispatch({ type: 'SET_CROP_ACTIVE', payload: false });
  };

  const handleExport = async () => {
    if (!image.originalImage) return;

    setIsExporting(true);
    try {
      await exportImage(
        image.originalImage,
        color.brightness,
        color.contrast,
        color.saturation,
        transform.rotation,
        transform.flipH,
        transform.flipV,
        watermarks,
        exportSettings.format,
        exportSettings.quality,
        'edited-image'
      );
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 2000);
    } catch (error) {
      console.error('导出失败:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const renderCropPanel = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <ImageIcon className="w-5 h-5 text-cyan-400" />
          裁剪设置
        </h3>

        <div className="mb-4">
          <label className="text-sm text-gray-300 mb-2 block">裁剪比例</label>
          <div className="grid grid-cols-4 gap-2">
            {(['free', '16:9', '4:3', '1:1'] as const).map((ratio) => (
              <button
                key={ratio}
                onClick={() => dispatch({ type: 'SET_CROP_RATIO', payload: ratio })}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  crop.aspectRatio === ratio
                    ? 'bg-indigo-500 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                {ratio === 'free' ? '自由' : ratio}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-gray-700/50 rounded-lg p-3 mb-4">
          <div className="text-sm text-gray-400 mb-1">裁剪尺寸</div>
          <div className="text-lg font-mono text-cyan-400">
            {Math.round(crop.width)} × {Math.round(crop.height)} px
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleApplyCrop}
            disabled={!crop.active || crop.width < 10 || crop.height < 10}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-cyan-500 text-white rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Check className="w-4 h-4" />
            应用裁剪
          </button>
          <button
            onClick={handleCancelCrop}
            className="px-4 py-2 bg-gray-700 text-white rounded-lg font-medium hover:bg-gray-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  const renderTransformPanel = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
        <RotateCw className="w-5 h-5 text-cyan-400" />
        变换设置
      </h3>

      <div>
        <label className="text-sm text-gray-300 mb-3 block">快速旋转</label>
        <div className="grid grid-cols-4 gap-2 mb-4">
          <button
            onClick={() => dispatch({ type: 'ROTATE_90', payload: 'left' })}
            className="flex flex-col items-center gap-1 p-3 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
          >
            <RotateCcw className="w-5 h-5 text-white" />
            <span className="text-xs text-gray-300">左90°</span>
          </button>
          <button
            onClick={() => dispatch({ type: 'ROTATE_90', payload: 'right' })}
            className="flex flex-col items-center gap-1 p-3 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
          >
            <RotateCw className="w-5 h-5 text-white" />
            <span className="text-xs text-gray-300">右90°</span>
          </button>
          <button
            onClick={() => dispatch({ type: 'TOGGLE_FLIP_H' })}
            className={`flex flex-col items-center gap-1 p-3 rounded-lg transition-colors ${
              transform.flipH ? 'bg-indigo-500' : 'bg-gray-700 hover:bg-gray-600'
            }`}
          >
            <FlipHorizontal className="w-5 h-5 text-white" />
            <span className="text-xs text-gray-300">水平</span>
          </button>
          <button
            onClick={() => dispatch({ type: 'TOGGLE_FLIP_V' })}
            className={`flex flex-col items-center gap-1 p-3 rounded-lg transition-colors ${
              transform.flipV ? 'bg-indigo-500' : 'bg-gray-700 hover:bg-gray-600'
            }`}
          >
            <FlipVertical className="w-5 h-5 text-white" />
            <span className="text-xs text-gray-300">垂直</span>
          </button>
        </div>
      </div>

      <div>
        <Slider
          label="自由旋转"
          value={transform.rotation}
          min={-180}
          max={180}
          step={1}
          unit="°"
          onChange={(value) => dispatch({ type: 'SET_ROTATION', payload: value })}
        />
      </div>

      <button
        onClick={() => dispatch({ type: 'APPLY_TRANSFORM' })}
        className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg font-medium hover:bg-gray-600 transition-colors"
      >
        重置变换
      </button>
    </div>
  );

  const renderColorPanel = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
        <RotateIcon className="w-5 h-5 text-cyan-400" />
        色彩调节
      </h3>

      <Slider
        label="亮度"
        value={color.brightness}
        min={-100}
        max={100}
        unit="%"
        onChange={(value) => dispatch({ type: 'SET_BRIGHTNESS', payload: value })}
      />

      <Slider
        label="对比度"
        value={color.contrast}
        min={-100}
        max={100}
        unit="%"
        onChange={(value) => dispatch({ type: 'SET_CONTRAST', payload: value })}
      />

      <Slider
        label="饱和度"
        value={color.saturation}
        min={-100}
        max={100}
        unit="%"
        onChange={(value) => dispatch({ type: 'SET_SATURATION', payload: value })}
      />

      <button
        onClick={() => dispatch({ type: 'RESET_COLOR' })}
        className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg font-medium hover:bg-gray-600 transition-colors"
      >
        重置色彩
      </button>
    </div>
  );

  const renderWatermarkPanel = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
        <RotateIcon className="w-5 h-5 text-cyan-400" />
        文字水印
      </h3>

      <div className="space-y-3">
        <div>
          <label className="text-sm text-gray-300 mb-2 block">水印文字</label>
          <input
            type="text"
            value={watermarkText}
            onChange={(e) => setWatermarkText(e.target.value)}
            placeholder="输入水印文字"
            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <button
          onClick={() => watermarkText.trim() && addWatermark(watermarkText.trim())}
          disabled={!watermarkText.trim()}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-cyan-500 text-white rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4" />
          添加水印
        </button>
      </div>

      {selectedWatermark && (
        <div className="bg-gray-700/50 rounded-lg p-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-white">选中水印</span>
            <button
              onClick={() =>
                dispatch({ type: 'DELETE_WATERMARK', payload: selectedWatermark.id })
              }
              className="p-1.5 hover:bg-red-500/30 rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4 text-red-400" />
            </button>
          </div>

          <div>
            <label className="text-sm text-gray-300 mb-2 block">文字内容</label>
            <input
              type="text"
              value={selectedWatermark.text}
              onChange={(e) =>
                dispatch({
                  type: 'UPDATE_WATERMARK',
                  payload: { id: selectedWatermark.id, updates: { text: e.target.value } },
                })
              }
              className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm text-gray-300 mb-2 block">字体大小</label>
              <input
                type="number"
                min={12}
                max={120}
                value={selectedWatermark.fontSize}
                onChange={(e) =>
                  dispatch({
                    type: 'UPDATE_WATERMARK',
                    payload: {
                      id: selectedWatermark.id,
                      updates: { fontSize: Number(e.target.value) },
                    },
                  })
                }
                className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-sm text-gray-300 mb-2 block">字体颜色</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={selectedWatermark.color}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_WATERMARK',
                      payload: { id: selectedWatermark.id, updates: { color: e.target.value } },
                    })
                  }
                  className="w-10 h-10 rounded cursor-pointer border-0"
                />
                <input
                  type="text"
                  value={selectedWatermark.color}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_WATERMARK',
                      payload: { id: selectedWatermark.id, updates: { color: e.target.value } },
                    })
                  }
                  className="flex-1 px-2 py-1 bg-gray-800 border border-gray-600 rounded text-sm text-white font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          <div className="text-xs text-gray-400 bg-gray-800/50 p-2 rounded">
            💡 提示：拖动图片上的水印文字可以调整位置
          </div>
        </div>
      )}

      {watermarks.length > 0 && !selectedWatermark && (
        <div className="text-sm text-gray-400 text-center py-4">
          点击图片上的水印进行编辑
        </div>
      )}

      {watermarks.length === 0 && (
        <div className="text-sm text-gray-500 text-center py-4">
          暂无水印，添加第一个水印开始
        </div>
      )}
    </div>
  );

  const renderExportPanel = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
        <Download className="w-5 h-5 text-cyan-400" />
        导出设置
      </h3>

      <div>
        <label className="text-sm text-gray-300 mb-3 block">导出格式</label>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => dispatch({ type: 'SET_EXPORT_FORMAT', payload: 'png' })}
            className={`p-3 rounded-lg text-center transition-all ${
              exportSettings.format === 'png'
                ? 'bg-indigo-500 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            <div className="text-lg font-bold">PNG</div>
            <div className="text-xs opacity-75">无损质量</div>
          </button>
          <button
            onClick={() => dispatch({ type: 'SET_EXPORT_FORMAT', payload: 'jpeg' })}
            className={`p-3 rounded-lg text-center transition-all ${
              exportSettings.format === 'jpeg'
                ? 'bg-indigo-500 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            <div className="text-lg font-bold">JPEG</div>
            <div className="text-xs opacity-75">可调节质量</div>
          </button>
        </div>
      </div>

      {exportSettings.format === 'jpeg' && (
        <div>
          <Slider
            label="压缩质量"
            value={Math.round(exportSettings.quality * 100)}
            min={1}
            max={100}
            unit="%"
            onChange={(value) =>
              dispatch({ type: 'SET_EXPORT_QUALITY', payload: value / 100 })
            }
          />
          <div className="text-xs text-gray-500 mt-1">
            质量越高，文件越大。推荐 80-90% 平衡质量和大小。
          </div>
        </div>
      )}

      <div className="bg-gray-700/50 rounded-lg p-4 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">图片尺寸</span>
          <span className="text-white font-mono">
            {image.width} × {image.height} px
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">导出格式</span>
          <span className="text-white uppercase">{exportSettings.format}</span>
        </div>
        {exportSettings.format === 'jpeg' && (
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">压缩质量</span>
            <span className="text-white">{Math.round(exportSettings.quality * 100)}%</span>
          </div>
        )}
      </div>

      <button
        onClick={handleExport}
        disabled={isExporting || !image.originalImage}
        className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-all ${
          exportSuccess
            ? 'bg-green-500 text-white'
            : 'bg-gradient-to-r from-indigo-500 to-cyan-500 text-white hover:opacity-90'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        {isExporting ? (
          <>
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            导出中...
          </>
        ) : exportSuccess ? (
          <>
            <Check className="w-5 h-5" />
            导出成功！
          </>
        ) : (
          <>
            <Download className="w-5 h-5" />
            下载图片
          </>
        )}
      </button>
    </div>
  );

  const renderPanelContent = () => {
    switch (activeTool) {
      case 'crop':
        return image.originalImage ? renderCropPanel() : <EmptyState tool="裁剪" />;
      case 'transform':
        return image.originalImage ? renderTransformPanel() : <EmptyState tool="变换" />;
      case 'color':
        return image.originalImage ? renderColorPanel() : <EmptyState tool="色彩调节" />;
      case 'watermark':
        return image.originalImage ? renderWatermarkPanel() : <EmptyState tool="水印" />;
      case 'export':
        return image.originalImage ? renderExportPanel() : <EmptyState tool="导出" />;
      default:
        return <DefaultState />;
    }
  };

  return (
    <div className="w-80 bg-gray-800/80 backdrop-blur border-l border-gray-700 overflow-y-auto">
      <div className="p-6">{renderPanelContent()}</div>
    </div>
  );
};

const EmptyState: React.FC<{ tool: string }> = ({ tool }) => (
  <div className="flex flex-col items-center justify-center h-64 text-center">
    <div className="w-16 h-16 rounded-full bg-gray-700/50 flex items-center justify-center mb-4">
      <ImageIcon className="w-8 h-8 text-gray-500" />
    </div>
    <h4 className="text-white font-medium mb-2">请先上传图片</h4>
    <p className="text-sm text-gray-500">上传图片后即可使用{tool}功能</p>
  </div>
);

const DefaultState: React.FC = () => (
  <div className="flex flex-col items-center justify-center h-64 text-center">
    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 flex items-center justify-center mb-4">
      <ImageIcon className="w-8 h-8 text-indigo-400" />
    </div>
    <h4 className="text-white font-medium mb-2">图片编辑器</h4>
    <p className="text-sm text-gray-500 mb-4">
      上传图片后，选择左侧工具栏开始编辑
    </p>
    <div className="grid grid-cols-2 gap-2 text-xs text-gray-400">
      <div className="bg-gray-700/30 p-2 rounded">✂️ 自由裁剪</div>
      <div className="bg-gray-700/30 p-2 rounded">🔄 旋转翻转</div>
      <div className="bg-gray-700/30 p-2 rounded">🎨 色彩调节</div>
      <div className="bg-gray-700/30 p-2 rounded">📝 添加水印</div>
    </div>
  </div>
);
