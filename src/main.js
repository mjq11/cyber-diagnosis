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
  register: $('page-register'),
  input:    $('page-input'),
  symptoms: $('page-symptoms'),
  scanning: $('page-scanning'),
  report:   $('page-report'),
};

const els = {
  soundToggle:    $('sound-toggle'),
  soundIcon:      $('sound-icon'),
  btnStart:       $('btn-start'),
  btnToInput:     $('btn-to-input'),
  userInput:      $('user-input'),
  charCurrent:    $('char-current'),
  btnToSymptoms:  $('btn-to-symptoms'),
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
  moodSlider:     $('mood-slider'),
  symptomGrid:    $('symptom-grid'),
};

// ============================================================
// 状态
// ============================================================
let landingECG = null;
let currentDiagnosis = null;
let beepInterval = null;
let selectedIdentity = null;
const selectedSymptoms = new Set();

// 症状标签配置
const SYMPTOMS = [
  { id: 'read_anxiety',   label: '📱 已读不回焦虑' },
  { id: 'monday_fear',    label: '😱 周一恐惧症' },
  { id: 'meeting_drift',  label: '💤 开会走神' },
  { id: 'midnight_emo',   label: '🌙 深夜emo' },
  { id: 'takeout_dilemma',label: '🥡 外卖选择困难' },
  { id: 'circle_perform', label: '🎭 朋友圈表演' },
  { id: 'info_hoarding',  label: '📌 收藏不看' },
  { id: 'toilet_scroll',  label: '🚽 带薪如厕' },
  { id: 'fake_busy',      label: '⌨️ 假装很忙' },
  { id: 'social_tired',   label: '😩 社交疲惫' },
  { id: 'overtime_ptsd',  label: '⏰ 加班PTSD' },
  { id: 'shopping_urge',  label: '🛒 冲动消费' },
];

// ============================================================
// 页面切换
// ============================================================
function navigateTo(page) {
  Object.values(pages).forEach(p => p.classList.remove('active'));
  pages[page].classList.add('active');
  window.scrollTo(0, 0);
}

// ============================================================
// 初始化
// ============================================================
function initLanding() {
  const canvas = $('ecg-landing');
  landingECG = new LandingECG(canvas);
  landingECG.onBeep = () => playBeep();
  landingECG.start();
  beepInterval = setInterval(() => playBeep(), 1200);
}

function initSymptomGrid() {
  SYMPTOMS.forEach(s => {
    const btn = document.createElement('button');
    btn.className = 'symptom-tag';
    btn.textContent = s.label;
    btn.addEventListener('click', () => {
      initAudio();
      btn.classList.toggle('selected');
      if (selectedSymptoms.has(s.id)) selectedSymptoms.delete(s.id);
      else selectedSymptoms.add(s.id);
      playDataTick();
    });
    els.symptomGrid.appendChild(btn);
  });
}

// ============================================================
// 事件绑定
// ============================================================

// 音效开关
els.soundToggle.addEventListener('click', () => {
  initAudio();
  const on = toggleSound();
  els.soundIcon.textContent = on ? '🔊' : '🔇';
});

// 落地页 → 患者登记
els.btnStart.addEventListener('click', () => {
  initAudio();
  if (landingECG) { landingECG.stop(); landingECG = null; }
  if (beepInterval) { clearInterval(beepInterval); beepInterval = null; }
  navigateTo('register');
});

// 身份选择
document.querySelectorAll('.id-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    initAudio();
    document.querySelectorAll('.id-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    selectedIdentity = btn.dataset.id;
    els.btnToInput.disabled = false;
    playDataTick();
  });
});

// 患者登记 → 输入页
els.btnToInput.addEventListener('click', () => {
  navigateTo('input');
  els.userInput.focus();
});

// 输入框字数统计 + 按钮启用
els.userInput.addEventListener('input', () => {
  const len = els.userInput.value.length;
  els.charCurrent.textContent = len;
  els.btnToSymptoms.disabled = len === 0;
});

// 输入页 → 症状速查
els.btnToSymptoms.addEventListener('click', () => {
  navigateTo('symptoms');
});

