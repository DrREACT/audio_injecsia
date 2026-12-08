declare module 'butterchurn' {
  export interface ButterchurnVisualizer {
    loadPreset(preset: Record<string, unknown>, blendTime?: number): void;
    connectAudio(audioNode: AudioNode): void;
    disconnectAudio(audioNode: AudioNode): void;
    setRendererSize(width: number, height: number): void;
    render(opts?: { elapsedTime?: number }): void;
  }

  export interface ButterchurnModule {
    createVisualizer(
      audioContext: AudioContext,
      canvas: HTMLCanvasElement,
      options: {
        width: number;
        height: number;
        pixelRatio?: number;
        textureRatio?: number;
      }
    ): ButterchurnVisualizer;
  }

  const butterchurn: ButterchurnModule;
  export default butterchurn;
}

declare module 'butterchurn-presets' {
  export interface ButterchurnPresetsModule {
    getPresets(): Record<string, Record<string, unknown>>;
  }

  const butterchurnPresets: ButterchurnPresetsModule;
  export default butterchurnPresets;
}

declare module 'milkdrop-preset-converter' {
  export interface MilkdropConverterModule {
    convertPreset(milkText: string): Record<string, unknown>;
    convertShader?(shaderText: string): string;
  }
  const converter: MilkdropConverterModule;
  export default converter;
}
