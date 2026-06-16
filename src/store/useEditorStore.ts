import { create } from 'zustand';
import type { EditorState, EditorAction, Watermark } from '@/types';
import { cropImage } from '@/utils/imageProcessor';

const initialState: EditorState = {
  image: {
    originalImage: null,
    width: 0,
    height: 0,
  },
  crop: {
    active: false,
    aspectRatio: 'free',
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  },
  transform: {
    rotation: 0,
    flipH: false,
    flipV: false,
  },
  color: {
    brightness: 0,
    contrast: 0,
    saturation: 0,
  },
  watermarks: [],
  exportSettings: {
    format: 'png',
    quality: 0.9,
  },
  activeTool: 'upload',
  selectedWatermarkId: null,
};

function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'SET_IMAGE':
      return {
        ...state,
        image: {
          originalImage: action.payload,
          width: action.payload.width,
          height: action.payload.height,
        },
        crop: {
          ...state.crop,
          active: false,
          x: 0,
          y: 0,
          width: action.payload.width,
          height: action.payload.height,
        },
        activeTool: 'crop',
      };

    case 'SET_ACTIVE_TOOL':
      return {
        ...state,
        activeTool: action.payload,
        crop: {
          ...state.crop,
          active: action.payload === 'crop' ? state.crop.active : false,
        },
      };

    case 'SET_CROP_ACTIVE':
      return {
        ...state,
        crop: {
          ...state.crop,
          active: action.payload,
        },
      };

    case 'SET_CROP_RATIO':
      return {
        ...state,
        crop: {
          ...state.crop,
          aspectRatio: action.payload,
        },
      };

    case 'SET_CROP_RECT':
      return {
        ...state,
        crop: {
          ...state.crop,
          ...action.payload,
        },
      };

    case 'APPLY_CROP': {
      return state;
    }

    case 'SET_ROTATION':
      return {
        ...state,
        transform: {
          ...state.transform,
          rotation: action.payload,
        },
      };

    case 'ROTATE_90':
      return {
        ...state,
        transform: {
          ...state.transform,
          rotation:
            action.payload === 'left'
              ? state.transform.rotation - 90
              : state.transform.rotation + 90,
        },
      };

    case 'TOGGLE_FLIP_H':
      return {
        ...state,
        transform: {
          ...state.transform,
          flipH: !state.transform.flipH,
        },
      };

    case 'TOGGLE_FLIP_V':
      return {
        ...state,
        transform: {
          ...state.transform,
          flipV: !state.transform.flipV,
        },
      };

    case 'SET_BRIGHTNESS':
      return {
        ...state,
        color: {
          ...state.color,
          brightness: action.payload,
        },
      };

    case 'SET_CONTRAST':
      return {
        ...state,
        color: {
          ...state.color,
          contrast: action.payload,
        },
      };

    case 'SET_SATURATION':
      return {
        ...state,
        color: {
          ...state.color,
          saturation: action.payload,
        },
      };

    case 'RESET_COLOR':
      return {
        ...state,
        color: {
          brightness: 0,
          contrast: 0,
          saturation: 0,
        },
      };

    case 'ADD_WATERMARK':
      return {
        ...state,
        watermarks: [...state.watermarks, action.payload],
        selectedWatermarkId: action.payload.id,
      };

    case 'UPDATE_WATERMARK':
      return {
        ...state,
        watermarks: state.watermarks.map((wm) =>
          wm.id === action.payload.id ? { ...wm, ...action.payload.updates } : wm
        ),
      };

    case 'DELETE_WATERMARK':
      return {
        ...state,
        watermarks: state.watermarks.filter((wm) => wm.id !== action.payload),
        selectedWatermarkId:
          state.selectedWatermarkId === action.payload ? null : state.selectedWatermarkId,
      };

    case 'SELECT_WATERMARK':
      return {
        ...state,
        selectedWatermarkId: action.payload,
      };

    case 'SET_EXPORT_FORMAT':
      return {
        ...state,
        exportSettings: {
          ...state.exportSettings,
          format: action.payload,
        },
      };

    case 'SET_EXPORT_QUALITY':
      return {
        ...state,
        exportSettings: {
          ...state.exportSettings,
          quality: action.payload,
        },
      };

    case 'APPLY_TRANSFORM':
      return {
        ...state,
        transform: {
          rotation: 0,
          flipH: false,
          flipV: false,
        },
      };

    default:
      return state;
  }
}

interface EditorStore extends EditorState {
  dispatch: (action: EditorAction) => void;
  applyCrop: () => Promise<void>;
  addWatermark: (text: string) => void;
}

export const useEditorStore = create<EditorStore>((set, get) => ({
  ...initialState,

  dispatch: (action) => {
    set((state) => editorReducer(state, action));
  },

  applyCrop: async () => {
    const state = get();
    if (!state.image.originalImage || !state.crop.active) return;

    const { x, y, width, height } = state.crop;
    if (width <= 0 || height <= 0) return;

    try {
      const newImage = await cropImage(state.image.originalImage, x, y, width, height);
      set((state) =>
        editorReducer(state, {
          type: 'SET_IMAGE',
          payload: newImage,
        })
      );
    } catch (error) {
      console.error('裁剪失败:', error);
    }
  },

  addWatermark: (text: string) => {
    const state = get();
    const newWatermark: Watermark = {
      id: `wm-${Date.now()}`,
      text,
      x: state.image.width / 2 - 50,
      y: state.image.height / 2,
      fontSize: 24,
      color: '#ffffff',
      fontFamily: 'Arial, sans-serif',
    };
    set((state) => editorReducer(state, { type: 'ADD_WATERMARK', payload: newWatermark }));
  },
}));
