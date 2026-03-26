/// <reference types="vite/client" />

declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}

declare module '@mediapipe/tasks-vision' {
  export class FilesetResolver {
    static forVisionTasks(wasmPath: string): Promise<unknown>;
  }
  export class PoseLandmarker {
    static createFromOptions(
      fileset: unknown,
      options: {
        baseOptions: {
          modelAssetPath: string;
          delegate?: 'CPU' | 'GPU';
        };
        runningMode: 'IMAGE' | 'VIDEO';
        numPoses?: number;
      }
    ): Promise<PoseLandmarker>;
    detect(
      image: HTMLCanvasElement | HTMLVideoElement | HTMLImageElement | OffscreenCanvas
    ): {
      landmarks: Array<Array<{ x: number; y: number; z: number; visibility: number }>>;
    };
    close(): void;
  }
}
