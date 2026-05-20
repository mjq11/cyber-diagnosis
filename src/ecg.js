/**
 * 心电图 Canvas 动画
 * 支持两种模式：落地页全宽滚动 & 报告内嵌静态/动态波形
 */

// ECG 波形数据生成器（模拟真实 PQRST 波形）
function generateEcgBeat(amplitude = 1) {
  // 每个心跳周期的采样点（归一化 0~1 范围的 y 值，0.5 为基线）
  const points = [];
  const len = 80; // 每个周期的采样点数
  for (let i = 0; i < len; i++) {
    const t = i / len;
    let y = 0.5;
    // P 波（小隆起）
    if (t > 0.05 && t < 0.15) {
      y = 0.5 - 0.06 * amplitude * Math.sin((t - 0.05) / 0.1 * Math.PI);
    }
    // QRS 复合波
    else if (t > 0.2 && t < 0.24) {
      // Q 波（小下凹）
      y = 0.5 + 0.08 * amplitude * Math.sin((t - 0.2) / 0.04 * Math.PI);
    } else if (t > 0.24 && t < 0.30) {
      // R 波（大尖峰）
      y = 0.5 - 0.45 * amplitude * Math.sin((t - 0.24) / 0.06 * Math.PI);
    } else if (t > 0.30 && t < 0.35) {
      // S 波（下凹）
      y = 0.5 + 0.12 * amplitude * Math.sin((t - 0.30) / 0.05 * Math.PI);
    }
    // T 波（圆隆起）
    else if (t > 0.45 && t < 0.6) {
      y = 0.5 - 0.1 * amplitude * Math.sin((t - 0.45) / 0.15 * Math.PI);
    }
    points.push(y);
  }
  return points;
}

/**
 * 落地页心电图动画 — 持续滚动
 */
export class LandingECG {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.running = false;
    this.offset = 0;
    this.beat = generateEcgBeat(1);
    this.onBeep = null; // beep 回调
    this._lastBeepOffset = -999;
    this._resize();
    this._resizeHandler = () => this._resize();
    window.addEventListener('resize', this._resizeHandler);
  }

  _resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = rect.width * dpr;
    this.canvas.height = 120 * dpr;
    this.canvas.style.width = rect.width + 'px';
    this.canvas.style.height = '120px';
    this.ctx.scale(dpr, dpr);
    this.w = rect.width;
    this.h = 120;
  }

  start() {
    this.running = true;
    this._animate();
  }

  stop() {
    this.running = false;
    window.removeEventListener('resize', this._resizeHandler);
  }

  _animate() {
    if (!this.running) return;
    const { ctx, w, h, beat } = this;
    ctx.clearRect(0, 0, w, h);

    // 绘制网格
    ctx.strokeStyle = 'rgba(0,255,136,0.06)';
    ctx.lineWidth = 0.5;
    for (let x = 0; x < w; x += 20) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 20) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // 绘制波形
    ctx.beginPath();
    ctx.strokeStyle = '#00ff88';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur = 8;

    const beatLen = beat.length;
    const step = 3; // 每个采样点的像素宽度
    const totalPoints = Math.ceil(w / step) + beatLen;

    for (let i = 0; i < totalPoints; i++) {
      const x = i * step - (this.offset % (beatLen * step));
      if (x < -step || x > w + step) continue;
      const idx = i % beatLen;
      const y = beat[idx] * h;
      if (i === 0 || x <= 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 触发 beep 声（每个完整周期触发一次）
    const currentCycle = Math.floor(this.offset / (beatLen * step));
    if (currentCycle !== this._lastBeepOffset && this.onBeep) {
      this._lastBeepOffset = currentCycle;
      this.onBeep();
    }

    this.offset += 1.5;
    requestAnimationFrame(() => this._animate());
  }
}

/**
 * 报告内嵌心电图 — 根据危险指数调整波形振幅和颜色
 */
export function drawReportECG(canvas, dangerLevel = 50) {
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = 60 * dpr;
  canvas.style.width = rect.width + 'px';
  canvas.style.height = '60px';
  ctx.scale(dpr, dpr);

  const w = rect.width;
  const h = 60;

  // 根据危险指数调整参数
  const amplitude = 0.6 + (dangerLevel / 100) * 0.8;
  const beat = generateEcgBeat(amplitude);

  // 网格
  ctx.strokeStyle = 'rgba(0,0,0,0.06)';
  ctx.lineWidth = 0.5;
  for (let x = 0; x < w; x += 15) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let y = 0; y < h; y += 15) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }

  // 波形颜色随危险指数变化
  const red = Math.min(255, Math.floor(dangerLevel * 2.55));
  const green = Math.max(0, Math.floor((100 - dangerLevel) * 1.5));
  ctx.strokeStyle = `rgb(${red}, ${green}, 60)`;
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  const step = 3;
  const cycles = Math.ceil(w / (beat.length * step)) + 1;
  for (let c = 0; c < cycles; c++) {
    for (let i = 0; i < beat.length; i++) {
      const x = c * beat.length * step + i * step;
      if (x > w) break;
      const y = beat[i] * h;
      if (c === 0 && i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  }
  ctx.stroke();
}
