function renderFrame(ctx, audio, size) {
  const { width, height } = size;
  ctx.fillStyle = "rgba(6, 9, 15, 0.28)";
  ctx.fillRect(0, 0, width, height);

  const cols = 12;
  const rows = 8;
  const padX = width * 0.08;
  const padY = height * 0.12;
  const stepX = (width - padX * 2) / Math.max(1, cols - 1);
  const stepY = (height - padY * 2) / Math.max(1, rows - 1);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = (r * cols + c) % 128;
      const e = audio.frequencyData[idx] / 255;
      const x = padX + c * stepX + Math.sin(audio.elapsed * 1.4 + r) * 6 * audio.mid;
      const y = padY + r * stepY + Math.cos(audio.elapsed * 1.1 + c) * 6 * audio.bass;
      ctx.fillStyle = e > 0.55 ? "#f97316" : e > 0.3 ? "#10b981" : "#38bdf8";
      ctx.beginPath();
      ctx.arc(x, y, 2 + e * 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}