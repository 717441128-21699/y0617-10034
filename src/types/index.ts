export interface ImageState {
  originalImage: HTMLImageElement | null;
  width: number;
  height: number;
}

export interface CropState {
  active: boolean;
  aspectRatio: 'free' | '16:9' | '4:3' | '1:1';
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TransformState {
  rotation: number;
  flipH: boolean;
  flipV: boolean;
}

export interface ColorState {
  brightness: number;
  contrast: number;
  saturation: number;
}

export interface Watermark {
  id: string;
  text: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  fontFamily: string;
}

export interface ExportSettings {
  format: 'png' | 'jpeg';
  quality: number;
}

export type ToolType = 'upload' | 'crop' | 'transform' | 'color' | 'watermark' | 'export';

export interface EditorState {
  image: ImageState;
  crop: CropState;
  transform: TransformState;
  color: ColorState;
  watermarks: Watermark[];
  exportSettings: ExportSettings;
  activeTool: ToolType;
  selectedWatermarkId: string | null;
}

export type EditorAction =
  | { type: 'SET_IMAGE'; payload: HTMLImageElement }
  | { type: 'SET_ACTIVE_TOOL'; payload: ToolType }
  | { type: 'SET_CROP_ACTIVE'; payload: boolean }
  | { type: 'SET_CROP_RATIO'; payload: CropState['aspectRatio'] }
  | { type: 'SET_CROP_RECT'; payload: Partial<Pick<CropState, 'x' | 'y' | 'width' | 'height'>> }
  | { type: 'APPLY_CROP' }
  | { type: 'SET_ROTATION'; payload: number }
  | { type: 'ROTATE_90'; payload: 'left' | 'right' }
  | { type: 'TOGGLE_FLIP_H' }
  | { type: 'TOGGLE_FLIP_V' }
  | { type: 'SET_BRIGHTNESS'; payload: number }
  | { type: 'SET_CONTRAST'; payload: number }
  | { type: 'SET_SATURATION'; payload: number }
  | { type: 'RESET_COLOR' }
  | { type: 'ADD_WATERMARK'; payload: Watermark }
  | { type: 'UPDATE_WATERMARK'; payload: { id: string; updates: Partial<Watermark> } }
  | { type: 'DELETE_WATERMARK'; payload: string }
  | { type: 'SELECT_WATERMARK'; payload: string | null }
  | { type: 'SET_EXPORT_FORMAT'; payload: ExportSettings['format'] }
  | { type: 'SET_EXPORT_QUALITY'; payload: number }
  | { type: 'APPLY_TRANSFORM' };
