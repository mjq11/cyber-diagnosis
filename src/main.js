/**
 * 主入口 — 页面状态管理 + 事件绑定 + 流程控制
 */
import './style.css';
import { runDiagnosis } from './diagnosis.js';
import { LandingECG, drawReportECG } from './ecg.js';
import { initAudio, toggleSound, isSoundOn, playBeep, playScanSound, playDataTick, playStampSound, playSuccessChime } from './sound.js';
import { renderQRCode, generatePoster } from './poster.js';

// ============================================================
// DOM 引用
// ============================================================
const $ = (id) => document.getElementById(id);

const pages = {
  landing:  $('page-landing'),
  input:    $('page-input'),
  scanning: $('page-scanning'),
  report:   $('page-report'),
};

const els = {
  soundToggle:    $('sound-toggle'),
  soundIcon:      $('sound-icon'),
  btnStart:       $('btn-start'),
  userInput:      $('user-input'),
  charCurrent:    $('char-current'),
  btnDiagnose:    $('btn-diagnose'),
  scanText:       $('scan-text'),
  scanStatusText: $('scan-status-text'),
  progressFill:   $('progress-fill'),
  scanPercent:    $('scan-percent'),
  reportId:       $('report-id'),
  reportDate:     $('report-date'),
  diagnosisName:  $('diagnosis-name'),
  diagnosisDesc:  $('diagnosis-desc'),
  ecgReport:      $('ecg-report'),
  prescriptionText: $('prescription-text'),
  dangerFill:     $('danger-fill'),
  dangerValue:    $('danger-value'),
  stamp:          $('stamp'),
  stampText:      $('stamp-text'),
  qrCode:         $('qr-code'),
  btnSave:        $('btn-save'),
  btnRetry:       $('btn-retry'),
  shareModal:     $('share-modal'),
  posterImage:    $('poster-image'),
  btnCloseModal:  $('btn-close-modal'),
  reportCard:     $('report-card'),
};

// ============================================================
// 状态
// ============================================================
let landingECG = null;
let currentDiagnosis = null;
let beepInterval = null;

// ============================================================
// 页面切换
// ============================================================
function navigateTo(page) {
  Object.values(pages).forEach(p => p.classList.remove('active'));
  pages[page].classList.add('active');
}

// ============================================================
// 初始化落地页
// ============================================================
function initLanding() {
  const canvas = $('ecg-landing');
  landingECG = new LandingECG(canvas);
  landingECG.onBeep = () => playBeep();
  landingECG.start();

  // 自动 beep（作为额外的节奏感）
  beepInterval = setInterval(() => {
    playBeep();
  }, 1200);
}

// ============================================================
// 事件绑定
// ============================================================

// 音效开关
els.soundToggle.addEventListener('click', () => {
  initAudio(); // 确保首次交互后初始化
  const on = toggleSound();
  els.soundIcon.textContent = on ? '🔊' : '🔇';
});

// "开始诊疗" 按钮
els.btnStart.addEventListener('click', () => {
  initAudio();
  if (landingECG) { landingECG.stop(); landingECG = null; }
  if (beepInterval) { clearInterval(beepInterval); beepInterval = null; }
  navigateTo('input');
  els.userInput.focus();
});

// 输入框字数统计 + 按钮启用
els.userInput.addEventListener('input', () => {
  const len = els.userInput.value.length;
  els.charCurrent.textContent = len;
  els.btnDiagnose.disabled = len === 0;
});

// "开始听诊" 按钮
els.btnDiagnose.addEventListener('click', () => {
  const text = els.userInput.value.trim();
  if (!text) return;

  // 先运行诊断（瞬间完成）
  currentDiagnosis = runDiagnosis(text);

  // 切到扫描页
  navigateTo('scanning');
  runScanAnimation(text);
});

// "保存诊断报告"
els.btnSave.addEventListener('click', async () => {
  els.btnSave.disabled = true;
  els.btnSave.textContent = '⏳ 生成中…';
  try {
    const dataUrl = await generatePoster(els.reportCard);
    els.posterImage.src = dataUrl;
    els.shareModal.classList.remove('hidden');
    playSuccessChime();
  } catch (e) {
    alert('海报生成失败，请重试');
  } finally {
    els.btnSave.disabled = false;
    els.btnSave.textContent = '📸 保存诊断报告';
  }
});

