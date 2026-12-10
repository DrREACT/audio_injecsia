// Canlı JavaScript Canvas2D Vizualizasiya Skripti
// Parametrlər: ctx, audio ({ frequencyData, timeDomainData, bass, mid, treble, beat, elapsed }), size ({ width, height })

function renderFrame(ctx, audio, size) {
  const { width, height } = size;
  ctx.fillStyle = "rgba(9, 12, 18, 0.24)";
  ctx.fillRect(0, 0, width, height);

  const cx = width / 2;
  const cy = height / 2;
  const baseR = Math.min(width, height) * 0.24;

  const count = 48;
  for (let i = 0; i < count; i++) {
    const bin = Math.floor((i / count) * 180);
    const energy = audio.frequencyData[bin] / 255;
    const angle = (i / count) * Math.PI * 2 + audio.elapsed * 0.5;
    const radius = baseR + energy * baseR * 0.85 + audio.bass * 30;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;

    ctx.fillStyle = i % 2 === 0 ? "#f0883e" : "#38bdf8";
    ctx.beginPath();
    ctx.arc(x, y, 2.5 + energy * 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = audio.beat ? "#fb7185" : "#e2e8f0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  const len = audio.timeDomainData.length;
  for (let i = 0; i < len; i += 4) {
    const t = (i / len) * Math.PI * 2;
    const sample = (audio.timeDomainData[i] - 128) / 128;
    const r = baseR * 0.6 + sample * 52;
    const px = cx + Math.cos(t) * r;
    const py = cy + Math.sin(t) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
}