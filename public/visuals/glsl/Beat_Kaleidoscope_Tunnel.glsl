void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
  vec3 col = vec3(0.0);
  vec2 p = uv;

  for (int i = 0; i < 4; i++) {
    p = fract(p * (1.45 + iBass * 0.35)) - 0.5;
    float d = length(p) * exp(-length(uv));
    float fft = texture(iChannel0, vec2(float(i) * 0.22 + 0.05, 0.25)).r;
    vec3 c = 0.5 + 0.5 * cos(vec3(0.2, 0.6, 1.1) * (length(uv) * 3.0 + iTime * 0.8 + float(i)));
    d = sin(d * 8.0 - iTime * (1.4 + iMid * 2.0)) / 8.0;
    d = abs(d);
    d = pow(0.012 / max(d, 0.002), 1.15);
    col += c * d * (0.35 + fft * 0.85 + iBeat * 0.35);
  }

  fragColor = vec4(col * 0.55, 1.0);
}