// "再测一次"
els.btnRetry.addEventListener('click', () => {
  els.userInput.value = '';
  els.charCurrent.textContent = '0';
  els.btnDiagnose.disabled = true;
  els.stamp.classList.remove('show');
  els.stamp.classList.add('hidden');
  navigateTo('input');
  els.userInput.focus();
});

// 关闭分享弹窗
els.btnCloseModal.addEventListener('click', () => {
  els.shareModal.classList.add('hidden');
});
els.shareModal.querySelector('.modal-backdrop').addEventListener('click', () => {
  els.shareModal.classList.add('hidden');
});

// ============================================================
// 扫描动画
// ============================================================
const SCAN_MESSAGES = [
  '正在连接赛博精神科数据库…',
  '提取语义特征向量…',
  '分析情绪波动频率…',
  '比对精神状态指纹库…',
  '检测灵魂萎缩指数…',
  '评估多巴胺依赖程度…',
  '扫描社交疲劳因子…',
  '生成精神诊断报告…',
];

function runScanAnimation(text) {
  // 显示用户输入文本
  els.scanText.textContent = text;
  els.progressFill.style.width = '0%';
  els.scanPercent.textContent = '0%';

  playScanSound();

  let progress = 0;
  let msgIdx = 0;
  const totalDuration = 2200; // 总时长 2.2 秒
  const tickInterval = 50;
  const totalTicks = totalDuration / tickInterval;
  let tick = 0;

  const timer = setInterval(() => {
    tick++;
    progress = Math.min(100, Math.round((tick / totalTicks) * 100));
    els.progressFill.style.width = progress + '%';
    els.scanPercent.textContent = progress + '%';

    // 每隔几帧切换状态文本
    if (tick % 8 === 0) {
      msgIdx = (msgIdx + 1) % SCAN_MESSAGES.length;
      els.scanStatusText.textContent = SCAN_MESSAGES[msgIdx];
      playDataTick();
    }

    if (progress >= 100) {
      clearInterval(timer);
      els.scanStatusText.textContent = '诊断完成 ✓';
      setTimeout(() => showReport(), 400);
    }
  }, tickInterval);
}

// ============================================================
// 显示诊断报告
// ============================================================
function showReport() {
  if (!currentDiagnosis) return;
  const d = currentDiagnosis;

  // 填充数据
  els.reportId.textContent = d.caseId;
  els.reportDate.textContent = formatDate();
  els.diagnosisName.textContent = `【${d.name}】`;
  els.diagnosisDesc.textContent = d.desc;
  els.prescriptionText.textContent = d.prescription;
  els.dangerValue.textContent = d.danger + '%';

  // 切换到报告页
  navigateTo('report');

  // 动画：危险指数条
  requestAnimationFrame(() => {
    els.dangerFill.style.width = d.danger + '%';
  });

  // 绘制心电图
  setTimeout(() => {
    drawReportECG(els.ecgReport, d.danger);
  }, 300);

  // 印章动画（延迟出现）
  setTimeout(() => {
    els.stampText.textContent = d.stamp;
    els.stamp.classList.remove('hidden');
    els.stamp.classList.add('show');
    playStampSound();
  }, 900);

  // 生成二维码
  const currentUrl = window.location.href.split('?')[0];
  renderQRCode(els.qrCode, currentUrl);

  // 保存到 localStorage
  saveHistory(d);
}

// ============================================================
// 工具函数
// ============================================================
function formatDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const h = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day} ${h}:${min}`;
}

function saveHistory(diagnosis) {
  try {
    const history = JSON.parse(localStorage.getItem('cyber_diagnosis_history') || '[]');
    history.unshift({
      ...diagnosis,
      date: formatDate(),
    });
    // 最多保存 20 条记录
    if (history.length > 20) history.length = 20;
    localStorage.setItem('cyber_diagnosis_history', JSON.stringify(history));
  } catch (e) {
    // localStorage 不可用时静默失败
  }
}

// ============================================================
// 启动
// ============================================================
initLanding();
