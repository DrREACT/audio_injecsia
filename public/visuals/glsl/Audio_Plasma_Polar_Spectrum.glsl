// Shadertoy / GLSL Sandbox uyğun səs-reaktiv fragment shader
// Uniformlar: iResolution, iTime, iBass, iMid, iTreble, iBeat, iAudioAmp, iChannel0

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
  float r = length(uv);
  float a = atan(uv.y, uv.x);

  float normAngle = abs(a) / 3.14159265;
  float fft = texture(iChannel0, vec2(normAngle * 0.75, 0.25)).r;
  float wave = texture(iChannel0, vec2(fragCoord.x / iResolution.x, 0.75)).r - 0.5;

  float targetRadius = 0.24 + fft * 0.26 + iBass * 0.09;
  float ring = exp(-36.0 * abs(r - targetRadius));
  float innerGlow = exp(-9.0 * abs(r - (0.12 + iBeat * 0.05)));

  vec3 baseCol = 0.5 + 0.5 * cos(iTime * 0.7 + a * 2.0 + vec3(0.0, 1.8, 3.6));
  vec3 col = vec3(0.03, 0.05, 0.08);
  col += baseCol * ring * (1.2 + iTreble * 1.4);
  col += vec3(0.95, 0.53, 0.24) * innerGlow * (0.8 + iBass);
  col += vec3(0.22, 0.74, 0.97) * exp(-45.0 * abs(uv.y - wave * 0.45)) * 0.65;

  fragColor = vec4(col, 1.0);
}