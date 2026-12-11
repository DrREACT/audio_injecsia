import type { AudioAnalysisFrame, EngineDiagnostic } from '../types/visualizer';

const VERTEX_SHADER_SRC = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

function buildFragmentSource(userBody: string): string {
  // Support Shadertoy-style mainImage(out vec4 fragColor, in vec2 fragCoord)
  // OR standard GLSL void main()
  const hasMainImage = /void\s+mainImage\s*\(/.test(userBody);
  const sanitized = userBody
    .replace(/#version\s+\d+\s*(es)?/gi, '')
    .replace(/precision\s+\w+\s+float\s*;/gi, '');

  const header = `#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform vec4 iMouse;
uniform float iTime;
uniform float iTimeDelta;
uniform float iSampleRate;
uniform float iAudioAmp;
uniform float iBass;
uniform float iMid;
uniform float iTreble;
uniform float iBeat;
uniform sampler2D iChannel0;
in vec2 vUv;
out vec4 _fragColor;
`;

  if (hasMainImage) {
    return `${header}
${sanitized}
void main() {
  vec4 col = vec4(0.0, 0.0, 0.0, 1.0);
  mainImage(col, vUv * iResolution.xy);
  _fragColor = vec4(col.rgb, 1.0);
}
`;
  }

  // Standard void main() style using gl_FragColor compatibility alias
  return `${header}
#define gl_FragColor _fragColor
${sanitized}
`;
}

export class GlslShaderEngine {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private vbo: WebGLBuffer | null = null;
  private audioTex: WebGLTexture | null = null;
  private audioTexData = new Uint8Array(256 * 2);

  private uniforms: {
    iResolution: WebGLUniformLocation | null;
    iMouse: WebGLUniformLocation | null;
    iTime: WebGLUniformLocation | null;
    iTimeDelta: WebGLUniformLocation | null;
    iSampleRate: WebGLUniformLocation | null;
    iAudioAmp: WebGLUniformLocation | null;
    iBass: WebGLUniformLocation | null;
    iMid: WebGLUniformLocation | null;
    iTreble: WebGLUniformLocation | null;
    iBeat: WebGLUniformLocation | null;
    iChannel0: WebGLUniformLocation | null;
  } = {
    iResolution: null,
    iMouse: null,
    iTime: null,
    iTimeDelta: null,
    iSampleRate: null,
    iAudioAmp: null,
    iBass: null,
    iMid: null,
    iTreble: null,
    iBeat: null,
    iChannel0: null,
  };

  private beatDecay = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', {
      preserveDrawingBuffer: true,
      antialias: true,
      alpha: false,
    });
    if (!gl) {
      throw new Error('WebGL2 konteksti bu brauzerdə aktiv deyil.');
    }
    this.gl = gl;
    this.initGeometry();
    this.initAudioTexture();
  }

  private initGeometry(): void {
    const gl = this.gl;
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);

    this.vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
  }

  private initAudioTexture(): void {
    const gl = this.gl;
    this.audioTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.audioTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.R8,
      256,
      2,
      0,
      gl.RED,
      gl.UNSIGNED_BYTE,
      this.audioTexData
    );
  }

  private compileShader(type: number, src: string): WebGLShader {
    const gl = this.gl;
    const shader = gl.createShader(type);
    if (!shader) throw new Error('Shader yaradıla bilmədi.');
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader) || 'Bilinməyən GLSL xətası';
      gl.deleteShader(shader);
      throw new Error(log);
    }
    return shader;
  }

  public loadShaderSource(source: string): EngineDiagnostic {
    const gl = this.gl;
    let vs: WebGLShader | null = null;
    let fs: WebGLShader | null = null;
    let nextProgram: WebGLProgram | null = null;

    try {
      const wrappedFs = buildFragmentSource(source);
      vs = this.compileShader(gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
      fs = this.compileShader(gl.FRAGMENT_SHADER, wrappedFs);

      nextProgram = gl.createProgram();
      if (!nextProgram) throw new Error('WebGL proqramı yaradıla bilmədi.');
      gl.attachShader(nextProgram, vs);
      gl.attachShader(nextProgram, fs);
      gl.linkProgram(nextProgram);

      if (!gl.getProgramParameter(nextProgram, gl.LINK_STATUS)) {
        const log = gl.getProgramInfoLog(nextProgram) || 'Shader link xətası';
        throw new Error(log);
      }

      if (this.program) {
        gl.deleteProgram(this.program);
      }
      this.program = nextProgram;

      gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      const posLoc = gl.getAttribLocation(this.program, 'aPosition');
      if (posLoc >= 0) {
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
      }
      gl.bindVertexArray(null);

      this.uniforms = {
        iResolution: gl.getUniformLocation(this.program, 'iResolution'),
        iMouse: gl.getUniformLocation(this.program, 'iMouse'),
        iTime: gl.getUniformLocation(this.program, 'iTime'),
        iTimeDelta: gl.getUniformLocation(this.program, 'iTimeDelta'),
        iSampleRate: gl.getUniformLocation(this.program, 'iSampleRate'),
        iAudioAmp: gl.getUniformLocation(this.program, 'iAudioAmp'),
        iBass: gl.getUniformLocation(this.program, 'iBass'),
        iMid: gl.getUniformLocation(this.program, 'iMid'),
        iTreble: gl.getUniformLocation(this.program, 'iTreble'),
        iBeat: gl.getUniformLocation(this.program, 'iBeat'),
        iChannel0: gl.getUniformLocation(this.program, 'iChannel0'),
      };

      return { ok: true, message: 'GLSL shader kompilyasiya olundu.' };
    } catch (err) {
      if (nextProgram) gl.deleteProgram(nextProgram);
      const rawMsg = err instanceof Error ? err.message : String(err);
      const lineMatch = rawMsg.match(/ERROR:\s*\d+:(\d+)/i);
      const rawLine = lineMatch ? Number(lineMatch[1]) : undefined;
      const adjustedLine = rawLine ? Math.max(1, rawLine - 15) : undefined;
      return {
        ok: false,
        message: rawMsg,
        line: adjustedLine,
      };
    } finally {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
    }
  }

  public resize(width: number, height: number): void {
    const w = Math.max(240, Math.floor(width));
    const h = Math.max(180, Math.floor(height));
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.gl.viewport(0, 0, w, h);
  }

  public render(frame: AudioAnalysisFrame): void {
    const gl = this.gl;
    if (!this.program || !this.vao) return;

    if (frame.beat) {
      this.beatDecay = 1.0;
    } else {
      this.beatDecay = Math.max(0, this.beatDecay - frame.delta * 3.5);
    }

    // Update 256x2 Shadertoy-compatible audio texture
    const freqLen = frame.frequencyData.length;
    const timeLen = frame.timeDomainData.length;
    for (let x = 0; x < 256; x++) {
      const fIdx = Math.min(freqLen - 1, Math.floor((x / 256) * (freqLen * 0.7)));
      const tIdx = Math.min(timeLen - 1, Math.floor((x / 256) * timeLen));
      this.audioTexData[x] = frame.frequencyData[fIdx];
      this.audioTexData[256 + x] = frame.timeDomainData[tIdx];
    }

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.audioTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 2, gl.RED, gl.UNSIGNED_BYTE, this.audioTexData);

    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    if (this.uniforms.iResolution) {
      gl.uniform3f(this.uniforms.iResolution, this.canvas.width, this.canvas.height, 1.0);
    }
    if (this.uniforms.iMouse) gl.uniform4f(this.uniforms.iMouse, 0, 0, 0, 0);
    if (this.uniforms.iTime) gl.uniform1f(this.uniforms.iTime, frame.elapsed);
    if (this.uniforms.iTimeDelta) gl.uniform1f(this.uniforms.iTimeDelta, frame.delta);
    if (this.uniforms.iSampleRate) gl.uniform1f(this.uniforms.iSampleRate, frame.sampleRate || 44100);
    if (this.uniforms.iAudioAmp) gl.uniform1f(this.uniforms.iAudioAmp, frame.rms);
    if (this.uniforms.iBass) gl.uniform1f(this.uniforms.iBass, frame.bass);
    if (this.uniforms.iMid) gl.uniform1f(this.uniforms.iMid, frame.mid);
    if (this.uniforms.iTreble) gl.uniform1f(this.uniforms.iTreble, frame.treble);
    if (this.uniforms.iBeat) gl.uniform1f(this.uniforms.iBeat, this.beatDecay);
    if (this.uniforms.iChannel0) gl.uniform1i(this.uniforms.iChannel0, 0);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindVertexArray(null);
  }

  public dispose(): void {
    const gl = this.gl;
    if (this.program) gl.deleteProgram(this.program);
    if (this.vbo) gl.deleteBuffer(this.vbo);
    if (this.vao) gl.deleteVertexArray(this.vao);
    if (this.audioTex) gl.deleteTexture(this.audioTex);
    this.program = null;
  }
}
