## 1. 架构设计

纯前端浏览器应用，无需后端服务，所有图片处理在客户端完成。

```mermaid
graph TD
    A["用户浏览器"] --> B["React 18 UI层"]
    B --> C["状态管理层 (useReducer)"]
    C --> D["Canvas 渲染引擎"]
    D --> E["图片处理核心"]
    E --> F["裁剪模块"]
    E --> G["变换模块"]
    E --> H["色彩调节模块"]
    E --> I["水印模块"]
    E --> J["导出模块"]
    K["HTML5 File API"] --> B
    D --> L["本地下载"]
```

## 2. 技术描述

- **前端框架**：React@18.2 + TypeScript@5 + Vite@5
- **样式方案**：TailwindCSS@3.4
- **状态管理**：React useReducer + Context，管理图片状态和编辑历史
- **图片处理**：HTML5 Canvas 2D API + ImageData 像素操作
- **构建工具**：Vite@5，支持热更新和快速构建
- **图标库**：Lucide React，提供简洁的矢量图标

### 核心依赖
- `react` ^18.2.0
- `react-dom` ^18.2.0
- `lucide-react` ^0.344.0
- `tailwindcss` ^3.4.1
- `@vitejs/plugin-react` ^4.2.1
- `typescript` ^5.3.3

## 3. 目录结构

```
src/
├── components/          # React 组件
│   ├── Canvas.tsx       # 画布渲染组件
│   ├── Toolbar.tsx      # 左侧工具栏
│   ├── ControlPanel.tsx # 右侧控制面板
│   ├── CropOverlay.tsx  # 裁剪框覆盖层
│   ├── Watermark.tsx    # 文字水印组件
│   ├── Slider.tsx       # 通用滑块组件
│   └── UploadArea.tsx   # 图片上传区域
├── hooks/               # 自定义 Hooks
│   ├── useImageEditor.ts # 编辑器核心逻辑
│   └── useCanvas.ts     # Canvas 操作 Hook
├── utils/               # 工具函数
│   ├── imageProcessor.ts # 图片处理算法
│   ├── canvasUtils.ts   # Canvas 辅助函数
│   └── exportUtils.ts   # 导出工具
├── types/               # TypeScript 类型定义
│   └── index.ts
├── App.tsx              # 主应用组件
├── main.tsx             # 入口文件
└── index.css            # 全局样式
```

## 4. 路由定义

| 路由 | 用途 |
|-------|---------|
| / | 编辑器主页，包含所有编辑功能 |

单页应用，无需多路由。

## 5. 核心数据模型

### 5.1 编辑器状态类型定义

```typescript
interface ImageState {
  originalImage: HTMLImageElement | null;
  currentImageData: ImageData | null;
  width: number;
  height: number;
}

interface CropState {
  active: boolean;
  aspectRatio: 'free' | '16:9' | '4:3' | '1:1';
  x: number;
  y: number;
  width: number;
  height: number;
}

interface TransformState {
  rotation: number;
  flipH: boolean;
  flipV: boolean;
}

interface ColorState {
  brightness: number;
  contrast: number;
  saturation: number;
}

interface Watermark {
  id: string;
  text: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  fontFamily: string;
}

interface ExportSettings {
  format: 'png' | 'jpeg';
  quality: number;
}

interface EditorState {
  image: ImageState;
  crop: CropState;
  transform: TransformState;
  color: ColorState;
  watermarks: Watermark[];
  activeTool: 'upload' | 'crop' | 'transform' | 'color' | 'watermark' | 'export';
  history: string[];
  historyIndex: number;
}
```

## 6. 核心技术实现

### 6.1 Canvas 渲染流程
1. 图片上传后创建 Image 对象，加载完成后绘制到离屏 Canvas
2. 每次参数变化时重新渲染：应用变换矩阵 → 色彩滤镜 → 绘制水印
3. 使用 requestAnimationFrame 保证流畅的实时预览

### 6.2 裁剪实现
- 覆盖层监听鼠标事件计算选框位置和大小
- 固定比例模式下约束宽高比
- 应用裁剪时从原始 Canvas 提取指定区域像素

### 6.3 色彩调节算法
- 使用像素级操作，遍历 ImageData 调整每个像素的 RGB 值
- 亮度：RGB 分量线性加减
- 对比度：围绕 128 灰度值进行缩放
- 饱和度：转换到 HSL 空间调整 S 分量后转回 RGB

### 6.4 历史记录
- 每次确认操作前保存 Canvas 状态快照（Base64）
- 支持撤销/重做功能，限制历史记录数量优化内存

### 6.5 导出机制
- PNG：使用 `canvas.toDataURL('image/png')`
- JPEG：使用 `canvas.toBlob(callback, 'image/jpeg', quality)`
- 创建临时 `<a>` 标签触发下载
