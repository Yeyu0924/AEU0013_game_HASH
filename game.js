(() => {
  'use strict';

  // CyberNet Idle — dependency-free game engine, UI, persistence and Web Audio synth.
  const SAVE_KEY = 'cybernet-idle-native-save';
  const SAVE_VERSION = 1;
  const PRESTIGE_THRESHOLD = 1e6;
  const OFFLINE_CAP = 24 * 60 * 60;
  const MAX_VALUE = 1e300;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const clamp = (value, min = 0, max = MAX_VALUE) => Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : (value === Infinity ? max : min);

  const GENERATORS = [
    { id: 'script-kiddie', name: '腳本小子', description: '以公開工具掃描薄弱端點。', baseCost: 15, growth: 1.15, production: 0.2, unlock: 0 },
    { id: 'phishing-fleet', name: '釣魚郵件群發器', description: '擴大社交工程訊息投遞量。', baseCost: 100, growth: 1.15, production: 1.5, unlock: 50 },
    { id: 'botnet-node', name: '殭屍網路節點', description: '協調分散式運算節點。', baseCost: 1100, growth: 1.15, production: 10, unlock: 500 },
    { id: 'mining-array', name: '地下礦機陣列', description: '持續執行高密度 Hash 運算。', baseCost: 12000, growth: 1.15, production: 75, unlock: 5000 },
    { id: 'darknet-cluster', name: '暗網伺服器叢集', description: '以隱匿式伺服器群組並行處理。', baseCost: 130000, growth: 1.15, production: 500, unlock: 50000 },
    { id: 'quantum-cracker', name: '量子暴力破解機', description: '以量子核心加速大量運算。', baseCost: 1400000, growth: 1.15, production: 3500, unlock: 500000 },
    { id: 'ai-worm', name: '自主演化 AI 蠕蟲', description: '自主調度模擬網路資源。', baseCost: 20000000, growth: 1.15, production: 25000, unlock: 5000000 },
    { id: 'singularity-core', name: '奇點主腦核心', description: '將整個運算網路整合為單一核心。', baseCost: 330000000, growth: 1.15, production: 180000, unlock: 50000000 },
  ];
  const UPGRADES = [
    { id: 'manual-1', name: '強化鍵盤驅動', description: '手動駭入收益 ×2。', cost: 100, kind: 'click', multiplier: 2, unlock: 50 },
    { id: 'manual-2', name: '預測式輸入緩衝', description: '手動駭入收益 ×3。', cost: 5000, kind: 'click', multiplier: 3, unlock: 1000 },
    { id: 'script-10', name: '批次腳本最佳化', description: '腳本小子產量 ×2（擁有 10 個）。', cost: 1000, kind: 'generator', generator: 'script-kiddie', required: 10, multiplier: 2, unlock: 100 },
    { id: 'script-25', name: '多執行緒工具鏈', description: '腳本小子產量 ×2（擁有 25 個）。', cost: 12500, kind: 'generator', generator: 'script-kiddie', required: 25, multiplier: 2, unlock: 500 },
    { id: 'script-50', name: '遞迴自動化核心', description: '腳本小子產量 ×2（擁有 50 個）。', cost: 100000, kind: 'generator', generator: 'script-kiddie', required: 50, multiplier: 2, unlock: 2500 },
    { id: 'botnet-10', name: '節點協調協定', description: '殭屍網路節點產量 ×2（擁有 10 個）。', cost: 25000, kind: 'generator', generator: 'botnet-node', required: 10, multiplier: 2, unlock: 5000 },
    { id: 'botnet-25', name: '分散式路由核心', description: '殭屍網路節點產量 ×2（擁有 25 個）。', cost: 250000, kind: 'generator', generator: 'botnet-node', required: 25, multiplier: 2, unlock: 25000 },
    { id: 'global-1', name: '快取一致性提升', description: '所有算力產出 ×1.5。', cost: 10000, kind: 'global', multiplier: 1.5, unlock: 2500 },
    { id: 'global-2', name: '核心協定重寫', description: '所有算力產出 ×2。', cost: 1000000, kind: 'global', multiplier: 2, unlock: 100000 },
  ];
  const TALENTS = [
    { id: 'seed-capital', name: '預置資金', description: '每級格式化後提供 500 起始 Hash。', cost: 1, value: 500, max: 10 },
    { id: 'offline-efficiency', name: '冷備份協定', description: '每級提高離線效率 10%，最高 100%。', cost: 2, value: 0.1, max: 5 },
    { id: 'build-discount', name: '精簡建置鏈', description: '每級降低節點建置費用 5%。', cost: 2, value: 0.05, max: 10 },
    { id: 'critical-hack', name: '弱點直覺', description: '每級增加 5% 手動駭入暴擊率（5 倍收益）。', cost: 3, value: 0.05, max: 10 },
    { id: 'auto-buyer', name: '自主部署代理', description: '解鎖自動購買器，可在此自由啟停。', cost: 5, value: 1, max: 1 },
  ];
  const ACHIEVEMENTS = [
    { id: 'click-1', name: '初次連線', description: '完成第一次手動駭入。', kind: 'clicks', value: 1 },
    { id: 'click-100', name: '鍵盤磨損', description: '手動駭入 100 次。', kind: 'clicks', value: 100 },
    { id: 'click-1000', name: '輸入狂熱', description: '手動駭入 1,000 次。', kind: 'clicks', value: 1000 },
    { id: 'hash-100', name: '微量算力', description: '本輪累積 100 Hash。', kind: 'runHash', value: 100 },
    { id: 'hash-10k', name: '暗流湧動', description: '本輪累積 10K Hash。', kind: 'runHash', value: 10000 },
    { id: 'hash-1m', name: '零日門檻', description: '本輪累積 1M Hash。', kind: 'runHash', value: 1e6 },
    { id: 'nodes-10', name: '小型蜂群', description: '部署 10 個生產節點。', kind: 'nodes', value: 10 },
    { id: 'nodes-50', name: '節點網路', description: '部署 50 個生產節點。', kind: 'nodes', value: 50 },
    { id: 'nodes-100', name: '算力矩陣', description: '部署 100 個生產節點。', kind: 'nodes', value: 100 },
    { id: 'nodes-500', name: '暗網巨構', description: '部署 500 個生產節點。', kind: 'nodes', value: 500 },
    { id: 'prestige-1', name: '格式化完成', description: '首次執行系統格式化。', kind: 'prestiges', value: 1 },
    { id: 'prestige-5', name: '反覆重啟', description: '完成五次系統格式化。', kind: 'prestiges', value: 5 },
  ];
  const EMPTY_GENERATORS = () => Object.fromEntries(GENERATORS.map((g) => [g.id, 0]));
  const freshState = (now = Date.now()) => ({
    saveVersion: SAVE_VERSION, hash: 0, runHash: 0, lifetimeHash: 0, zeroDays: 0, totalZeroDaysClaimed: 0,
    generators: EMPTY_GENERATORS(), purchasedUpgrades: [], purchasedTalents: {}, achievements: [],
    stats: { totalClicks: 0, totalPlaySeconds: 0, totalPrestiges: 0, bestRunHashPerSecond: 0, runStartedAt: now },
    settings: { buyMode: 1, autoBuyerEnabled: false, timeMultiplier: 1, muted: false, volume: 0.35 },
    lastSavedTimestamp: now,
  });

  function safeArray(value, allowed) {
    if (!Array.isArray(value)) return [];
    return [...new Set(value.filter((item) => typeof item === 'string' && (!allowed || allowed.has(item))))];
  }
  function migrateSave(raw, now = Date.now()) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('存檔必須是 JSON 物件。');
    const version = Number.isFinite(raw.saveVersion) ? raw.saveVersion : 0;
    if (version > SAVE_VERSION) throw new Error('此存檔來自較新版本，請更新遊戲後再匯入。');
    const defaults = freshState(now);
    const num = (value, fallback = 0) => Number.isFinite(value) ? clamp(value) : fallback;
    const owned = { ...defaults.generators };
    if (raw.generators && typeof raw.generators === 'object') {
      for (const generator of GENERATORS) owned[generator.id] = num(raw.generators[generator.id]);
    }
    const stats = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
    const settings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    const talentRanks = {};
    if (raw.purchasedTalents && typeof raw.purchasedTalents === 'object') {
      for (const talent of TALENTS) talentRanks[talent.id] = Math.min(talent.max, Math.floor(num(raw.purchasedTalents[talent.id])));
    }
    const buyMode = [1, 10, 100, 'max'].includes(settings.buyMode) ? settings.buyMode : 1;
    const multiplier = [1, 10, 100].includes(settings.timeMultiplier) ? settings.timeMultiplier : 1;
    const oldRunHash = num(raw.runHash);
    return {
      saveVersion: SAVE_VERSION,
      hash: num(raw.hash), runHash: oldRunHash, lifetimeHash: num(raw.lifetimeHash, oldRunHash),
      zeroDays: num(raw.zeroDays), totalZeroDaysClaimed: num(raw.totalZeroDaysClaimed),
      generators: owned,
      purchasedUpgrades: safeArray(raw.purchasedUpgrades, new Set(UPGRADES.map((item) => item.id))),
      purchasedTalents: talentRanks,
      achievements: safeArray(raw.achievements, new Set(ACHIEVEMENTS.map((item) => item.id))),
      stats: {
        totalClicks: num(stats.totalClicks), totalPlaySeconds: num(stats.totalPlaySeconds),
        totalPrestiges: num(stats.totalPrestiges), bestRunHashPerSecond: num(stats.bestRunHashPerSecond),
        runStartedAt: num(stats.runStartedAt, now),
      },
      settings: {
        buyMode, autoBuyerEnabled: settings.autoBuyerEnabled === true && talentRanks['auto-buyer'] > 0,
        timeMultiplier: multiplier, muted: settings.muted === true,
        volume: Number.isFinite(settings.volume) ? Math.min(1, Math.max(0, settings.volume)) : 0.35,
      },
      lastSavedTimestamp: num(raw.lastSavedTimestamp, now),
    };
  }
  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return { state: freshState(), report: null };
      const loaded = migrateSave(JSON.parse(raw));
      const elapsedSeconds = Math.min(OFFLINE_CAP, Math.max(0, (Date.now() - loaded.lastSavedTimestamp) / 1000));
      const efficiency = offlineEfficiency(loaded);
      const gain = clamp(hashPerSecond(loaded) * elapsedSeconds * efficiency);
      const report = elapsedSeconds > 60 && hashPerSecond(loaded) > 0 ? { elapsedSeconds, efficiency, gain } : null;
      if (gain > 0) {
        loaded.hash = clamp(loaded.hash + gain);
        loaded.runHash = clamp(loaded.runHash + gain);
        loaded.lifetimeHash = clamp(loaded.lifetimeHash + gain);
        loaded.lastSavedTimestamp = Date.now();
      }
      return { state: loaded, report };
    } catch (error) {
      console.warn('無法載入存檔，已使用全新存檔。', error);
      return { state: freshState(), report: null };
    }
  }

  let { state, report: startupOfflineReport } = loadState();
  let activeTab = 'main';
  let upgradeFilter = 'all';
  let logEntries = [];
  let lastTickTime = Date.now();
  let lastVisibilitySignature = '';
  let lastTitleUpdate = 0;
  let saveTimeout = 0;
  let versionTaps = 0;
  let versionTapTimer = 0;
  let debugOpen = false;
  let autoSaveInterval = 0;

  // Native Web Audio synthesizer. Oscillators -> DynamicsCompressor -> Master Gain -> output.
  const soundManager = (() => {
    let context = null;
    let compressor = null;
    let masterGain = null;
    let lastClickAt = 0;
    let comboBaseAt = 0;
    let comboIndex = 0;
    let backgroundGain = 1;
    let muted = state.settings.muted;
    let volume = state.settings.volume;
    const pentatonic = [0, 2, 4, 7, 9];

    function updateMaster(smooth = true) {
      if (!masterGain || !context) return;
      const target = muted || document.visibilityState === 'hidden' ? 0 : volume * backgroundGain;
      const now = context.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(target, now, smooth ? 0.035 : 0.001);
    }
    function wake() {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return false;
      if (!context) {
        context = new AudioContextClass();
        compressor = context.createDynamicsCompressor();
        compressor.threshold.value = -18;
        compressor.knee.value = 20;
        compressor.ratio.value = 8;
        compressor.attack.value = 0.004;
        compressor.release.value = 0.16;
        masterGain = context.createGain();
        compressor.connect(masterGain);
        masterGain.connect(context.destination);
        updateMaster(false);
        $('#audio-status').textContent = 'READY';
      }
      if (context.state === 'suspended') context.resume().catch(() => {});
      return true;
    }
    function tone(frequency, duration, options = {}) {
      if (!wake() || !context || !compressor) return;
      const now = context.currentTime;
      const attack = options.attack ?? 0.006;
      const decay = options.decay ?? 0.025;
      const sustain = options.sustain ?? 0.36;
      const release = options.release ?? Math.max(0.012, duration * 0.35);
      const peak = options.volume ?? 0.15;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      const filter = context.createBiquadFilter();
      oscillator.type = options.type ?? 'triangle';
      oscillator.frequency.setValueAtTime(Math.max(20, frequency), now);
      if (options.endFrequency) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, options.endFrequency), now + duration);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(options.filterStart ?? 5200, now);
      if (options.filterEnd) filter.frequency.exponentialRampToValueAtTime(Math.max(80, options.filterEnd), now + duration);
      filter.Q.value = options.q ?? 0.65;
      envelope.gain.setValueAtTime(0.0001, now);
      envelope.gain.linearRampToValueAtTime(peak, now + attack);
      envelope.gain.linearRampToValueAtTime(Math.max(0.0001, peak * sustain), now + attack + decay);
      envelope.gain.setValueAtTime(Math.max(0.0001, peak * sustain), now + duration);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration + release);
      oscillator.connect(filter);
      filter.connect(envelope);
      envelope.connect(compressor);
      oscillator.start(now);
      oscillator.stop(now + duration + release + 0.02);
      oscillator.onended = () => {
        oscillator.disconnect(); filter.disconnect(); envelope.disconnect();
      };
    }
    return {
      wake,
      setMuted(value) { muted = !!value; updateMaster(); },
      setVolume(value) { volume = Math.min(1, Math.max(0, value)); updateMaster(); },
      click(comboCount) {
        const stamp = performance.now();
        if (stamp - lastClickAt < 45) return;
        lastClickAt = stamp;
        if (stamp - comboBaseAt > 500) { comboBaseAt = stamp; comboIndex = 0; }
        else comboIndex += 1;
        const semitone = pentatonic[Math.min(pentatonic.length - 1, comboIndex)];
        const randomDetune = 1 + (Math.random() * 0.1 - 0.05);
        tone(720 * Math.pow(2, semitone / 12) * randomDetune, 0.035, { volume: 0.09, attack: 0.003, decay: 0.01, sustain: 0.2, release: 0.015, filterStart: 6500 });
      },
      buyGenerator() {
        tone(520, 0.075, { volume: 0.12, attack: 0.004, decay: 0.015, sustain: 0.38, release: 0.04 });
        tone(780, 0.09, { volume: 0.09, attack: 0.005, decay: 0.018, sustain: 0.3, release: 0.05 });
      },
      buyUpgrade() {
        [523.25, 659.25, 783.99].forEach((frequency, index) => {
          window.setTimeout(() => tone(frequency, 0.13, { volume: 0.075, attack: 0.008, decay: 0.025, sustain: 0.45, release: 0.07, filterStart: 1800 + index * 1100 }), index * 50);
        });
      },
      achievement() {
        [392, 493.88, 587.33, 739.99].forEach((frequency, index) => {
          tone(frequency, 0.42, { volume: 0.045, attack: 0.04, decay: 0.1, sustain: 0.48, release: 0.16, filterStart: 3000 });
        });
      },
      prestige() {
        tone(110, 0.95, { type: 'triangle', volume: 0.16, attack: 0.12, decay: 0.25, sustain: 0.55, release: 0.32, endFrequency: 55, filterStart: 900, filterEnd: 180, q: 1.3 });
        tone(220, 0.82, { volume: 0.055, attack: 0.2, decay: 0.16, sustain: 0.35, release: 0.3, endFrequency: 440, filterStart: 500, filterEnd: 2400 });
      },
      error() {
        tone(150, 0.055, { volume: 0.12, attack: 0.008, decay: 0.018, sustain: 0.28, release: 0.02, endFrequency: 100, filterStart: 700, filterEnd: 260 });
      },
      uiSwitch() {
        tone(1050, 0.014, { volume: 0.027, attack: 0.002, decay: 0.004, sustain: 0.16, release: 0.006, filterStart: 7500 });
      },
      all() {
        this.click(0); this.buyGenerator(); this.buyUpgrade(); this.achievement(); this.prestige(); this.error(); this.uiSwitch();
      },
      visibilityChanged() {
        if (!context || !masterGain) return;
        backgroundGain = document.visibilityState === 'hidden' ? 0 : 1;
        updateMaster(true);
        if (document.visibilityState === 'visible' && context.state === 'suspended') context.resume().catch(() => {});
      },
    };
  })();

  function formatNumber(value, decimals = 1) {
    if (Number.isNaN(value)) return 'NaN';
    if (value === Infinity) return '∞';
    if (value === -Infinity) return '-∞';
    if (value === 0) return '0';
    const sign = value < 0 ? '-' : '';
    const absolute = Math.abs(value);
    if (absolute >= 1e21) return sign + absolute.toExponential(Math.min(3, decimals));
    const units = [[1e18, 'Qi'], [1e15, 'Qa'], [1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
    for (const [threshold, suffix] of units) {
      if (absolute >= threshold) return sign + Number((absolute / threshold).toFixed(decimals)) + suffix;
    }
    return sign + Number(absolute.toFixed(decimals)).toLocaleString('zh-Hant');
  }
  function formatDuration(seconds) {
    const n = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
    const days = Math.floor(n / 86400);
    const hours = Math.floor((n % 86400) / 3600);
    const minutes = Math.floor((n % 3600) / 60);
    const secs = n % 60;
    if (days) return `${days} 天 ${hours} 小時`;
    if (hours) return `${hours} 小時 ${minutes} 分`;
    if (minutes) return `${minutes} 分 ${secs} 秒`;
    return `${secs} 秒`;
  }
  function timeStamp() {
    return new Date().toLocaleTimeString('zh-Hant', { hour12: false });
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  }
  function log(message, type = 'sys') {
    logEntries.push({ time: timeStamp(), message, type });
    if (logEntries.length > 20) logEntries = logEntries.slice(-20);
    renderLog();
  }
  function renderLog() {
    const box = $('#terminal-log');
    if (!box) return;
    box.innerHTML = logEntries.map((entry) => `<div class="log-line ${entry.type}"><span class="time">[${entry.time}]</span><span class="tag">[${entry.type.toUpperCase()}]</span>${escapeHtml(entry.message)}</div>`).join('');
    box.scrollTop = box.scrollHeight;
  }
  function toast(title, message, tone = '') {
    const node = document.createElement('div');
    node.className = `toast ${tone}`;
    node.innerHTML = `<b>${escapeHtml(title)}</b>${escapeHtml(message)}`;
    $('#toast-stack').append(node);
    window.setTimeout(() => node.remove(), 4200);
  }
  function floatText(text, critical = false, target = null) {
    const layer = $('#floating-layer');
    const rect = target?.getBoundingClientRect?.();
    const x = rect ? rect.left + rect.width * (0.38 + Math.random() * 0.24) : window.innerWidth / 2;
    const y = rect ? rect.top + rect.height * 0.42 : window.innerHeight * 0.45;
    const item = document.createElement('span');
    item.className = `float-number${critical ? ' critical' : ''}`;
    item.textContent = text;
    item.style.left = `${x}px`;
    item.style.top = `${y}px`;
    layer.append(item);
    window.setTimeout(() => item.remove(), 950);
  }
  function showModal(title, body, options = {}) {
    const root = $('#modal-root');
    root.innerHTML = `<div class="modal-backdrop" data-modal-backdrop><section class="modal ${options.tone || ''}" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}"><header class="modal-header"><h2>${escapeHtml(title)}</h2><button class="modal-close" type="button" data-action="close-modal" aria-label="關閉">×</button></header><div class="modal-body">${body}</div>${options.actions ? `<footer class="modal-actions">${options.actions}</footer>` : ''}</section></div>`;
  }
  function closeModal() { $('#modal-root').innerHTML = ''; }
  function showOfflineReport(report) {
    if (!report) return;
    const body = `背景節點已在你離線期間持續運算。<div class="stat-tile" style="margin-top:12px"><span>離線時長（最多結算 24 小時）</span><strong>${formatDuration(report.elapsedSeconds)}</strong><span>套用效率</span><strong>${Math.round(report.efficiency * 100)}%</strong></div><strong class="offline-gain">+${formatNumber(report.gain)} Hash</strong>已計入本輪算力與跨輪統計。`;
    showModal('背景節點結算報告', body, { actions: '<button class="button cyan" data-action="close-modal">確認並繼續</button>' });
    log(`背景節點完成離線結算：+${formatNumber(report.gain)} Hash（${Math.round(report.efficiency * 100)}%）`, 'info');
  }

  function generatorCost(id, owned) {
    const generator = GENERATORS.find((item) => item.id === id);
    if (!generator) return MAX_VALUE;
    return clamp(Math.floor(generator.baseCost * Math.pow(generator.growth, Math.max(0, owned))), 1);
  }
  function batchCost(id, owned, quantity) {
    const q = Math.max(0, Math.floor(quantity));
    if (!q) return 0;
    const generator = GENERATORS.find((item) => item.id === id);
    if (!generator) return MAX_VALUE;
    const first = generator.baseCost * Math.pow(generator.growth, Math.max(0, owned));
    return clamp(Math.floor(first * (Math.pow(generator.growth, q) - 1) / (generator.growth - 1)));
  }
  function maxAffordable(id, owned, funds) {
    const generator = GENERATORS.find((item) => item.id === id);
    if (!generator) return 0;
    const safeFunds = clamp(funds);
    const first = generatorCost(id, owned);
    if (safeFunds < first) return 0;
    let count = Math.max(0, Math.floor(Math.log1p((safeFunds * (generator.growth - 1)) / first) / Math.log(generator.growth)));
    count = Math.min(count, Number.MAX_SAFE_INTEGER - owned);
    if (batchCost(id, owned, count) > safeFunds) count--;
    if (count < Number.MAX_SAFE_INTEGER - owned && batchCost(id, owned, count + 1) <= safeFunds) count++;
    return Math.max(0, count);
  }
  function talentRank(id) { return Math.max(0, state.purchasedTalents[id] || 0); }
  function offlineEfficiency(game = state) {
    const talent = TALENTS.find((item) => item.id === 'offline-efficiency');
    return Math.min(1, 0.5 + (talent ? (game.purchasedTalents[talent.id] || 0) * talent.value : 0));
  }
  function buildDiscount() { return Math.min(0.5, talentRank('build-discount') * 0.05); }
  function globalMultiplier(game = state) {
    let upgrades = 1;
    for (const upgrade of UPGRADES) if (upgrade.kind === 'global' && game.purchasedUpgrades.includes(upgrade.id)) upgrades *= upgrade.multiplier;
    return clamp((1 + Math.max(0, game.zeroDays) * 0.1 + game.achievements.length * 0.02) * upgrades, 1);
  }
  function nodeMultiplier(id, game = state) {
    return UPGRADES.filter((upgrade) => upgrade.kind === 'generator' && upgrade.generator === id && game.purchasedUpgrades.includes(upgrade.id))
      .reduce((multiplier, upgrade) => multiplier * upgrade.multiplier, 1);
  }
  function clickPower(game = state) {
    const manual = UPGRADES.filter((upgrade) => upgrade.kind === 'click' && game.purchasedUpgrades.includes(upgrade.id))
      .reduce((multiplier, upgrade) => multiplier * upgrade.multiplier, 1);
    return clamp(globalMultiplier(game) * manual, 1);
  }
  function hashPerSecond(game = state) {
    let base = 0;
    for (const generator of GENERATORS) base += (game.generators[generator.id] || 0) * generator.production * nodeMultiplier(generator.id, game);
    return clamp(base * globalMultiplier(game));
  }
  function totalGenerators(game = state) {
    return GENERATORS.reduce((sum, generator) => sum + (game.generators[generator.id] || 0), 0);
  }
  function totalPotential(lifetimeHash = state.lifetimeHash) {
    return Math.floor(Math.sqrt(clamp(lifetimeHash) / PRESTIGE_THRESHOLD));
  }
  function pendingZeroDays(game = state) {
    return Math.max(0, totalPotential(game.lifetimeHash) - game.totalZeroDaysClaimed);
  }
  function nextZeroDayNeed(game = state) {
    const next = Math.floor(Math.max(0, game.totalZeroDaysClaimed)) + 1;
    const maxClaim = Math.sqrt(MAX_VALUE / PRESTIGE_THRESHOLD);
    if (next >= maxClaim) return MAX_VALUE;
    return clamp(Math.max(0, next * next * PRESTIGE_THRESHOLD - game.lifetimeHash));
  }
  function quote(id, mode = state.settings.buyMode, game = state) {
    const owned = game.generators[id] || 0;
    const discount = Math.min(0.5, talentRank('build-discount') * 0.05);
    const fundsForBase = game.hash / Math.max(0.01, 1 - discount);
    const quantity = mode === 'max' ? maxAffordable(id, owned, fundsForBase) : mode;
    const cost = Math.floor(batchCost(id, owned, quantity) * (1 - discount));
    return { quantity, cost, nextCost: Math.floor(generatorCost(id, owned) * (1 - discount)) };
  }
  function unlockAchievements() {
    const count = totalGenerators();
    let newly = [];
    for (const achievement of ACHIEVEMENTS) {
      if (state.achievements.includes(achievement.id)) continue;
      let achieved = false;
      if (achievement.kind === 'clicks') achieved = state.stats.totalClicks >= achievement.value;
      if (achievement.kind === 'runHash') achieved = state.runHash >= achievement.value;
      if (achievement.kind === 'nodes') achieved = count >= achievement.value;
      if (achievement.kind === 'prestiges') achieved = state.stats.totalPrestiges >= achievement.value;
      if (achieved) newly.push(achievement);
    }
    if (!newly.length) return;
    state.achievements.push(...newly.map((item) => item.id));
    for (const achievement of newly) {
      toast('里程碑解鎖', achievement.name, '');
      log(`成就解鎖：${achievement.name}（全域產能 +2%）`, 'info');
      soundManager.achievement();
    }
    if (activeTab === 'achievements') render();
  }
  function addHash(amount, countAsProduction = true) {
    const gain = clamp(amount);
    if (!gain) return;
    state.hash = clamp(state.hash + gain);
    if (countAsProduction) {
      state.runHash = clamp(state.runHash + gain);
      state.lifetimeHash = clamp(state.lifetimeHash + gain);
      unlockAchievements();
    }
  }
  function tapHack(button = null) {
    soundManager.wake();
    const rank = talentRank('critical-hack');
    const critical = Math.random() < Math.min(1, rank * 0.05);
    const gain = clickPower() * (critical ? 5 : 1);
    addHash(gain);
    state.stats.totalClicks += 1;
    unlockAchievements();
    floatText(`+${formatNumber(gain)}${critical ? ' CRIT' : ' Hash'}`, critical, button);
    if (button) {
      button.classList.add('pressed');
      window.setTimeout(() => button.classList.remove('pressed'), 110);
    }
    soundManager.click(state.stats.totalClicks);
    renderHud();
    return gain;
  }
  function buyGenerator(id, mode = state.settings.buyMode, isAuto = false) {
    const generator = GENERATORS.find((item) => item.id === id);
    if (!generator || state.runHash < generator.unlock) return false;
    const offer = quote(id, mode);
    if (offer.quantity <= 0 || !Number.isFinite(offer.cost) || offer.cost > state.hash) return false;
    state.hash = Math.max(0, state.hash - offer.cost);
    state.generators[id] = (state.generators[id] || 0) + offer.quantity;
    unlockAchievements();
    if (!isAuto) {
      soundManager.buyGenerator();
      log(`部署${generator.name} ×${formatNumber(offer.quantity)}（+${formatNumber(generator.production * offer.quantity * nodeMultiplier(id))} Hash/s）`);
      toast('節點已部署', `${generator.name} ×${formatNumber(offer.quantity)}`);
    }
    if (!isAuto) render();
    return true;
  }
  function upgradeUnlocked(upgrade, near = true) {
    const owned = upgrade.generator ? state.generators[upgrade.generator] || 0 : Infinity;
    const hashNear = state.runHash >= upgrade.unlock * (near ? 0.55 : 1);
    const nodeNear = !upgrade.required || owned >= Math.max(1, Math.floor(upgrade.required * 0.6));
    const visible = hashNear && nodeNear;
    const unlocked = state.runHash >= upgrade.unlock && (!upgrade.required || owned >= upgrade.required);
    return { visible, unlocked };
  }
  function buyUpgrade(id) {
    const upgrade = UPGRADES.find((item) => item.id === id);
    if (!upgrade || state.purchasedUpgrades.includes(id)) return false;
    const status = upgradeUnlocked(upgrade, false);
    if (!status.unlocked || state.hash < upgrade.cost) return false;
    state.hash = Math.max(0, state.hash - upgrade.cost);
    state.purchasedUpgrades.push(id);
    soundManager.buyUpgrade();
    log(`完成研究：${upgrade.name}`, 'info');
    toast('研究完成', upgrade.name);
    render();
    return true;
  }
  function buyTalent(id) {
    const talent = TALENTS.find((item) => item.id === id);
    if (!talent) return false;
    const rank = talentRank(id);
    if (rank >= talent.max || state.zeroDays < talent.cost) return false;
    state.zeroDays -= talent.cost;
    state.purchasedTalents[id] = rank + 1;
    log(`永久天賦提升：${talent.name} Lv.${rank + 1}`, 'info');
    toast('永久天賦已更新', `${talent.name} Lv.${rank + 1}`, 'purple');
    if (id === 'auto-buyer') state.settings.autoBuyerEnabled = false;
    soundManager.buyUpgrade();
    render();
    return true;
  }
  function prestige() {
    const pending = pendingZeroDays();
    if (state.runHash < PRESTIGE_THRESHOLD || pending <= 0) {
      soundManager.error();
      toast('格式化尚未就緒', pending <= 0 ? '目前沒有新的零日漏洞可提取。' : '本輪累積算力需達 1M Hash。', 'warn');
      return false;
    }
    const starting = talentRank('seed-capital') * 500;
    state.zeroDays += pending;
    state.totalZeroDaysClaimed += pending;
    state.hash = starting;
    state.runHash = 0;
    state.generators = EMPTY_GENERATORS();
    state.purchasedUpgrades = [];
    state.stats.totalPrestiges += 1;
    state.stats.bestRunHashPerSecond = 0;
    state.stats.runStartedAt = Date.now();
    state.lastSavedTimestamp = Date.now();
    lastTickTime = Date.now();
    unlockAchievements();
    soundManager.prestige();
    log(`系統格式化完成：提取 ${pending} 個 Zero-Day，跨輪總產出 ${formatNumber(state.lifetimeHash)} Hash`, 'info');
    toast('格式化完成', `取得 ${pending} 個零日漏洞，永久加成已提升。`, 'purple');
    saveGame(false);
    setTab('main');
    return true;
  }
  function setBuyMode(mode) {
    if (![1, 10, 100, 'max'].includes(mode)) return;
    state.settings.buyMode = mode;
    render();
  }
  function setAutoBuyer(enabled) {
    if (talentRank('auto-buyer') <= 0) return;
    state.settings.autoBuyerEnabled = !!enabled;
    log(`自動購買器${enabled ? '啟用' : '停用'}`, 'info');
    soundManager.uiSwitch();
    saveGame(false);
    render();
  }
  function doOfflineSimulation() {
    const elapsedSeconds = 12 * 60 * 60;
    const efficiency = offlineEfficiency();
    const gain = clamp(hashPerSecond() * elapsedSeconds * efficiency);
    addHash(gain);
    const report = { elapsedSeconds, efficiency, gain };
    showOfflineReport(report);
    log(`除錯：模擬離線 12 小時，入帳 +${formatNumber(gain)} Hash`, 'warn');
    render();
  }
  function onTick(now) {
    const elapsed = Math.max(0, Math.min(OFFLINE_CAP, (now - lastTickTime) / 1000));
    lastTickTime = now;
    if (elapsed > 0) {
      state.stats.totalPlaySeconds = clamp(state.stats.totalPlaySeconds + elapsed);
      const hps = hashPerSecond();
      state.stats.bestRunHashPerSecond = Math.max(state.stats.bestRunHashPerSecond, hps);
      const gain = hps * elapsed * state.settings.timeMultiplier;
      if (gain > 0) addHash(gain);
      if (state.settings.autoBuyerEnabled && talentRank('auto-buyer') > 0) {
        for (const generator of GENERATORS) {
          if (state.runHash >= generator.unlock) buyGenerator(generator.id, state.settings.buyMode, true);
        }
      }
    }
    if (now - lastTitleUpdate > 1000) {
      document.title = `[${formatNumber(state.hash)} Hash] 賽博駭客網路`;
      lastTitleUpdate = now;
    }
    const signature = visibilitySignature();
    if (signature !== lastVisibilitySignature) render();
    else refreshLiveView();
  }

  function saveGame(showToast = false) {
    try {
      state.lastSavedTimestamp = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      const indicator = $('#save-indicator');
      if (indicator) { indicator.textContent = 'SAVED'; indicator.style.color = 'var(--green)'; }
      if (showToast) toast('存檔完成', '遊戲進度已儲存至此瀏覽器。');
      return true;
    } catch (error) {
      console.error('存檔失敗', error);
      const indicator = $('#save-indicator');
      if (indicator) { indicator.textContent = 'ERROR'; indicator.style.color = 'var(--red)'; }
      if (showToast) toast('存檔失敗', '瀏覽器可能封鎖了本機儲存空間。', 'warn');
      return false;
    }
  }
  function encodeSave() {
    const bytes = new TextEncoder().encode(JSON.stringify({ ...state, saveVersion: SAVE_VERSION, lastSavedTimestamp: Date.now() }));
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
  }
  function decodeSave(value) {
    const binary = atob(value.trim());
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return migrateSave(JSON.parse(new TextDecoder().decode(bytes)));
  }

  function setTab(tab) {
    const allowed = ['main', 'upgrades', 'prestige', 'achievements', 'stats', 'settings'];
    if (!allowed.includes(tab)) tab = 'main';
    activeTab = tab;
    $$('.nav-button').forEach((button) => button.classList.toggle('active', button.dataset.tab === tab));
    soundManager.uiSwitch();
    render();
    if (window.innerWidth < 780) $('#main-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function pageHeader(kicker, title, description, right = '') {
    return `<header class="page-header"><div><div class="eyebrow">${kicker}</div><h1 class="page-title">${title}</h1><p class="page-description">${description}</p></div>${right}</header>`;
  }
  function visibleGenerators() {
    return GENERATORS.filter((generator, index) => state.runHash >= generator.unlock * 0.4 || state.generators[generator.id] > 0 || index === 0);
  }
  function renderMain() {
    const clickGain = clickPower();
    const hps = hashPerSecond();
    const recent = [...GENERATORS].filter((g) => state.generators[g.id] > 0 || state.runHash >= g.unlock * 0.4).slice(0, 5);
    $('#main-panel').innerHTML = `${pageHeader('CORE ACCESS // NODE-01', '核心終端機', '接入算力網路。手動駭入可即時取得 Hash，自動節點將持續擴增產能。', '<span class="online-pill"><i class="dot green"></i> CORE ACTIVE</span>')}
      <div class="hack-console"><div class="console-grid"></div><div class="console-status"><i class="dot green"></i>核心通道 <b>已加密</b>　/　SESSION ${String(state.stats.totalClicks).padStart(6, '0')}</div>
        <button id="hack-button" class="hack-button" type="button" data-action="hack" aria-label="執行核心駭入"><span class="crosshair">⌖</span><span>INITIATE HACK</span></button>
        <div class="console-bottom"><span>每次駭入<b id="main-click-gain" class="green-text num">+${formatNumber(clickGain)} Hash</b></span><span>自動產能<b id="main-hps" class="cyan-text num">${formatNumber(hps)} Hash/s</b></span></div></div>
      <div class="quick-metrics"><div class="metric-card"><span class="metric-label">本輪累積 Hash</span><strong id="main-run-hash" class="metric-value green-text num">${formatNumber(state.runHash)}</strong></div><div class="metric-card"><span class="metric-label">全域產能倍率</span><strong id="main-global-multiplier" class="metric-value cyan-text num">×${formatNumber(globalMultiplier())}</strong></div><div class="metric-card"><span class="metric-label">本輪最高 Hash/s</span><strong id="main-best-hps" class="metric-value num">${formatNumber(state.stats.bestRunHashPerSecond)}</strong></div></div>
      <div style="margin-top:20px"><h2 class="section-label">快速節點 <span style="color:var(--muted);font-size:9px">TOP ASSETS</span></h2><div class="generator-list">${recent.slice(0, 3).map((g) => `<div class="quick-node" data-main-generator="${g.id}"><div><strong>${escapeHtml(g.name)}</strong><small>+${formatNumber(g.production * nodeMultiplier(g.id))} Hash/s / 個</small></div><span class="owned">×${formatNumber(state.generators[g.id] || 0, 0)}</span></div>`).join('') || '<div class="quick-empty">尚無節點，先執行駭入累積建置資金。</div>'}</div><button class="quick-link" type="button" data-tab="upgrades">開啟研究與節點管理　→</button></div>`;
  }
  function renderGenerators() {
    const items = visibleGenerators();
    const modes = [1, 10, 100, 'max'];
    return `<div class="tab-strip" aria-label="購買數量">${modes.map((mode) => `<button class="mode-button ${state.settings.buyMode === mode ? 'active' : ''}" type="button" data-action="buy-mode" data-value="${mode}">${mode === 'max' ? 'MAX' : `×${mode}`}</button>`).join('')}</div>
      <div class="generator-list">${items.map((generator) => {
        const count = state.generators[generator.id] || 0;
        const unlocked = state.runHash >= generator.unlock;
        const offer = quote(generator.id);
        const canBuy = unlocked && offer.quantity > 0 && offer.cost <= state.hash;
        return `<article class="generator-card ${unlocked ? '' : 'encrypted'}" data-generator-card="${generator.id}"><div><div class="card-title-row"><span class="card-title">${unlocked ? escapeHtml(generator.name) : '[ENCRYPTED NODE]'}</span><span class="generator-owned">${formatNumber(count, 0)}</span></div><p class="card-description">${unlocked ? escapeHtml(generator.description) : `解鎖條件：本輪累積 ${formatNumber(generator.unlock)} Hash`}</p><div class="card-meta"><span>產能 <strong class="production">+${formatNumber(generator.production * nodeMultiplier(generator.id))} Hash/s</strong></span><span>下次單價 <strong class="cost generator-next-cost">${formatNumber(offer.nextCost)}</strong></span></div></div><div class="buy-area"><span class="cost generator-total-cost">${offer.quantity ? formatNumber(offer.cost) : '—'} Hash</span><button class="button small generator-buy ${canBuy ? '' : 'ghost'}" type="button" data-action="buy-generator" data-id="${generator.id}" ${canBuy ? '' : 'disabled'}>${state.settings.buyMode === 'max' ? `購買 ×${formatNumber(offer.quantity, 0)}` : `購買 ×${state.settings.buyMode}`}</button></div></article>`;
      }).join('')}</div>`;
  }
  function renderUpgrades() {
    const shown = UPGRADES.filter((upgrade) => upgradeUnlocked(upgrade).visible);
    const filters = [
      ['all', '全部研究'], ['available', '可購買'], ['encrypted', '[ENCRYPTED]'],
    ];
    const filtered = shown.filter((upgrade) => {
      const done = state.purchasedUpgrades.includes(upgrade.id);
      const status = upgradeUnlocked(upgrade);
      if (upgradeFilter === 'available') return status.unlocked && !done;
      if (upgradeFilter === 'encrypted') return !status.unlocked && !done;
      return true;
    });
    return `<div class="tab-strip">${filters.map(([id, name]) => `<button class="filter-tab ${upgradeFilter === id ? 'active' : ''}" type="button" data-action="upgrade-filter" data-value="${id}">${name}</button>`).join('')}</div><div class="upgrade-list">${filtered.map((upgrade) => {
      const status = upgradeUnlocked(upgrade);
      const done = state.purchasedUpgrades.includes(upgrade.id);
      const affordable = state.hash >= upgrade.cost;
      const detail = upgrade.required ? `擁有 ${state.generators[upgrade.generator] || 0}/${upgrade.required} 個節點 · ${formatNumber(upgrade.unlock)} Hash` : `解鎖門檻 ${formatNumber(upgrade.unlock)} Hash`;
      return `<article class="upgrade-card ${status.unlocked ? '' : 'encrypted'}" data-upgrade-card="${upgrade.id}"><div><div class="card-title-row"><span class="card-title">${status.unlocked ? escapeHtml(upgrade.name) : '<span class="lock-label">[ENCRYPTED]</span>'}</span>${done ? '<span class="nav-badge">完成</span>' : ''}</div><p class="card-description">${status.unlocked ? escapeHtml(upgrade.description) : escapeHtml(detail)}</p><div class="card-meta"><span>成本 <strong>${formatNumber(upgrade.cost)} Hash</strong></span></div></div>${done ? '<button class="button small ghost" disabled>已部署</button>' : `<button class="button small cyan" type="button" data-action="buy-upgrade" data-id="${upgrade.id}" ${status.unlocked && affordable ? '' : 'disabled'}>${status.unlocked ? '研究' : '加密中'}</button>`}</article>`;
    }).join('') || '<div class="empty-state">目前沒有符合條件的研究項目。持續擴增本輪算力以解鎖新協定。</div>'}</div>`;
  }
  function renderUpgradePage() {
    return `${pageHeader('RESEARCH // PATCHES', '研究升級', '部署一次性研究，強化手動駭入、節點產量與全域算力。升級在系統格式化後重置。', `<div class="buy-modes">${[1,10,100,'max'].map((m) => `<button class="mode-button ${state.settings.buyMode === m ? 'active' : ''}" type="button" data-action="buy-mode" data-value="${m}">${m === 'max' ? 'MAX' : `×${m}`}</button>`).join('')}</div>`)}${renderUpgrades()}<h2 class="section-label" style="margin-top:22px">生產節點 <span style="color:var(--muted);font-size:9px">GENERATORS</span></h2>${renderGenerators()}`;
  }
  function renderPrestige() {
    const pending = pendingZeroDays();
    const nextNeed = nextZeroDayNeed();
    const ratio = Math.min(100, state.runHash / PRESTIGE_THRESHOLD * 100);
    const canFormat = state.runHash >= PRESTIGE_THRESHOLD && pending > 0;
    const autoUnlocked = talentRank('auto-buyer') > 0;
    const talentCards = TALENTS.map((talent) => {
      const rank = talentRank(talent.id);
      const capped = rank >= talent.max;
      const affordable = state.zeroDays >= talent.cost && !capped;
      return `<article class="talent-card"><h3>${escapeHtml(talent.name)} <span class="card-meta">Lv.${rank}/${talent.max}</span></h3><p>${escapeHtml(talent.description)}</p><div class="talent-foot"><span>成本 ${talent.cost} 0-Day</span><button class="button purple small" type="button" data-action="buy-talent" data-id="${talent.id}" ${affordable ? '' : 'disabled'}>${capped ? '已滿級' : '解鎖 / 升級'}</button></div></article>`;
    }).join('');
    return `${pageHeader('PERSISTENT SYSTEM // ZERO-DAY', '系統格式化', '重置本輪 Hash、節點與普通研究，換取永久漏洞點數與長線增益。')}
      <section class="prestige-hero"><div class="eyebrow" style="color:var(--purple)">HARD DRIVE WIPE // PRESTIGE</div><h2>格式化硬碟，重新啟動網路</h2><p>解鎖條件：本輪累積至少 1M Hash。點數按跨輪累積產出結算，已領取點數不會重複計算。</p><div class="prestige-reward">若現在格式化，可提取 <strong id="prestige-pending" class="num">${formatNumber(pending, 0)}</strong> 個零日漏洞</div><div class="threshold-progress"><span id="prestige-progressbar" style="width:${ratio}%"></span></div><p>本輪進度 <b id="prestige-run-hash" class="num">${formatNumber(state.runHash)}</b> / 1M Hash　·　下一個零日漏洞還需 <b id="prestige-next-need" class="num">${formatNumber(nextNeed)} Hash</b></p><button id="prestige-button" class="button purple full" type="button" data-action="prestige" ${canFormat ? '' : 'disabled'}>⟳　執行系統格式化</button></section>
      <div style="margin-top:20px"><h2 class="section-label">永久天賦樹 <span style="color:var(--muted);font-size:9px">PERMANENT PATCHES</span></h2><p class="page-description">未消耗 Zero-Day 每點提供 +10% 全域產能。購買天賦消耗點數，但不影響歷史已領紀錄。</p><div class="talent-grid">${talentCards}</div></div>
      <section class="settings-group" style="margin-top:16px"><div class="settings-inline"><span>自主部署代理 Auto-Buyer</span><label class="switch"><input id="auto-buyer-toggle" type="checkbox" data-action="toggle-auto" ${state.settings.autoBuyerEnabled ? 'checked' : ''} ${autoUnlocked ? '' : 'disabled'}><span>${autoUnlocked ? (state.settings.autoBuyerEnabled ? '運作中' : '已停用') : '需解鎖天賦'}</span></label></div><p>啟用後依目前購買倍率，在每個遊戲 tick 自動購買已解鎖且可負擔的節點。可隨時關閉。</p></section>`;
  }
  function achievementProgress(achievement) {
    const current = achievement.kind === 'clicks' ? state.stats.totalClicks
      : achievement.kind === 'runHash' ? state.runHash
        : achievement.kind === 'nodes' ? totalGenerators() : state.stats.totalPrestiges;
    return `${formatNumber(Math.min(current, achievement.value), 0)} / ${formatNumber(achievement.value, 0)}`;
  }
  function renderAchievements() {
    const unlocked = state.achievements.length;
    return `${pageHeader('MILESTONES // ACHIEVEMENTS', '里程碑', `完成里程碑解鎖永久全域產能加成。每項成就 +2%，目前已解鎖 ${unlocked}/${ACHIEVEMENTS.length}。`)}<div class="achievement-list">${ACHIEVEMENTS.map((achievement) => {
      const done = state.achievements.includes(achievement.id);
      return `<article class="achievement-card ${done ? '' : 'locked'}"><div class="achievement-icon">${done ? '◇' : '·'}</div><div><h3>${escapeHtml(achievement.name)}</h3><p>${escapeHtml(achievement.description)}　${done ? '已完成' : achievementProgress(achievement)}</p></div><span class="reward">+2%</span></article>`;
    }).join('')}</div>`;
  }
  function renderStats() {
    const stats = [
      ['遊玩時間', 'playtime', formatDuration(state.stats.totalPlaySeconds)],
      ['總手動駭入次數', 'clicks', formatNumber(state.stats.totalClicks, 0)],
      ['本輪最高 Hash/s', 'best-hps', `${formatNumber(state.stats.bestRunHashPerSecond)} /s`],
      ['本輪累積 Hash', 'run-hash', formatNumber(state.runHash)],
      ['歷史總 Hash', 'lifetime-hash', formatNumber(state.lifetimeHash)],
      ['系統格式化次數', 'prestiges', formatNumber(state.stats.totalPrestiges, 0)],
      ['已部署節點', 'nodes', formatNumber(totalGenerators(), 0)],
      ['零日漏洞已領取', 'claimed', formatNumber(state.totalZeroDaysClaimed, 0)],
    ];
    return `${pageHeader('NETWORK TELEMETRY // STATISTICS', '統計資料', '跨輪追蹤網路運作狀況與核心里程碑。')}
      <div class="stats-grid">${stats.map(([label, key, value]) => `<div class="stat-tile"><span>${label}</span><strong class="num" data-stat="${key}">${value}</strong></div>`).join('')}</div>
      <div class="notice-box" style="margin-top:13px">跨輪總 Hash 記錄所有手動駭入與節點生產；消費 Hash、格式化與起始資金不會增加此統計。歷史零日漏洞領取數只增不減，用來防止重複領取。</div>`;
  }
  function renderSettings() {
    return `${pageHeader('LOCAL CONFIGURATION // SAVE DATA', '系統設定', '所有進度儲存在此瀏覽器本機，不會上傳至任何伺服器。')}
      <section class="settings-group"><h3>存檔管理</h3><p>存檔版本 ${SAVE_VERSION} · 自動存檔每 15 秒執行，也會在分頁隱藏或離開時儲存。</p><div class="settings-actions"><button class="button" type="button" data-action="save-now">▣　立即存檔</button><button class="button cyan" type="button" data-action="export-save">⇧　匯出 Base64</button></div><textarea class="import-area" id="save-transfer" spellcheck="false" placeholder="匯出的存檔字串會顯示於此；也可貼上存檔字串後匯入。"></textarea><div class="settings-actions"><button class="button cyan" type="button" data-action="copy-save">複製存檔字串</button><button class="button ghost" type="button" data-action="import-save">匯入並套用</button></div></section>
      <section class="settings-group"><h3>音訊設定</h3><div class="settings-inline"><span>合成音效</span><label class="switch"><input type="checkbox" data-action="toggle-mute" ${state.settings.muted ? '' : 'checked'}><span>${state.settings.muted ? '靜音' : '已啟用'}</span></label></div><div class="settings-inline"><span>主音量</span><label class="switch"><input type="range" min="0" max="100" value="${Math.round(state.settings.volume * 100)}" data-action="set-volume"><b>${Math.round(state.settings.volume * 100)}%</b></label></div><p>首次操作後才會啟動 Web Audio。所有音效由程式即時合成，不載入音訊檔。</p></section>
      <section class="settings-group"><h3>存檔與遊戲資料</h3><p>硬重置會清除此遊戲的本機進度且無法復原。執行前將要求兩次確認。</p><button class="button danger" type="button" data-action="hard-reset">⚠　完全重置遊戲</button></section>
      <div class="settings-inline"><span>CyberNet Idle · Native Build</span><button class="version-tap" type="button" data-action="version-tap" title="連點五次開啟除錯面板">VERSION 1.0.0</button></div>`;
  }
  function renderQuickPanel() {
    const panel = $('#quick-panel');
    if (activeTab !== 'main') {
      const hps = hashPerSecond();
      panel.innerHTML = `<h2 class="section-label">網路總覽</h2><div class="quick-node"><div><strong>自動 Hash/s</strong><small>全域倍率 ×${formatNumber(globalMultiplier())}</small></div><span class="owned">${formatNumber(hps)}</span></div><div class="quick-node"><div><strong>零日漏洞</strong><small>未消耗點數</small></div><span class="owned" style="color:var(--purple)">${formatNumber(state.zeroDays, 0)}</span></div><div class="quick-node"><div><strong>解鎖成就</strong><small>+${state.achievements.length * 2}% 全域加成</small></div><span class="owned">${state.achievements.length}/${ACHIEVEMENTS.length}</span></div><button class="quick-link" type="button" data-tab="stats">檢視完整統計　→</button>`;
      return;
    }
    const selected = GENERATORS.filter((generator) => state.generators[generator.id] > 0).sort((a, b) => b.production - a.production).slice(0, 4);
    panel.innerHTML = `<h2 class="section-label">節點網路 <span style="color:var(--muted);font-size:9px">ASSETS</span></h2>${selected.length ? selected.map((generator) => `<div class="quick-node" data-quick-generator="${generator.id}"><div><strong>${escapeHtml(generator.name)}</strong><small>+${formatNumber(generator.production * nodeMultiplier(generator.id))} Hash/s 每個</small></div><span class="owned">×${formatNumber(state.generators[generator.id], 0)}</span></div>`).join('') : `<div class="quick-empty">網路尚未部署節點。點擊核心終端機累積 Hash 開始建置。</div>`}<button class="quick-link" type="button" data-tab="upgrades">管理節點與研究　→</button>`;
  }
  function visibilitySignature() {
    const visibleNodes = visibleGenerators().map((generator) => `${generator.id}:${state.runHash >= generator.unlock}:${state.generators[generator.id] > 0}`).join(',');
    const visiblePatches = UPGRADES.filter((upgrade) => upgradeUnlocked(upgrade).visible).map((upgrade) => `${upgrade.id}:${upgradeUnlocked(upgrade).unlocked}`).join(',');
    return `${visibleNodes}|${visiblePatches}`;
  }
  function refreshLiveView() {
    renderHud();
    const clickValue = $('#main-click-gain'); if (clickValue) clickValue.textContent = `+${formatNumber(clickPower())} Hash`;
    const mainHps = $('#main-hps'); if (mainHps) mainHps.textContent = `${formatNumber(hashPerSecond())} Hash/s`;
    const runValue = $('#main-run-hash'); if (runValue) runValue.textContent = formatNumber(state.runHash);
    const globalValue = $('#main-global-multiplier'); if (globalValue) globalValue.textContent = `×${formatNumber(globalMultiplier())}`;
    const bestValue = $('#main-best-hps'); if (bestValue) bestValue.textContent = formatNumber(state.stats.bestRunHashPerSecond);
    $$('[data-main-generator], [data-quick-generator]').forEach((node) => {
      const id = node.dataset.mainGenerator || node.dataset.quickGenerator;
      const count = $('.owned', node);
      if (count) count.textContent = `×${formatNumber(state.generators[id] || 0, 0)}`;
    });

    $$('[data-generator-card]').forEach((card) => {
      const id = card.dataset.generatorCard;
      const generator = GENERATORS.find((item) => item.id === id);
      if (!generator) return;
      const unlocked = state.runHash >= generator.unlock;
      const offer = quote(id);
      const button = $('.generator-buy', card);
      const owned = $('.generator-owned', card);
      const totalCost = $('.generator-total-cost', card);
      const nextCost = $('.generator-next-cost', card);
      if (owned) owned.textContent = formatNumber(state.generators[id] || 0, 0);
      if (totalCost) totalCost.textContent = `${offer.quantity ? formatNumber(offer.cost) : '—'} Hash`;
      if (nextCost) nextCost.textContent = formatNumber(offer.nextCost);
      if (button) {
        button.disabled = !unlocked || offer.quantity <= 0 || offer.cost > state.hash;
        button.textContent = state.settings.buyMode === 'max' ? `購買 ×${formatNumber(offer.quantity, 0)}` : `購買 ×${state.settings.buyMode}`;
        button.classList.toggle('ghost', button.disabled);
      }
    });
    $$('[data-upgrade-card]').forEach((card) => {
      const upgrade = UPGRADES.find((item) => item.id === card.dataset.upgradeCard);
      const button = $('[data-action="buy-upgrade"]', card);
      if (!upgrade || !button) return;
      const ready = upgradeUnlocked(upgrade, false).unlocked;
      button.disabled = !ready || state.hash < upgrade.cost;
      button.textContent = ready ? '研究' : '加密中';
    });
    const pending = pendingZeroDays();
    const pendingNode = $('#prestige-pending'); if (pendingNode) pendingNode.textContent = formatNumber(pending, 0);
    const nextNeedNode = $('#prestige-next-need'); if (nextNeedNode) nextNeedNode.textContent = `${formatNumber(nextZeroDayNeed())} Hash`;
    const runNode = $('#prestige-run-hash'); if (runNode) runNode.textContent = formatNumber(state.runHash);
    const progressNode = $('#prestige-progressbar'); if (progressNode) progressNode.style.width = `${Math.min(100, state.runHash / PRESTIGE_THRESHOLD * 100)}%`;
    const formatButton = $('#prestige-button'); if (formatButton) formatButton.disabled = state.runHash < PRESTIGE_THRESHOLD || pending <= 0;
    const autoToggle = $('#auto-buyer-toggle'); if (autoToggle) autoToggle.checked = state.settings.autoBuyerEnabled;
    const statValues = {
      playtime: formatDuration(state.stats.totalPlaySeconds), clicks: formatNumber(state.stats.totalClicks, 0),
      'best-hps': `${formatNumber(state.stats.bestRunHashPerSecond)} /s`, 'run-hash': formatNumber(state.runHash),
      'lifetime-hash': formatNumber(state.lifetimeHash), prestiges: formatNumber(state.stats.totalPrestiges, 0),
      nodes: formatNumber(totalGenerators(), 0), claimed: formatNumber(state.totalZeroDaysClaimed, 0),
    };
    for (const [key, value] of Object.entries(statValues)) {
      const node = $(`[data-stat="${key}"]`); if (node) node.textContent = value;
    }
    const unlockedUpgrades = UPGRADES.filter((upgrade) => upgradeUnlocked(upgrade).visible && !state.purchasedUpgrades.includes(upgrade.id)).length;
    $('#upgrade-badge').textContent = String(unlockedUpgrades);
    $('#upgrade-badge').classList.toggle('hidden', unlockedUpgrades === 0);
    $('#prestige-badge').classList.toggle('hidden', !(state.runHash >= PRESTIGE_THRESHOLD && pending > 0));
  }

  function render() {
    const panel = $('#main-panel');
    if (!panel) return;
    if (activeTab === 'main') renderMain();
    else if (activeTab === 'upgrades') panel.innerHTML = renderUpgradePage();
    else if (activeTab === 'prestige') panel.innerHTML = renderPrestige();
    else if (activeTab === 'achievements') panel.innerHTML = renderAchievements();
    else if (activeTab === 'stats') panel.innerHTML = renderStats();
    else if (activeTab === 'settings') panel.innerHTML = renderSettings();
    renderQuickPanel();
    $$('.nav-button').forEach((button) => button.classList.toggle('active', button.dataset.tab === activeTab));
    const unlockedUpgrades = UPGRADES.filter((upgrade) => upgradeUnlocked(upgrade).visible && !state.purchasedUpgrades.includes(upgrade.id)).length;
    $('#upgrade-badge').textContent = String(unlockedUpgrades);
    $('#upgrade-badge').classList.toggle('hidden', unlockedUpgrades === 0);
    const canPrestige = state.runHash >= PRESTIGE_THRESHOLD && pendingZeroDays() > 0;
    $('#prestige-badge').classList.toggle('hidden', !canPrestige);
    renderHud();
    renderDebugDrawer();
    lastVisibilitySignature = visibilitySignature();
  }
  function renderHud() {
    const hps = hashPerSecond();
    const passivePct = Math.max(0, state.zeroDays) * 10;
    $('#hud-hash').textContent = formatNumber(state.hash);
    $('#hud-hps').textContent = `+${formatNumber(hps)} Hash/s`;
    $('#hud-zero').textContent = formatNumber(state.zeroDays, 0);
    $('#hud-passive').textContent = `+${formatNumber(passivePct)}%`;
    $('#side-hps').textContent = `${formatNumber(hps)}/s`;
    $('#side-run-hash').textContent = formatNumber(state.runHash);
    $('#side-generators').textContent = formatNumber(totalGenerators(), 0);
    $('#prestige-progress').style.width = `${Math.min(100, state.runHash / PRESTIGE_THRESHOLD * 100)}%`;
    $('#side-progress-label').textContent = state.runHash >= PRESTIGE_THRESHOLD
      ? `可提取 ${formatNumber(pendingZeroDays(), 0)} 個 Zero-Day`
      : `格式化門檻 ${formatNumber(PRESTIGE_THRESHOLD)} Hash`;
    $('#mute-button').textContent = state.settings.muted ? '♫̸' : '♫';
    $('#mute-button').title = state.settings.muted ? '開啟音效' : '切換靜音';
    $('#volume-slider').value = String(Math.round(state.settings.volume * 100));
    $('#volume-value').textContent = `${Math.round(state.settings.volume * 100)}%`;
  }
  function renderDebugDrawer() {
    let drawer = $('#debug-drawer');
    if (!debugOpen) { drawer?.remove(); return; }
    if (!drawer) {
      drawer = document.createElement('aside');
      drawer.id = 'debug-drawer';
      drawer.className = 'debug-drawer';
      document.body.append(drawer);
    }
    drawer.innerHTML = `<h3>◈ 開發者除錯面板 <button class="modal-close" type="button" data-action="debug-close" style="float:right">×</button></h3><div class="settings-inline"><span>時間倍率</span><div class="debug-row">${[1,10,100].map((n) => `<button class="button ${state.settings.timeMultiplier === n ? 'cyan' : 'ghost'}" data-action="time-multiplier" data-value="${n}">×${n}</button>`).join('')}</div></div><div class="debug-row"><button class="button" data-action="debug-hash" data-value="1000">+1K Hash</button><button class="button" data-action="debug-hash" data-value="1000000">+1M Hash</button><button class="button" data-action="debug-hash" data-value="1000000000">+1B Hash</button></div><div class="debug-row"><button class="button cyan" data-action="debug-offline">模擬離線 12 小時</button><button class="button ghost" data-action="debug-sounds">測試所有音效</button></div>`;
  }

  // Initial local log and achievement reconciliation.
  log('CyberNet Idle 核心已啟動。所有運算僅在本機執行。');
  log('Web Audio 合成器待命；首次互動後喚醒音訊核心。', 'info');
  unlockAchievements();
  render();
  if (startupOfflineReport) window.setTimeout(() => showOfflineReport(startupOfflineReport), 180);
  autoSaveInterval = window.setInterval(() => saveGame(false), 15000);
  window.setInterval(() => onTick(Date.now()), 100);
  window.addEventListener('beforeunload', () => saveGame(false));
  document.addEventListener('visibilitychange', () => {
    soundManager.visibilityChanged();
    if (document.visibilityState === 'hidden') saveGame(false);
  });

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('[data-action], [data-tab]') : null;
    if (!target) {
      if ($('#modal-root .modal-backdrop') && event.target.matches?.('[data-modal-backdrop]')) closeModal();
      return;
    }
    if (target.dataset.tab) { event.preventDefault(); setTab(target.dataset.tab); return; }
    if (target.matches('input[type="checkbox"], input[type="range"]')) return;
    const action = target.dataset.action;
    if (action !== 'hack' && action !== 'toggle-mute' && action !== 'set-volume') soundManager.wake();
    if (action === 'hack') tapHack(target);
    else if (action === 'buy-generator') {
      if (!buyGenerator(target.dataset.id)) { soundManager.error(); toast('Hash 不足或節點尚未解鎖', '持續累積算力後即可部署。', 'warn'); }
    } else if (action === 'buy-upgrade') {
      if (!buyUpgrade(target.dataset.id)) soundManager.error();
    } else if (action === 'buy-talent') {
      if (!buyTalent(target.dataset.id)) soundManager.error();
    } else if (action === 'prestige') {
      showModal('確認系統格式化', `此操作會清除本輪 ${formatNumber(state.hash)} Hash、${formatNumber(totalGenerators(), 0)} 個節點與普通研究。永久天賦、成就、歷史統計與跨輪 Hash 會保留。<br><br>本次預計取得 <b style="color:var(--purple)">${formatNumber(pendingZeroDays(), 0)} 個 Zero-Day</b>。`, {
        tone: 'purple',
        actions: '<button class="button ghost" data-action="close-modal">取消</button><button class="button purple" data-action="confirm-prestige">確認格式化</button>',
      });
    } else if (action === 'confirm-prestige') { closeModal(); prestige(); }
    else if (action === 'buy-mode') setBuyMode(target.dataset.value === 'max' ? 'max' : Number(target.dataset.value));
    else if (action === 'upgrade-filter') { upgradeFilter = target.dataset.value; soundManager.uiSwitch(); render(); }
    else if (action === 'toggle-auto') setAutoBuyer(target.checked);
    else if (action === 'mute') {
      state.settings.muted = !state.settings.muted; soundManager.setMuted(state.settings.muted); saveGame(false); render();
    } else if (action === 'toggle-mute') {
      state.settings.muted = !target.checked; soundManager.setMuted(state.settings.muted); saveGame(false); render();
    } else if (action === 'save-now') saveGame(true);
    else if (action === 'export-save') {
      $('#save-transfer').value = encodeSave();
      $('#save-transfer').focus(); $('#save-transfer').select();
      toast('存檔已匯出', 'Base64 字串已填入文字框，請複製保存。');
    } else if (action === 'copy-save') {
      const area = $('#save-transfer');
      if (!area.value.trim()) area.value = encodeSave();
      area.focus(); area.select();
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(area.value).then(() => toast('已複製', '存檔字串已複製到剪貼簿。')).catch(() => {
          const copied = document.execCommand?.('copy');
          toast(copied ? '已複製' : '請手動複製', copied ? '存檔字串已複製到剪貼簿。' : '已選取存檔字串，按 Ctrl+C 複製。', copied ? '' : 'warn');
        });
      } else {
        const copied = document.execCommand?.('copy');
        toast(copied ? '已複製' : '請手動複製', copied ? '存檔字串已複製到剪貼簿。' : '已選取存檔字串，按 Ctrl+C 複製。', copied ? '' : 'warn');
      }
    } else if (action === 'import-save') {
      try {
        const imported = decodeSave($('#save-transfer').value);
        if (!window.confirm('匯入存檔會覆蓋目前進度，確定繼續？')) return;
        state = imported; lastTickTime = Date.now(); saveGame(false); log('已匯入並套用有效的版本化存檔。', 'info'); toast('匯入完成', '存檔內容已驗證並套用。'); render();
      } catch (error) { soundManager.error(); toast('存檔匯入失敗', error.message || 'Base64 格式無效。', 'warn'); }
    } else if (action === 'hard-reset') {
      const first = window.confirm('完全重置會永久刪除本機遊戲進度。確定要繼續？');
      if (first && window.confirm('最後確認：真的要清除所有 Hash、天賦、成就與統計嗎？此操作無法復原。')) {
        localStorage.removeItem(SAVE_KEY); state = freshState(); logEntries = []; log('本機存檔已完全重置。'); render(); saveGame(false); toast('系統已重置', '新一輪網路已就緒。');
      }
    } else if (action === 'close-modal') closeModal();
    else if (action === 'version-tap') {
      versionTaps += 1; window.clearTimeout(versionTapTimer);
      versionTapTimer = window.setTimeout(() => { versionTaps = 0; }, 1800);
      if (versionTaps >= 5) { versionTaps = 0; debugOpen = !debugOpen; soundManager.uiSwitch(); renderDebugDrawer(); toast('開發者模式', debugOpen ? '除錯抽屜已開啟。' : '除錯抽屜已關閉。', 'purple'); }
    } else if (action === 'debug-close') { debugOpen = false; renderDebugDrawer(); }
    else if (action === 'time-multiplier') { state.settings.timeMultiplier = Number(target.dataset.value); saveGame(false); renderDebugDrawer(); }
    else if (action === 'debug-hash') { const gain = Number(target.dataset.value); addHash(gain); log(`除錯工具注入 +${formatNumber(gain)} Hash`, 'warn'); render(); }
    else if (action === 'debug-offline') doOfflineSimulation();
    else if (action === 'debug-sounds') { soundManager.wake(); soundManager.all(); toast('音效測試', '已播放全部程式合成音效。'); }
  });
  $('#mute-button').addEventListener('click', () => {
    soundManager.wake(); state.settings.muted = !state.settings.muted;
    soundManager.setMuted(state.settings.muted); saveGame(false); renderHud();
  });
  $('#volume-slider').addEventListener('input', (event) => {
    state.settings.volume = Math.min(1, Math.max(0, Number(event.target.value) / 100));
    soundManager.setVolume(state.settings.volume); $('#volume-value').textContent = `${Math.round(state.settings.volume * 100)}%`;
  });
  $('#volume-slider').addEventListener('change', () => { saveGame(false); render(); });
  document.addEventListener('input', (event) => {
    if (event.target.matches('[data-action="set-volume"]')) {
      state.settings.volume = Math.min(1, Math.max(0, Number(event.target.value) / 100));
      soundManager.setVolume(state.settings.volume);
      const value = event.target.parentElement.querySelector('b'); if (value) value.textContent = `${Math.round(state.settings.volume * 100)}%`;
      $('#volume-slider').value = String(Math.round(state.settings.volume * 100)); $('#volume-value').textContent = `${Math.round(state.settings.volume * 100)}%`;
    }
  });
  document.addEventListener('change', (event) => {
    if (event.target.matches('[data-action="set-volume"]')) saveGame(false);
    if (event.target.matches('[data-action="toggle-mute"]')) {
      state.settings.muted = !event.target.checked; soundManager.setMuted(state.settings.muted); saveGame(false); render();
    }
    if (event.target.matches('[data-action="toggle-auto"]')) setAutoBuyer(event.target.checked);
  });
  document.addEventListener('keydown', (event) => {
    if (event.code !== 'Space' || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || target.matches('input,textarea,select,button,a'))) return;
    event.preventDefault();
    tapHack($('#hack-button'));
  });
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'd') {
      event.preventDefault(); debugOpen = !debugOpen; renderDebugDrawer();
      toast('開發者模式', debugOpen ? '除錯抽屜已開啟。' : '除錯抽屜已關閉。', 'purple');
    }
  });

  function verifyCoreFormulas() {
    const purchaseChecks = [15, 100, 1000, 1000000].map((funds) => {
      const quantity = maxAffordable('script-kiddie', 0, funds);
      return quantity === 0 || (batchCost('script-kiddie', 0, quantity) <= funds && batchCost('script-kiddie', 0, quantity + 1) > funds);
    });
    const oneUnitCost = batchCost('script-kiddie', 0, 1) === 15;
    const noDuplicateClaim = Math.max(0, totalPotential(1e6) - 1) === 0;
    const offlineGain = clamp(hashPerSecond() * OFFLINE_CAP * offlineEfficiency());
    const finiteOffline = Number.isFinite(offlineGain) && offlineGain >= 0;
    const passed = oneUnitCost && noDuplicateClaim && finiteOffline && purchaseChecks.every(Boolean);
    return { passed, oneUnitCost, noDuplicateClaim, finiteOffline, purchaseChecks };
  }

  // Small pure-logic safety checks are available to developers from DevTools.
  window.CyberNetIdle = Object.freeze({
    formatNumber,
    batchCost,
    maxAffordable,
    totalPotential,
    pendingZeroDays,
    calculateOffline: (seconds) => clamp(hashPerSecond() * Math.min(OFFLINE_CAP, Math.max(0, seconds)) * offlineEfficiency()),
    verifyCoreFormulas,
    getState: () => JSON.parse(JSON.stringify(state)),
  });
})();