// "开始听诊" 按钮
els.btnDiagnose.addEventListener('click', () => {
  const text = els.userInput.value.trim();
  // 将选中的症状关键字也加入匹配
  const symptomKeywords = [];
  if (selectedSymptoms.has('read_anxiety')) symptomKeywords.push('已读 不回');
  if (selectedSymptoms.has('monday_fear')) symptomKeywords.push('周一 上班');
  if (selectedSymptoms.has('meeting_drift')) symptomKeywords.push('开会 走神 摸鱼');
  if (selectedSymptoms.has('midnight_emo')) symptomKeywords.push('失眠 半夜 emo');
  if (selectedSymptoms.has('takeout_dilemma')) symptomKeywords.push('外卖 吃什么');
  if (selectedSymptoms.has('circle_perform')) symptomKeywords.push('朋友圈');
  if (selectedSymptoms.has('info_hoarding')) symptomKeywords.push('收藏 先存着');
  if (selectedSymptoms.has('toilet_scroll')) symptomKeywords.push('摸鱼 厕所 带薪');
  if (selectedSymptoms.has('fake_busy')) symptomKeywords.push('假装 划水');
  if (selectedSymptoms.has('social_tired')) symptomKeywords.push('改天 下次 在忙');
  if (selectedSymptoms.has('overtime_ptsd')) symptomKeywords.push('加班 deadline');
  if (selectedSymptoms.has('shopping_urge')) symptomKeywords.push('买 下单 种草');

  const fullText = text + ' ' + symptomKeywords.join(' ');

  // 运行诊断
  currentDiagnosis = runDiagnosis(fullText);

  // 根据精神状态自评调整危险指数
  const moodVal = parseInt(els.moodSlider.value);
  currentDiagnosis.danger = Math.min(100, currentDiagnosis.danger + (moodVal - 3) * 8);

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
  els.btnToSymptoms.disabled = true;
  els.stamp.classList.remove('show');
  els.stamp.classList.add('hidden');
  selectedSymptoms.clear();
  document.querySelectorAll('.symptom-tag').forEach(b => b.classList.remove('selected'));
  document.querySelectorAll('.id-btn').forEach(b => b.classList.remove('selected'));
  selectedIdentity = null;
  els.btnToInput.disabled = true;
  els.moodSlider.value = 3;
  navigateTo('register');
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
  '交叉验证症状谱系…',
  '生成精神诊断报告…',
];

function runScanAnimation(text) {
  els.scanText.textContent = text;
  els.progressFill.style.width = '0%';
  els.scanPercent.textContent = '0%';

  playScanSound();

  let progress = 0;
  let msgIdx = 0;
  const totalDuration = 2200;
  const tickInterval = 50;
  const totalTicks = totalDuration / tickInterval;
  let tick = 0;

  const timer = setInterval(() => {
    tick++;
    progress = Math.min(100, Math.round((tick / totalTicks) * 100));
    els.progressFill.style.width = progress + '%';
    els.scanPercent.textContent = progress + '%';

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

  els.reportId.textContent = d.caseId;
  els.reportDate.textContent = formatDate();
  els.diagnosisName.textContent = `【${d.name}】`;
  els.diagnosisDesc.textContent = d.desc;
  els.prescriptionText.textContent = d.prescription;
  els.dangerValue.textContent = d.danger + '%';

  navigateTo('report');

  requestAnimationFrame(() => {
    els.dangerFill.style.width = d.danger + '%';
  });

  setTimeout(() => {
    drawReportECG(els.ecgReport, d.danger);
  }, 300);

  setTimeout(() => {
    els.stampText.textContent = d.stamp;
    els.stamp.classList.remove('hidden');
    els.stamp.classList.add('show');
    playStampSound();
  }, 900);

  const currentUrl = window.location.href.split('?')[0];
  renderQRCode(els.qrCode, currentUrl);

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
    history.unshift({ ...diagnosis, date: formatDate() });
    if (history.length > 20) history.length = 20;
    localStorage.setItem('cyber_diagnosis_history', JSON.stringify(history));
  } catch (e) {}
}

// ============================================================
// 启动
// ============================================================
initLanding();
initSymptomGrid();
