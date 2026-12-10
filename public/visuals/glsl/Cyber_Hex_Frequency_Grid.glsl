void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
  float bandX = abs(uv.x) * 0.7;
  float fft = texture(iChannel0, vec2(clamp(bandX, 0.02, 0.95), 0.25)).r;
  float grid = abs(sin(uv.x * 26.0)) * abs(sin(uv.y * 26.0 + iTime * 2.0));
  float horizon = exp(-12.0 * abs(uv.y + 0.1 - (fft - 0.25) * 0.55));
  vec3 col = vec3(0.02, 0.03, 0.06);
  col += vec3(0.04, 0.72, 0.95) * horizon * (1.0 + iBass * 1.4);
  col += vec3(0.95, 0.45, 0.14) * pow(grid, 6.0) * (0.3 + iMid * 1.1 + iBeat * 0.5);
  fragColor = vec4(col, 1.0);
}