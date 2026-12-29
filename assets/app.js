(function () {
  'use strict';

  var win = window;
  var doc = document;

  var requestFrame = win.requestAnimationFrame
    ? function (fn) { return win.requestAnimationFrame(fn); }
    : function (fn) { return win.setTimeout(function () { fn(nowMs()); }, 16); };
  var cancelFrame = win.cancelAnimationFrame
    ? function (id) { win.cancelAnimationFrame(id); }
    : function (id) { win.clearTimeout(id); };

  var COLORS = {
    paper: '#F4EFE4',
    ink: '#163B40',
    red: '#FF5A45',
    blue: '#2F6BFF',
    yellow: '#FFD447',
    mint: '#72D6C9'
  };

  var BALL_PALETTE = [
    { main: COLORS.red, ink: COLORS.paper },
    { main: COLORS.blue, ink: COLORS.paper },
    { main: COLORS.yellow, ink: COLORS.ink },
    { main: COLORS.mint, ink: COLORS.ink },
    { main: COLORS.paper, ink: COLORS.ink }
  ];

  var CONFETTI_COLORS = [COLORS.red, COLORS.blue, COLORS.yellow, COLORS.mint, COLORS.paper];
  var DEFAULT_GREETING = '恭喜中奖，把这份好运带进新的一年。';

  var dom = {};
  var defaultCopy = {};

  var phase = 'idle';
  var mode = 'tier';
  var observedDefaultMode = null;
  var currentPrizeId = null;
  var renderedPrizeSignature = null;
  var renderedPrizeId = null;

  var dataDirty = false;
  var closeLockUntil = 0;
  var modalOpenedAt = 0;
  var spaceNeedRelease = false;
  var keysDown = { Space: false };

  var spinStartedAt = 0;
  var spinUiTimer = 0;
  var lastSpinTenths = -1;
  var spinStatusStage = 0;

  var slowStartedAt = 0;
  var slowDuration = 2400;

  var currentRound = null;
  var winnerBallIds = {};
  var revealIndex = 0;
  var revealNameTimer = 0;
  var phaseTimers = {};
  var dialSpinTimer = 0;

  var trackAnimation = null;
  var trackRunId = 0;

  var rHoldTimer = 0;

  var rafId = 0;
  var lastFrameTs = 0;
  var currentViewAdmin = null;

  var balls = [];
  var ballCtx = null;
  var BALL_WIDTH = 960;
  var BALL_HEIGHT = 640;

  var audioCtx = null;
  var masterGain = null;
  var noiseBuffer = null;
  var spinHumOsc = null;
  var spinHumGain = null;
  var spinFilter = null;
  var spinTickTimer = 0;
  var heartbeatTimer = 0;
  var lastSoundEnabled = null;

  var confettiCtx = null;
  var confettiPieces = [];
  var confettiW = 0;
  var confettiH = 0;
  var confettiStart = 0;
  var confettiDuration = 0;
  var confettiGrand = false;
  var confettiWaveTwo = false;

  function $(id) {
    return doc.getElementById(id);
  }

  function nowMs() {
    if (win.performance && typeof win.performance.now === 'function') {
      return win.performance.now();
    }
    return Date.now();
  }

  function toNumber(value, fallback) {
    var n = Number(value);
    return isFinite(n) ? n : fallback;
  }

  function toInt(value, fallback) {
    return Math.floor(toNumber(value, fallback));
  }

  function clamp(value, min, max) {
    if (value < min) { return min; }
    if (value > max) { return max; }
    return value;
  }

  function pad2(value) {
    var n = toInt(value, 0);
    var text = String(Math.max(0, n));
    return text.length < 2 ? '0' + text : text;
  }

  function clearNode(node) {
    if (!node) { return; }
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function setText(node, text) {
    if (node) { node.textContent = text == null ? '' : String(text); }
  }

  function valueOrDefault(value, fallback) {
    if (value == null || String(value).replace(/\s/g, '') === '') {
      return fallback;
    }
    return String(value);
  }

  function layoutForCount(count) {
    if (count <= 3) { return 'row'; }
    if (count <= 6) { return 'grid'; }
    return 'cols';
  }

  function hashString(text) {
    var str = String(text == null ? '' : text);
    var hash = 2166136261;
    var i;
    for (i = 0; i < str.length; i += 1) {
      hash ^= str.charCodeAt(i);
      hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
    }
    return hash >>> 0;
  }

  function showToast(text, kind) {
    var wrap = $('toast-wrap');
    if (!wrap) { return; }

    var toast = doc.createElement('div');
    toast.className = 'toast';
    if (kind === 'ok') { toast.classList.add('toast-ok'); }
    if (kind === 'error') { toast.classList.add('toast-error'); }
    toast.textContent = text == null ? '' : String(text);
    wrap.appendChild(toast);

    win.setTimeout(function () {
      toast.classList.add('is-leaving');
      win.setTimeout(function () {
        if (toast.parentNode) { toast.parentNode.removeChild(toast); }
      }, 300);
    }, 2600);
  }

  if (!win.UI) { win.UI = {}; }
  win.UI.toast = showToast;

  function cacheDom() {
    dom.stageView = $('stage-view');
    dom.confettiCanvas = $('confetti-canvas');

    dom.soundToggle = $('sound-toggle');
    dom.soundOnIcon = $('sound-on-icon');
    dom.soundOffIcon = $('sound-off-icon');
    dom.winnerListButton = $('winner-list-button');
    dom.winnerCountBadge = $('winner-count-badge');
    dom.fullscreenButton = $('fullscreen-button');
    dom.fullscreenOpenIcon = $('fullscreen-open-icon');
    dom.fullscreenCloseIcon = $('fullscreen-close-icon');

    dom.stageTitle = $('stage-title');
    dom.stageSubtitle = $('stage-subtitle');
    dom.stageIdleMessage = $('stage-idle-message');
    dom.endingMessage = $('ending-message');

    dom.gumballMachine = $('gumball-machine');
    dom.ballCanvas = $('ball-canvas');
    dom.machineStatusText = $('machine-status-text');
    dom.drawTimer = $('draw-timer');
    dom.winnerSpotlight = $('winner-spotlight');
    dom.revealLayer = $('reveal-layer');
    dom.revealKicker = $('reveal-kicker');
    dom.revealGrid = $('reveal-grid');

    dom.chuteTrack = $('chute-track');
    dom.trackBall = $('track-ball');
    dom.winnerExit = $('winner-exit');

    dom.chargeProgress = $('charge-progress');
    dom.drawButton = $('draw-button');
    dom.drawPlayIcon = $('draw-play-icon');
    dom.drawStopIcon = $('draw-stop-icon');
    dom.drawButtonLabel = $('draw-button-label');
    dom.stageRoundLabel = $('stage-round-label');
    dom.baseRoundSize = $('base-round-size');

    dom.prizeModeLabel = $('prize-mode-label');
    dom.prizePrev = $('prize-prev');
    dom.prizeNext = $('prize-next');
    dom.prizeWheel = $('prize-wheel');
    dom.prizeDialOptions = $('prize-dial-options');
    dom.currentPrizeIndex = $('current-prize-index');
    dom.currentPrizeCard = $('current-prize-card');
    dom.currentPrizeLevel = $('current-prize-level');
    dom.currentPrizeName = $('current-prize-name');
    dom.currentPrizeDescription = $('current-prize-description');
    dom.currentPrizeImage = $('current-prize-image');
    dom.currentPrizePlaceholder = $('current-prize-placeholder');
    dom.prizeRemaining = $('prize-remaining');
    dom.prizeRoundSize = $('prize-round-size');
    dom.eligibleCount = $('eligible-count');

    dom.winnerModal = $('winner-modal');
    dom.winnerModalTitle = $('winner-modal-title');
    dom.winnerPrizeLevel = $('winner-prize-level');
    dom.winnerPrizeName = $('winner-prize-name');
    dom.winnerPrizeDescription = $('winner-prize-description');
    dom.winnerPrizeImage = $('winner-prize-image');
    dom.winnerPrizePlaceholder = $('winner-prize-placeholder');
    dom.winnerCards = $('winner-cards');
    dom.winnerGreeting = $('winner-greeting');
    dom.winnerRoundMeta = $('winner-round-meta');
    dom.winnerCardTemplate = $('winner-card-template');
    dom.winnerNext = $('winner-next');
    dom.winnerModalClose = $('winner-modal-close');
    dom.winnerModalBackdrop = $('winner-modal-backdrop');

    dom.stageTicket = $('stage-ticket');
    dom.stageTicketPrize = $('stage-ticket-prize');
    dom.stageTicketName = $('stage-ticket-name');

    dom.winnerDrawer = $('winner-drawer');
    dom.winnerDrawerBackdrop = $('winner-drawer-backdrop');
    dom.winnerDrawerClose = $('winner-drawer-close');
    dom.winnerDrawerCount = $('winner-drawer-count');
    dom.winnerList = $('winner-list');
    dom.winnerDrawerEmpty = $('winner-drawer-empty');

    dom.emptyModal = $('empty-modal');
    dom.emptyClose = $('empty-close');
    dom.emptyModalBackdrop = $('empty-modal-backdrop');
    dom.emptyGoImport = $('empty-go-import');
    dom.emptyModalTitle = $('empty-modal-title');
    dom.emptyModalDescription = $('empty-modal-description');
  }

  function captureDefaultCopy() {
    defaultCopy = {
      title: dom.stageTitle.textContent,
      subtitle: dom.stageSubtitle.textContent,
      idleMessage: dom.stageIdleMessage.textContent,
      endingMessage: dom.endingMessage.textContent
    };
  }

  function getState() {
    if (!win.Store || typeof win.Store.getState !== 'function') {
      return { settings: {}, employees: [], prizes: [], winners: [], congrats: {} };
    }
    return win.Store.getState() || {};
  }

  function getSettings() {
    return getState().settings || {};
  }

  function isSoundEnabled() {
    return getSettings().sound !== false;
  }

  function orderedPrizes() {
    if (!win.Store || typeof win.Store.orderedPrizes !== 'function') { return []; }
    var list = win.Store.orderedPrizes();
    return list || [];
  }

  function prizeRemaining(prize) {
    if (!prize || !win.Store || typeof win.Store.prizeRemaining !== 'function') { return 0; }
    return Math.max(0, toNumber(win.Store.prizeRemaining(prize), 0));
  }

  function eligibleCount() {
    if (!win.Store || typeof win.Store.eligibleCount !== 'function') { return 0; }
    return Math.max(0, toInt(win.Store.eligibleCount(), 0));
  }

  function findPrize(list, id) {
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i] && list[i].id === id) { return list[i]; }
    }
    return null;
  }

  function totalPrizeRemaining(list) {
    var total = 0;
    var i;
    for (i = 0; i < list.length; i += 1) {
      total += prizeRemaining(list[i]);
    }
    return total;
  }

  function allPrizesExhausted(list) {
    return list.length > 0 && totalPrizeRemaining(list) <= 0;
  }

  function employeeIsActive(employee) {
    if (!employee) { return false; }
    return employee.active !== false &&
      employee.active !== 0 &&
      employee.active !== '0' &&
      employee.active !== '';
  }

  function activeEmployeeCount(state) {
    var employees = state.employees || [];
    var count = 0;
    var i;
    for (i = 0; i < employees.length; i += 1) {
      if (employeeIsActive(employees[i])) { count += 1; }
    }
    return count;
  }

  function prizeColor(prize) {
    var text = String((prize && (prize.level || prize.name)) || '');
    if (text.indexOf('特') >= 0) { return BALL_PALETTE[0]; }
    if (text.indexOf('一') >= 0) { return BALL_PALETTE[2]; }
    if (text.indexOf('二') >= 0) { return BALL_PALETTE[3]; }
    if (text.indexOf('三') >= 0) { return BALL_PALETTE[1]; }
    return BALL_PALETTE[hashString(text) % BALL_PALETTE.length];
  }

  function isAdminView() {
    var bodyView = doc.body ? doc.body.getAttribute('data-view') : '';
    var hash = win.location.hash || '';
    if (bodyView === 'admin') { return true; }
    return hash === '#/admin' ||
      hash.indexOf('#/admin?') === 0 ||
      hash.indexOf('#/admin/') === 0;
  }

  function isTypingTarget(target) {
    if (!target) { return false; }
    var tag = (target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') { return true; }
    if (target.isContentEditable) { return true; }
    return false;
  }

  function isOverlayOpen() {
    return !dom.winnerModal.hidden || !dom.winnerDrawer.hidden || !dom.emptyModal.hidden;
  }

  function openLayer(node) {
    if (!node) { return; }
    node.hidden = false;
    node.setAttribute('aria-hidden', 'false');
    if (node.offsetWidth) {
      void node.offsetWidth;
    }
    requestFrame(function () {
      if (!node.hidden) { node.classList.add('is-open'); }
    });
  }

  function closeLayer(node) {
    if (!node) { return; }
    node.classList.remove('is-open');
    node.hidden = true;
    node.setAttribute('aria-hidden', 'true');
  }

  /* ---------------- WebAudio ---------------- */

  function audioUnlock() {
    if (!isSoundEnabled()) { return; }
    var AudioCtor = win.AudioContext || win.webkitAudioContext;
    if (!AudioCtor) { return; }

    if (!audioCtx) {
      try {
        audioCtx = new AudioCtor();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.12;

        var compressor = audioCtx.createDynamicsCompressor();
        compressor.threshold.value = -18;
        compressor.knee.value = 12;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.004;
        compressor.release.value = 0.22;

        masterGain.connect(compressor);
        compressor.connect(audioCtx.destination);
      } catch (err) {
        audioCtx = null;
        masterGain = null;
        return;
      }
    }

    if (audioCtx.state === 'suspended') {
      try {
        var resumeResult = audioCtx.resume();
        if (resumeResult && typeof resumeResult.catch === 'function') {
          resumeResult.catch(function () {});
        }
      } catch (resumeErr) {}
    }
  }

  function audioReady() {
    return !!(audioCtx && masterGain && isSoundEnabled());
  }

  function audioSetEnabled(enabled) {
    if (!audioCtx || !masterGain) { return; }
    try {
      var target = enabled ? 0.12 : 0.0001;
      masterGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.025);
    } catch (err) {}
    if (!enabled) {
      audioStopSpin();
      audioStopHeartbeat();
    }
  }

  function audioTone(fromFrequency, toFrequency, duration, type, peak, delay) {
    if (!audioReady()) { return; }
    var ctx = audioCtx;
    var startAt = ctx.currentTime + (delay || 0);
    var oscillator = ctx.createOscillator();
    var gain = ctx.createGain();

    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(Math.max(20, fromFrequency), startAt);
    if (toFrequency && toFrequency !== fromFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(20, toFrequency),
        startAt + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), startAt + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.03);
    oscillator.onended = function () {
      try { oscillator.disconnect(); } catch (err) {}
      try { gain.disconnect(); } catch (err2) {}
    };
  }

  function getNoiseBuffer() {
    if (!audioCtx) { return null; }
    if (!noiseBuffer) {
      var length = Math.floor(audioCtx.sampleRate * 0.8);
      noiseBuffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
      var data = noiseBuffer.getChannelData(0);
      var i;
      for (i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return noiseBuffer;
  }

  function audioNoise(duration, peak, frequency, filterType, delay) {
    if (!audioReady()) { return; }
    var buffer = getNoiseBuffer();
    if (!buffer) { return; }

    var ctx = audioCtx;
    var startAt = ctx.currentTime + (delay || 0);
    var source = ctx.createBufferSource();
    var filter = ctx.createBiquadFilter();
    var gain = ctx.createGain();

    source.buffer = buffer;
    filter.type = filterType || 'bandpass';
    filter.frequency.value = frequency || 900;
    filter.Q.value = 0.8;

    gain.gain.setValueAtTime(Math.max(0.0002, peak), startAt);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    source.start(startAt, Math.random() * 0.35);
    source.stop(startAt + duration + 0.02);
    source.onended = function () {
      try { source.disconnect(); } catch (err) {}
      try { filter.disconnect(); } catch (err2) {}
      try { gain.disconnect(); } catch (err3) {}
    };
  }

  function audioClick() {
    if (!audioReady()) { return; }
    audioTone(300, 150, 0.055, 'triangle', 0.032);
    audioNoise(0.025, 0.014, 1100, 'bandpass');
  }

  function audioDeny() {
    if (!audioReady()) { return; }
    audioTone(190, 135, 0.09, 'sine', 0.025);
  }

  function audioSpinTick(energy) {
    if (!audioReady()) { return; }
    var e = clamp(energy || 0, 0, 1);
    audioTone(250 + e * 390, 180 + e * 260, 0.04, 'triangle', 0.014);
    audioNoise(0.025, 0.009, 700 + e * 900, 'bandpass');
  }

  function scheduleSpinTick() {
    if (spinTickTimer) {
      win.clearTimeout(spinTickTimer);
      spinTickTimer = 0;
    }
    if (phase !== 'spinning' || !audioReady()) { return; }

    var elapsed = nowMs() - spinStartedAt;
    var energy = clamp(elapsed / 6500, 0, 1);
    var delay = Math.max(38, 128 - energy * 84);

    spinTickTimer = win.setTimeout(function () {
      spinTickTimer = 0;
      if (phase !== 'spinning' || isAdminView()) { return; }
      var currentElapsed = nowMs() - spinStartedAt;
      var currentEnergy = clamp(currentElapsed / 6500, 0, 1);
      audioSpinTick(currentEnergy);
      scheduleSpinTick();
    }, delay);
  }

  function audioStartSpin() {
    audioStopSpin();
    if (!audioReady()) { return; }

    var ctx = audioCtx;
    spinHumOsc = ctx.createOscillator();
    spinHumGain = ctx.createGain();
    spinFilter = ctx.createBiquadFilter();

    spinHumOsc.type = 'triangle';
    spinHumOsc.frequency.value = 115;
    spinFilter.type = 'lowpass';
    spinFilter.frequency.value = 430;
    spinFilter.Q.value = 0.7;
    spinHumGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    spinHumGain.gain.exponentialRampToValueAtTime(0.012, ctx.currentTime + 0.35);

    spinHumOsc.connect(spinFilter);
    spinFilter.connect(spinHumGain);
    spinHumGain.connect(masterGain);
    spinHumOsc.start();

    audioSpinTick(0);
    scheduleSpinTick();
  }

  function audioUpdateSpin(energy) {
    if (!audioCtx || !spinHumOsc || !spinFilter) { return; }
    var e = clamp(energy, 0, 1);
    var t = audioCtx.currentTime;
    try {
      spinHumOsc.frequency.setTargetAtTime(115 + e * 185, t, 0.08);
      spinFilter.frequency.setTargetAtTime(430 + e * 700, t, 0.1);
    } catch (err) {}
  }

  function audioStopSpin() {
    if (spinTickTimer) {
      win.clearTimeout(spinTickTimer);
      spinTickTimer = 0;
    }

    var osc = spinHumOsc;
    var gain = spinHumGain;
    var filter = spinFilter;
    spinHumOsc = null;
    spinHumGain = null;
    spinFilter = null;

    if (osc && audioCtx) {
      var ctx = audioCtx;
      try {
        if (gain && gain.gain) {
          gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.025);
        }
        osc.stop(ctx.currentTime + 0.12);
      } catch (err) {}
      osc.onended = function () {
        try { osc.disconnect(); } catch (err2) {}
        try { gain.disconnect(); } catch (err3) {}
        try { filter.disconnect(); } catch (err4) {}
      };
    }
  }

  function audioHeartbeat() {
    if (!audioReady()) { return; }
    audioTone(76, 43, 0.18, 'sine', 0.055);
    audioTone(58, 38, 0.14, 'sine', 0.025, 0.12);
  }

  function audioStartHeartbeat() {
    audioStopHeartbeat();
    if (!audioReady()) { return; }
    audioHeartbeat();
    heartbeatTimer = win.setInterval(function () {
      if (phase !== 'slowing' || isAdminView()) { return; }
      audioHeartbeat();
    }, 600);
  }

  function audioStopHeartbeat() {
    if (heartbeatTimer) {
      win.clearInterval(heartbeatTimer);
      heartbeatTimer = 0;
    }
  }

  function audioStopContinuous() {
    audioStopSpin();
    audioStopHeartbeat();
  }

  function audioPop() {
    if (!audioReady()) { return; }
    audioTone(430, 760, 0.09, 'sine', 0.035);
    audioTone(680, 980, 0.07, 'triangle', 0.012, 0.025);
  }

  function audioBell() {
    if (!audioReady()) { return; }
    audioTone(880, 880, 0.3, 'sine', 0.016, 0.03);
    audioTone(1320, 1310, 0.22, 'sine', 0.007, 0.03);
  }

  function audioCrack() {
    if (!audioReady()) { return; }
    audioNoise(0.09, 0.045, 760, 'bandpass');
    audioTone(180, 72, 0.12, 'triangle', 0.035);
  }

  function audioTicketPrint() {
    if (!audioReady()) { return; }
    audioNoise(0.07, 0.022, 1450, 'bandpass', 0);
    audioNoise(0.07, 0.02, 1550, 'bandpass', 0.13);
    audioNoise(0.09, 0.024, 1350, 'bandpass', 0.27);
  }

  function audioWinChord() {
    if (!audioReady()) { return; }
    var notes = [523.25, 659.25, 783.99, 1046.5];
    var i;
    for (i = 0; i < notes.length; i += 1) {
      audioTone(notes[i], notes[i], 0.75, 'sine', 0.011, i * 0.075);
    }
  }

  function audioGrandRumble() {
    if (!audioReady()) { return; }
    audioTone(64, 28, 1.8, 'sine', 0.065);
    audioTone(43, 30, 1.9, 'triangle', 0.028, 0.08);
    audioNoise(1.55, 0.032, 170, 'lowpass', 0.05);
  }

  function resumeActiveAudio() {
    if (!isSoundEnabled()) { return; }
    audioUnlock();
    audioSetEnabled(true);
    if (phase === 'spinning') {
      audioStartSpin();
    } else if (phase === 'slowing') {
      audioStartHeartbeat();
    }
  }

  function syncSoundFromStore() {
    var enabled = isSoundEnabled();
    if (dom.soundOnIcon) {
      dom.soundOnIcon.hidden = !enabled;
      dom.soundOffIcon.hidden = enabled;
      dom.soundToggle.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      dom.soundToggle.setAttribute('aria-label', enabled ? '关闭现场音效' : '开启现场音效');
    }

    if (enabled === lastSoundEnabled) { return; }
    var previous = lastSoundEnabled;
    lastSoundEnabled = enabled;

    if (!enabled) {
      audioSetEnabled(false);
    } else if (previous === false) {
      resumeActiveAudio();
    }
  }

  function toggleSound() {
    var current = isSoundEnabled();
    var next = !current;

    if (current) { audioSetEnabled(false); }
    if (current !== next && win.Store && typeof win.Store.updateSettings === 'function') {
      win.Store.updateSettings({ sound: next });
    }

    if (next) {
      audioUnlock();
      audioSetEnabled(true);
      resumeActiveAudio();
    }

    lastSoundEnabled = null;
    syncSoundFromStore();
    audioClick();
  }

  /* ---------------- Confetti ---------------- */

  function resizeConfetti() {
    if (!dom.confettiCanvas) { return; }
    var dpr = Math.min(win.devicePixelRatio || 1, 2);
    confettiW = win.innerWidth || doc.documentElement.clientWidth || 1280;
    confettiH = win.innerHeight || doc.documentElement.clientHeight || 720;

    dom.confettiCanvas.width = Math.floor(confettiW * dpr);
    dom.confettiCanvas.height = Math.floor(confettiH * dpr);
    dom.confettiCanvas.style.width = confettiW + 'px';
    dom.confettiCanvas.style.height = confettiH + 'px';

    if (!confettiCtx) {
      confettiCtx = dom.confettiCanvas.getContext ? dom.confettiCanvas.getContext('2d') : null;
    }
    if (confettiCtx) {
      confettiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      confettiCtx.clearRect(0, 0, confettiW, confettiH);
    }
  }

  function spawnConfettiWave(count, delayBase) {
    var i;
    for (i = 0; i < count; i += 1) {
      var isCircle = Math.random() < 0.28;
      confettiPieces.push({
        x: Math.random() * confettiW,
        y: -24 - Math.random() * confettiH * 0.35,
        vx: (Math.random() - 0.5) * 1.7,
        vy: 2.2 + Math.random() * 3.5,
        gravity: 0.008 + Math.random() * 0.012,
        width: 5 + Math.random() * 6,
        height: 8 + Math.random() * 11,
        radius: 2.5 + Math.random() * 3,
        circle: isCircle,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.18,
        sway: Math.random() * Math.PI * 2,
        delay: (delayBase || 0) + Math.random() * 520
      });
    }
  }

  function startConfetti(isGrand) {
    confettiPieces = [];
    confettiStart = nowMs();
    confettiGrand = !!isGrand;
    confettiDuration = confettiGrand ? 3600 : 2800;
    confettiWaveTwo = false;
    spawnConfettiWave(confettiGrand ? 135 : 105, 0);
  }

  function stopConfetti() {
    confettiPieces = [];
    if (confettiCtx) {
      confettiCtx.clearRect(0, 0, confettiW, confettiH);
    }
  }

  function updateConfetti(now, step) {
    if (!confettiCtx) { return; }

    if (!confettiDuration) {
      confettiCtx.clearRect(0, 0, confettiW, confettiH);
      return;
    }

    var elapsed = now - confettiStart;
    if (confettiGrand && !confettiWaveTwo && elapsed >= 1450) {
      confettiWaveTwo = true;
      spawnConfettiWave(95, 1450);
    }

    if (elapsed >= confettiDuration) {
      confettiDuration = 0;
      confettiPieces = [];
      confettiCtx.clearRect(0, 0, confettiW, confettiH);
      return;
    }

    confettiCtx.clearRect(0, 0, confettiW, confettiH);
    var fade = elapsed > confettiDuration - 480
      ? clamp((confettiDuration - elapsed) / 480, 0, 1)
      : 1;

    var i;
    for (i = 0; i < confettiPieces.length; i += 1) {
      var piece = confettiPieces[i];
      if (elapsed < piece.delay) { continue; }

      piece.vy = Math.min(8.5, piece.vy + piece.gravity * step);
      piece.x += (piece.vx + Math.sin(now / 480 + piece.sway) * 0.55) * step;
      piece.y += piece.vy * step;
      piece.rotation += piece.spin * step;

      if (piece.y > confettiH + 30) {
        piece.y = -24;
        piece.x = Math.random() * confettiW;
      }

      confettiCtx.save();
      confettiCtx.globalAlpha = fade;
      confettiCtx.translate(piece.x, piece.y);
      confettiCtx.rotate(piece.rotation);
      confettiCtx.fillStyle = piece.color;

      if (piece.circle) {
        confettiCtx.beginPath();
        confettiCtx.arc(0, 0, piece.radius, 0, Math.PI * 2);
        confettiCtx.fill();
      } else {
        confettiCtx.fillRect(-piece.width / 2, -piece.height / 2, piece.width, piece.height);
      }
      confettiCtx.restore();
    }
  }

  /* ---------------- Ball pool and physics ---------------- */

  function getPoolEmployees() {
    var state = getState();
    var employees = state.employees || [];
    var removeWinner = getSettings().removeWinner !== false;
    var won = {};
    var winners = state.winners || [];
    var i;

    if (removeWinner) {
      for (i = 0; i < winners.length; i += 1) {
        if (winners[i] && winners[i].empId != null) {
          won['e' + winners[i].empId] = true;
        }
      }
    }

    var pool = [];
    for (i = 0; i < employees.length; i += 1) {
      var employee = employees[i];
      if (!employeeIsActive(employee)) { continue; }
      if (removeWinner && employee && won['e' + employee.id]) { continue; }
      pool.push(employee);
    }
    return pool;
  }

  function radiusForCount(count) {
    if (count <= 0) { return 24; }
    var radius = 235 / Math.sqrt(count);
    return clamp(radius, 21, 32);
  }

  function makeBall(employee, radius) {
    var palette = BALL_PALETTE[hashString(employee.id != null ? employee.id : (employee.empNo || employee.name)) % BALL_PALETTE.length];
    return {
      employee: employee,
      x: 480,
      y: 320,
      vx: 0,
      vy: 0,
      r: radius,
      color: palette.main,
      ink: palette.ink,
      seed: (hashString(employee.id || employee.empNo || employee.name) % 1000) / 100,
      slowVx: 0,
      slowVy: 0
    };
  }

  function layoutBallGrid() {
    var count = balls.length;
    if (!count) { return; }

    var radius = balls[0].r;
    var gap = 6;
    var diameter = radius * 2 + gap;
    var left = 48;
    var right = BALL_WIDTH - 48;
    var top = 46;
    var bottom = 580;
    var cols = Math.max(1, Math.floor((right - left) / diameter));
    var rows = Math.ceil(count / cols);
    var gridWidth = cols * diameter - gap;
    var gridHeight = rows * diameter - gap;
    var startX = (BALL_WIDTH - gridWidth) / 2 + radius;
    var startY = top + Math.max(0, (bottom - top - gridHeight) / 2) + radius;

    if (startY + gridHeight > bottom + radius) {
      startY = top + radius;
    }

    var i;
    for (i = 0; i < count; i += 1) {
      var col = i % cols;
      var row = Math.floor(i / cols);
      var ball = balls[i];
      ball.x = startX + col * diameter + ((i % 3) - 1) * 1.2;
      ball.y = startY + row * diameter + ((i % 4) - 1.5) * 1.1;
      ball.vx = 0;
      ball.vy = 0;
      constrainBall(ball);
    }
  }

  function findFreePosition(ball, placed) {
    var attempt;
    var i;
    for (attempt = 0; attempt < 90; attempt += 1) {
      var x = 70 + ((hashString(ball.employee.id + '-' + attempt) % 1000) / 1000) * 820;
      var y = 60 + ((hashString(ball.employee.empNo + '-' + attempt) % 1000) / 1000) * 500;
      var ok = true;

      for (i = 0; i < placed.length; i += 1) {
        var other = placed[i];
        var dx = x - other.x;
        var dy = y - other.y;
        var minDistance = ball.r + other.r + 5;
        if (dx * dx + dy * dy < minDistance * minDistance) {
          ok = false;
          break;
        }
      }

      if (ok) {
        ball.x = x;
        ball.y = y;
        constrainBall(ball);
        return;
      }
    }

    ball.x = 480 + (Math.random() - 0.5) * 240;
    ball.y = 300 + (Math.random() - 0.5) * 180;
    constrainBall(ball);
  }

  function syncBallsFromEmployees() {
    var employees = getPoolEmployees();
    var radius = radiusForCount(employees.length);
    var oldMap = {};
    var oldCount = balls.length;
    var i;

    for (i = 0; i < balls.length; i += 1) {
      oldMap['b' + balls[i].employee.id] = balls[i];
    }

    var nextBalls = [];
    var newBalls = [];
    for (i = 0; i < employees.length; i += 1) {
      var employee = employees[i];
      var old = oldMap['b' + employee.id];
      var ball;
      if (old) {
        old.r = radius;
        old.employee = employee;
        ball = old;
      } else {
        ball = makeBall(employee, radius);
        newBalls.push(ball);
      }
      nextBalls.push(ball);
    }

    balls = nextBalls;

    if (!oldCount || !balls.length) {
      layoutBallGrid();
      return;
    }

    if (newBalls.length) {
      var placed = [];
      for (i = 0; i < balls.length; i += 1) {
        if (newBalls.indexOf(balls[i]) < 0) {
          placed.push(balls[i]);
        }
      }
      for (i = 0; i < newBalls.length; i += 1) {
        findFreePosition(newBalls[i], placed);
        placed.push(newBalls[i]);
      }
    }

    for (i = 0; i < balls.length; i += 1) {
      constrainBall(balls[i]);
    }
  }

  function constrainBall(ball) {
    if (!ball) { return; }
    var top = 30 + ball.r;
    var bottom = 610 - ball.r;

    if (ball.y < top) {
      ball.y = top;
      ball.vy = Math.abs(ball.vy) * 0.55;
    } else if (ball.y > bottom) {
      ball.y = bottom;
      ball.vy = -Math.abs(ball.vy) * 0.55;
    }

    var t = clamp((ball.y - 455) / 155, 0, 1);
    var left = 28 + t * 17 + ball.r;
    var right = 932 - t * 17 - ball.r;

    if (ball.x < left) {
      ball.x = left;
      ball.vx = Math.abs(ball.vx) * 0.58;
    } else if (ball.x > right) {
      ball.x = right;
      ball.vx = -Math.abs(ball.vx) * 0.58;
    }
  }

  function collideBalls() {
    var i;
    var j;
    for (i = 0; i < balls.length; i += 1) {
      var a = balls[i];
      for (j = i + 1; j < balls.length; j += 1) {
        var b = balls[j];
        var dx = b.x - a.x;
        var dy = b.y - a.y;
        var minDistance = a.r + b.r + 1.5;
        var distanceSquared = dx * dx + dy * dy;

        if (distanceSquared >= minDistance * minDistance) { continue; }

        var distance = Math.sqrt(distanceSquared);
        if (distance < 0.001) {
          distance = 0.01;
          dx = (i % 2 === 0) ? 0.01 : -0.01;
          dy = (j % 2 === 0) ? 0.01 : -0.01;
        }

        var nx = dx / distance;
        var ny = dy / distance;
        var overlap = minDistance - distance;
        var shareA = b.r / (a.r + b.r);
        var shareB = a.r / (a.r + b.r);

        a.x -= nx * overlap * shareA;
        a.y -= ny * overlap * shareA;
        b.x += nx * overlap * shareB;
        b.y += ny * overlap * shareB;

        var relativeVx = b.vx - a.vx;
        var relativeVy = b.vy - a.vy;
        var velocityAlongNormal = relativeVx * nx + relativeVy * ny;

        if (velocityAlongNormal < 0) {
          var restitution = 0.82;
          var impulse = -(1 + restitution) * velocityAlongNormal / 2;
          a.vx -= impulse * nx;
          a.vy -= impulse * ny;
          b.vx += impulse * nx;
          b.vy += impulse * ny;
        }
      }
    }
  }

  function updatePhysics(now, step) {
    var elapsed;
    var energy;
    var i;
    var ball;

    if (phase === 'spinning') {
      elapsed = now - spinStartedAt;
      energy = clamp(elapsed / 6500, 0, 1);
      var angularSpeed = 0.02 + energy * 0.1;

      for (i = 0; i < balls.length; i += 1) {
        ball = balls[i];
        var dx = ball.x - 480;
        var dy = ball.y - 318;
        var distance = Math.max(70, Math.sqrt(dx * dx + dy * dy));
        var nx = dx / distance;
        var ny = dy / distance;
        var tangentSpeed = Math.min(14.5, angularSpeed * distance * 0.31);
        var outwardSpeed = 0.35 + energy * 1.05;
        var targetVx = -ny * tangentSpeed + nx * outwardSpeed;
        var targetVy = nx * tangentSpeed + ny * outwardSpeed;
        var blend = Math.min(1, 0.075 * step);

        ball.vx += (targetVx - ball.vx) * blend;
        ball.vy += (targetVy - ball.vy) * blend;

        var speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
        if (speed > 17) {
          ball.vx = ball.vx / speed * 17;
          ball.vy = ball.vy / speed * 17;
        }
      }
    } else if (phase === 'slowing') {
      var progress = clamp((now - slowStartedAt) / slowDuration, 0, 1);
      var decay = Math.pow(1 - progress, 2.15);
      for (i = 0; i < balls.length; i += 1) {
        ball = balls[i];
        ball.vx = ball.slowVx * decay;
        ball.vy = ball.slowVy * decay;
      }
    } else if (phase === 'revealing' || phase === 'ticket') {
      var stopDamping = Math.pow(0.82, step);
      for (i = 0; i < balls.length; i += 1) {
        balls[i].vx *= stopDamping;
        balls[i].vy *= stopDamping;
      }
    } else {
      var idleDamping = Math.pow(0.986, step);
      for (i = 0; i < balls.length; i += 1) {
        ball = balls[i];
        var t = now * 0.00055 + ball.seed;
        ball.vx += Math.sin(t) * 0.0075 * step;
        ball.vy += Math.cos(t * 1.27) * 0.0065 * step - 0.0018 * step;
        ball.vx += (480 - ball.x) * 0.000003 * step;
        ball.vy += (318 - ball.y) * 0.000003 * step;
        ball.vx *= idleDamping;
        ball.vy *= idleDamping;

        var idleSpeed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
        if (idleSpeed > 0.55) {
          ball.vx = ball.vx / idleSpeed * 0.55;
          ball.vy = ball.vy / idleSpeed * 0.55;
        }
      }
    }

    for (i = 0; i < balls.length; i += 1) {
      ball = balls[i];
      ball.x += ball.vx * step;
      ball.y += ball.vy * step;
      constrainBall(ball);
    }

    collideBalls();

    for (i = 0; i < balls.length; i += 1) {
      constrainBall(balls[i]);
    }
  }

  function ballDisplayName(name) {
    var text = String(name == null ? '' : name);
    if (text.length > 3) {
      return text.substr(0, 2) + '…';
    }
    return text;
  }

  function drawSingleBall(ctx, ball, now, isWinner, alpha) {
    var radius = ball.r;
    var fill = ball.color;
    var ink = ball.ink;

    if (isWinner) {
      var pulse = 0.5 + 0.5 * Math.sin(now / 175);
      radius = ball.r * (1.12 + pulse * 0.13);
      fill = COLORS.yellow;
      ink = COLORS.ink;
    }

    ctx.globalAlpha = alpha;

    if ((phase === 'spinning' || phase === 'slowing') && !isWinner) {
      var speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
      if (speed > 2.2) {
        ctx.globalAlpha = alpha * 0.08;
        ctx.beginPath();
        ctx.arc(ball.x - ball.vx * 2.4, ball.y - ball.vy * 2.4, radius * 0.92, 0, Math.PI * 2);
        ctx.fillStyle = ball.color;
        ctx.fill();

        ctx.globalAlpha = alpha * 0.05;
        ctx.beginPath();
        ctx.arc(ball.x - ball.vx * 4.8, ball.y - ball.vy * 4.8, radius * 0.82, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.globalAlpha = alpha;
    if (isWinner) {
      ctx.shadowColor = COLORS.yellow;
      ctx.shadowBlur = 24 + Math.sin(now / 190) * 7;
    }

    ctx.beginPath();
    ctx.arc(ball.x, ball.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.lineWidth = isWinner ? 3.6 : 2.2;
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();

    ctx.globalAlpha = alpha * 0.34;
    ctx.beginPath();
    ctx.arc(ball.x - radius * 0.31, ball.y - radius * 0.34, radius * 0.25, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.paper;
    ctx.fill();

    ctx.globalAlpha = alpha;
    var displayName = ballDisplayName(ball.employee.name);
    var fontSize = radius * (displayName.length > 3 ? 0.46 : (displayName.length === 3 ? 0.6 : 0.66));
    ctx.font = '700 ' + fontSize + 'px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ink;
    ctx.fillText(displayName, ball.x, ball.y + 1);

    if (isWinner) {
      ctx.globalAlpha = alpha * 0.55;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, radius + 5, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = COLORS.yellow;
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  function roundedChamberClip(ctx) {
    var x = 20;
    var y = 18;
    var width = 920;
    var height = 606;
    var radius = 72;

    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width - 8, y + height - 58);
    ctx.quadraticCurveTo(x + width - 12, y + height, x + width - 76, y + height);
    ctx.lineTo(x + 76, y + height);
    ctx.quadraticCurveTo(x + 12, y + height, x + 8, y + height - 58);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.clip();
  }

  function drawBalls(now) {
    if (!ballCtx) { return; }
    var ctx = ballCtx;
    ctx.clearRect(0, 0, BALL_WIDTH, BALL_HEIGHT);
    ctx.save();
    roundedChamberClip(ctx);

    var highlighted = [];
    var ordinary = [];
    var showResult = phase === 'slowing' || phase === 'revealing' || phase === 'ticket';
    var i;

    for (i = 0; i < balls.length; i += 1) {
      var ball = balls[i];
      var isWinner = !!winnerBallIds['b' + ball.employee.id];
      if (showResult && isWinner) {
        highlighted.push(ball);
      } else {
        ordinary.push(ball);
      }
    }

    for (i = 0; i < ordinary.length; i += 1) {
      var alpha = showResult ? 0.22 : 1;
      drawSingleBall(ctx, ordinary[i], now, false, alpha);
    }

    for (i = 0; i < highlighted.length; i += 1) {
      drawSingleBall(ctx, highlighted[i], now, true, 1);
    }

    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  function findBallForWinner(winner) {
    var i;
    for (i = 0; i < balls.length; i += 1) {
      var employee = balls[i].employee;
      if (winner.empId != null && employee.id === winner.empId) { return balls[i]; }
    }
    for (i = 0; i < balls.length; i += 1) {
      var emp = balls[i].employee;
      if (winner.empNo && emp.empNo === winner.empNo) { return balls[i]; }
    }
    for (i = 0; i < balls.length; i += 1) {
      if (winner.empName && balls[i].employee.name === winner.empName) { return balls[i]; }
      if (winner.name && balls[i].employee.name === winner.name) { return balls[i]; }
    }
    return null;
  }

  function buildWinnerBallMap(winners) {
    winnerBallIds = {};
    var i;
    for (i = 0; i < winners.length; i += 1) {
      var ball = findBallForWinner(winners[i]);
      if (ball) {
        winnerBallIds['b' + ball.employee.id] = true;
      }
    }
  }

  function updateSpotlight() {
    if (!dom.winnerSpotlight || dom.winnerSpotlight.hidden) { return; }

    var x = 480;
    var y = 315;
    var found = null;
    var i;

    for (i = 0; i < balls.length; i += 1) {
      if (winnerBallIds['b' + balls[i].employee.id]) {
        found = balls[i];
        break;
      }
    }

    if (found) {
      x = found.x;
      y = found.y;
    } else {
      var angle = nowMs() / 620;
      x = 480 + Math.cos(angle) * 205;
      y = 310 + Math.sin(angle * 1.17) * 145;
    }

    dom.winnerSpotlight.style.left = (x / BALL_WIDTH * 100) + '%';
    dom.winnerSpotlight.style.top = (y / BALL_HEIGHT * 100) + '%';
    dom.winnerSpotlight.style.setProperty('--spot-x', x + 'px');
    dom.winnerSpotlight.style.setProperty('--spot-y', y + 'px');
  }

  /* ---------------- Prize data and stage copy ---------------- */

  function ensureCurrentPrize(list) {
    if (!list.length) {
      currentPrizeId = null;
      return null;
    }

    var current = findPrize(list, currentPrizeId);
    if (current && prizeRemaining(current) > 0) {
      return current;
    }

    var available = [];
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (prizeRemaining(list[i]) > 0) { available.push(list[i]); }
    }

    if (available.length) {
      var chosen = null;
      if (current) {
        var currentIndex = 0;
        for (i = 0; i < list.length; i += 1) {
          if (list[i].id === current.id) {
            currentIndex = i;
            break;
          }
        }
        for (i = 1; i <= list.length; i += 1) {
          var candidate = list[(currentIndex + i) % list.length];
          if (prizeRemaining(candidate) > 0) {
            chosen = candidate;
            break;
          }
        }
      } else {
        chosen = available[0];
      }

      currentPrizeId = chosen.id;
      return chosen;
    }

    if (!current) { current = list[list.length - 1]; }
    currentPrizeId = current.id;
    return current;
  }

  function prizeSignature(list) {
    var parts = [];
    var i;
    for (i = 0; i < list.length; i += 1) {
      parts.push([
        list[i].id,
        list[i].level,
        list[i].name,
        list[i].qty,
        list[i].perRound
      ].join(':'));
    }
    return parts.join('|');
  }

  function renderPrizeDial(list) {
    var signature = prizeSignature(list);
    var rebuilt = false;

    if (signature !== renderedPrizeSignature) {
      clearNode(dom.prizeDialOptions);
      var i;
      for (i = 0; i < list.length; i += 1) {
        var option = doc.createElement('li');
        option.className = 'prize-dial-option';
        option.textContent = list[i].level || list[i].name || '幸运奖';
        option.setAttribute('data-prize-id', String(list[i].id));
        option.setAttribute('data-index', String(i));
        dom.prizeDialOptions.appendChild(option);
      }
      renderedPrizeSignature = signature;
      renderedPrizeId = null;
      rebuilt = true;
    }

    var allIndex = -1;
    var j;
    for (j = 0; j < list.length; j += 1) {
      if (list[j].id === currentPrizeId) {
        allIndex = j;
        break;
      }
    }

    var count = list.length;
    var step = count ? 360 / count : 0;
    var options = dom.prizeDialOptions.children;

    for (j = 0; j < options.length; j += 1) {
      var item = options[j];
      var angle = j * step;
      item.style.setProperty('--angle', angle + 'deg');
      item.style.setProperty('--angle-value', String(angle));
      item.style.setProperty('--i', String(j));
      item.style.setProperty('--item-index', String(j));

      var isActive = !!(list[j] && list[j].id === currentPrizeId);
      if (isActive) {
        item.classList.add('is-active');
        item.setAttribute('aria-current', 'true');
      } else {
        item.classList.remove('is-active');
        item.removeAttribute('aria-current');
      }
    }

    var rotation = allIndex >= 0 ? -allIndex * step : 0;
    dom.prizeWheel.style.setProperty('--dial-rotation', rotation + 'deg');
    dom.prizeWheel.style.setProperty('--dial-step', step + 'deg');
    dom.prizeWheel.style.setProperty('--prize-count', String(count));
    dom.prizeWheel.style.transform = 'rotate(' + rotation + 'deg)';

    setText(dom.currentPrizeIndex, allIndex >= 0 ? pad2(allIndex + 1) : '00');

    var shouldAnimate = !rebuilt &&
      renderedPrizeId !== null &&
      renderedPrizeId !== currentPrizeId;

    if (shouldAnimate) {
      dom.prizeWheel.classList.add('is-spinning');
      if (dialSpinTimer) { win.clearTimeout(dialSpinTimer); }
      dialSpinTimer = win.setTimeout(function () {
        dom.prizeWheel.classList.remove('is-spinning');
        dialSpinTimer = 0;
      }, 760);
    }

    renderedPrizeId = currentPrizeId;
  }

  function setPrizeImage(imageNode, placeholderNode, source, alt) {
    if (!imageNode || !placeholderNode) { return; }

    imageNode.onerror = function () {
      imageNode.hidden = true;
      placeholderNode.hidden = false;
      imageNode.onerror = null;
    };

    if (source) {
      imageNode.hidden = false;
      placeholderNode.hidden = true;
      imageNode.alt = alt || '奖品图片';
      if (imageNode.getAttribute('src') !== source) {
        imageNode.src = source;
      }
    } else {
      imageNode.hidden = true;
      placeholderNode.hidden = false;
      imageNode.onerror = null;
    }
  }

  function renderCurrentPrize(list) {
    var prize = findPrize(list, currentPrizeId);
    var color = prizeColor(prize);

    if (prize) {
      setText(dom.currentPrizeLevel, prize.level || '幸运奖');
      setText(dom.currentPrizeName, prize.name || '神秘奖品');
      setText(dom.currentPrizeDescription, prize.desc || prize.description || '');
      setPrizeImage(
        dom.currentPrizeImage,
        dom.currentPrizePlaceholder,
        prize.image,
        prize.name || '当前奖品'
      );
    } else {
      setText(dom.currentPrizeLevel, '奖项准备中');
      setText(dom.currentPrizeName, '奖品准备中');
      setText(dom.currentPrizeDescription, '先给今晚准备几份惊喜，好运就有了方向。');
      setPrizeImage(dom.currentPrizeImage, dom.currentPrizePlaceholder, '', '当前奖品');
    }

    if (dom.currentPrizeCard) {
      dom.currentPrizeCard.style.setProperty('--prize-color', color.main);
    }
    dom.gumballMachine.style.setProperty('--prize-color', color.main);
  }

  function applyStageCopy(settings) {
    setText(dom.stageTitle, valueOrDefault(settings.title, defaultCopy.title));
    setText(dom.stageSubtitle, valueOrDefault(settings.subtitle, defaultCopy.subtitle));
    setText(dom.stageIdleMessage, valueOrDefault(settings.idleMessage, defaultCopy.idleMessage));
    setText(dom.endingMessage, valueOrDefault(settings.endingMessage, defaultCopy.endingMessage));
  }

  function applyDefaultMode(settings) {
    var next = settings.defaultMode === 'bag' ? 'bag' : 'tier';
    if (observedDefaultMode === null) {
      mode = next;
      observedDefaultMode = next;
    } else if (observedDefaultMode !== next && (phase === 'idle' || phase === 'ended')) {
      mode = next;
      observedDefaultMode = next;
    }
  }

  function getBlockReason(list, done, eligible) {
    var state = getState();
    var employees = state.employees || [];

    if (done) { return 'ended'; }
    if (!employees.length) { return 'no-employees'; }
    if (!list.length) { return 'no-prizes'; }
    if (eligible <= 0) {
      if (activeEmployeeCount(state) === 0) { return 'no-active'; }
      return 'all-won';
    }
    if (totalPrizeRemaining(list) <= 0) { return 'no-prizes'; }

    if (mode === 'tier') {
      var prize = findPrize(list, currentPrizeId);
      if (!prize || prizeRemaining(prize) <= 0) { return 'no-prizes'; }
      if (toInt(prize.perRound, 1) <= 0) { return 'bad-round'; }
    }

    return '';
  }

  function statusForBlockReason(reason) {
    if (reason === 'no-employees') { return '幸运球还在等名单'; }
    if (reason === 'no-active') { return '先打开同事们的参与资格'; }
    if (reason === 'all-won') { return '奖池里暂时没有可抽的人'; }
    if (reason === 'no-prizes') { return '奖品还在备货中'; }
    if (reason === 'bad-round') { return '本轮人数还没有设好'; }
    return '好运待命';
  }

  function updateDrawControl(list, done, eligible) {
    var reason = getBlockReason(list, done, eligible);

    if (done) {
      dom.endingMessage.hidden = false;
      dom.stageIdleMessage.hidden = true;
      dom.drawButton.disabled = true;
      dom.drawButton.classList.add('is-disabled');
      dom.drawButton.setAttribute('aria-disabled', 'true');
      dom.drawButton.setAttribute('aria-label', '奖品已全部抽完');
      dom.drawButton.style.pointerEvents = 'none';
      setText(dom.drawButtonLabel, '全部抽完');
      setText(dom.machineStatusText, '今晚的奖都发完啦');
      dom.drawPlayIcon.hidden = false;
      dom.drawStopIcon.hidden = true;
      return;
    }

    dom.endingMessage.hidden = true;
    dom.stageIdleMessage.hidden = false;
    dom.drawButton.disabled = false;
    dom.drawButton.style.pointerEvents = 'auto';
    dom.drawPlayIcon.hidden = false;
    dom.drawStopIcon.hidden = true;
    setText(dom.drawButtonLabel, '开摇');
    dom.drawTimer.hidden = true;
    dom.chargeProgress.style.transition = 'none';
    dom.chargeProgress.style.strokeDashoffset = '100';

    if (reason) {
      dom.drawButton.classList.add('is-disabled');
      dom.drawButton.setAttribute('aria-disabled', 'true');
      dom.drawButton.setAttribute('aria-label', statusForBlockReason(reason));
      setText(dom.machineStatusText, statusForBlockReason(reason));
    } else {
      dom.drawButton.classList.remove('is-disabled');
      dom.drawButton.setAttribute('aria-disabled', 'false');
      dom.drawButton.setAttribute('aria-label', '开始抽奖');
      setText(dom.machineStatusText, '好运待命');
    }
  }

  function refreshStageData(syncPool) {
    var state = getState();
    var settings = state.settings || {};
    var list = orderedPrizes();
    var eligible = eligibleCount();

    applyDefaultMode(settings);
    applyStageCopy(settings);
    syncSoundFromStore();

    ensureCurrentPrize(list);
    var done = allPrizesExhausted(list);

    if (done) {
      phase = 'ended';
    } else if (phase === 'ended') {
      phase = 'idle';
    }

    renderPrizeDial(list);
    renderCurrentPrize(list);

    var current = findPrize(list, currentPrizeId);
    var remaining = current ? prizeRemaining(current) : 0;
    var perRound = current ? Math.max(0, toInt(current.perRound, 1)) : 0;
    var roundSize = current ? Math.min(perRound, remaining) : 0;

    setText(dom.prizeRemaining, remaining);
    setText(dom.prizeRoundSize, roundSize);
    setText(dom.baseRoundSize, roundSize);
    setText(dom.eligibleCount, eligible);
    setText(dom.stageRoundLabel, '第 ' + pad2(toInt(state.roundSeq, 0) + 1) + ' 轮');
    setText(dom.prizeModeLabel, mode === 'bag' ? '随机福袋' : '按奖项逐轮');

    var winnerTotal = (state.winners || []).length;
    if (winnerTotal > 0) {
      dom.winnerCountBadge.hidden = false;
      setText(dom.winnerCountBadge, winnerTotal);
    } else {
      dom.winnerCountBadge.hidden = true;
      setText(dom.winnerCountBadge, '0');
    }

    updateDrawControl(list, done, eligible);

    if (syncPool !== false) {
      syncBallsFromEmployees();
    }

    fitStage();
    dataDirty = false;
  }

  // 让扭蛋机按可用高度自动缩放，任何窗口高度下都不会把奖品卡片和底部栏挤出屏幕
  function fitStage() {
    var layout = doc.querySelector('.stage-layout');
    if (!layout || !dom.gumballMachine) { return; }
    dom.gumballMachine.style.width = '';
    if (win.innerWidth <= 1100 || isAdminView()) { return; }

    var avail = layout.clientHeight;
    var chamber = doc.getElementById('glass-chamber');
    if (!avail || !chamber) { return; }

    var total = dom.gumballMachine.offsetHeight;
    if (total <= avail) { return; }

    var chrome = total - chamber.offsetHeight;
    var ratio = chamber.offsetWidth / Math.max(1, chamber.offsetHeight);
    var target = Math.floor((avail - chrome - 4) * ratio);
    if (target < 300) { target = 300; }
    if (target < dom.gumballMachine.offsetWidth) {
      dom.gumballMachine.style.width = target + 'px';
    }
  }

  function switchPrize(direction) {
    if (phase !== 'idle' || isOverlayOpen()) { return; }

    var list = orderedPrizes();
    var available = [];
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (prizeRemaining(list[i]) > 0) { available.push(list[i]); }
    }

    if (!available.length) {
      showToast('所有奖项都已经发完啦', '');
      return;
    }

    var currentAvailableIndex = -1;
    for (i = 0; i < available.length; i += 1) {
      if (available[i].id === currentPrizeId) {
        currentAvailableIndex = i;
        break;
      }
    }

    var nextIndex;
    if (currentAvailableIndex < 0) {
      nextIndex = 0;
    } else {
      nextIndex = (currentAvailableIndex + direction + available.length) % available.length;
    }

    currentPrizeId = available[nextIndex].id;
    refreshStageData(false);
  }

  /* ---------------- Empty data dialog ---------------- */

  function openEmptyModal(reason) {
    var title = '暂时还不能开摇';
    var description = '先检查名单和奖品，再回来摇出今晚的好运。';

    if (reason === 'no-employees') {
      title = '还没有可参与的名单';
      description = '先到控制台导入员工名单，再回来摇出今晚的好运。';
    } else if (reason === 'no-prizes') {
      title = '奖品还在备货中';
      description = '先到控制台添加几份奖品，好运才有地方落脚。';
    } else if (reason === 'no-active') {
      title = '这份名单暂时没有参与资格';
      description = '去控制台给同事们打开「可参与」，幸运球才能滚起来。';
    } else if (reason === 'all-won') {
      title = '这份名单里已经没有可以抽的人了';
      description = '中奖的好运已经送达，可以去控制台调整参与资格，或撤销上一轮后再试。';
    } else if (reason === 'bad-round') {
      title = '这一轮人数还没设好';
      description = '去控制台检查奖品的每轮人数，至少要有一位幸运儿。';
    }

    setText(dom.emptyModalTitle, title);
    setText(dom.emptyModalDescription, description);
    openLayer(dom.emptyModal);
  }

  /* ---------------- Phase timers and visual cleanup ---------------- */

  function setPhaseTimer(name, fn, delay) {
    if (phaseTimers[name]) {
      win.clearTimeout(phaseTimers[name]);
    }
    phaseTimers[name] = win.setTimeout(function () {
      phaseTimers[name] = 0;
      fn();
    }, delay);
  }

  function clearPhaseTimer(name) {
    if (phaseTimers[name]) {
      win.clearTimeout(phaseTimers[name]);
      phaseTimers[name] = 0;
    }
  }

  function clearPhaseTimers() {
    var key;
    for (key in phaseTimers) {
      if (Object.prototype.hasOwnProperty.call(phaseTimers, key) && phaseTimers[key]) {
        win.clearTimeout(phaseTimers[key]);
      }
    }
    phaseTimers = {};

    if (revealNameTimer) {
      win.clearTimeout(revealNameTimer);
      revealNameTimer = 0;
    }
  }

  function clearSpinUiTimer() {
    if (spinUiTimer) {
      win.clearInterval(spinUiTimer);
      spinUiTimer = 0;
    }
  }

  function cancelTrackAnimation() {
    trackRunId += 1;
    if (trackAnimation) {
      try { trackAnimation.cancel(); } catch (err) {}
      trackAnimation = null;
    }
  }

  function resetTransientVisuals() {
    dom.gumballMachine.classList.remove('is-spinning', 'is-slowing', 'is-revealing', 'is-releasing');
    dom.stageView.classList.remove('is-grand');

    dom.winnerSpotlight.classList.remove('is-visible');
    dom.winnerSpotlight.hidden = true;

    dom.revealLayer.classList.remove('is-visible');
    dom.revealLayer.hidden = true;
    clearNode(dom.revealGrid);

    dom.trackBall.hidden = true;
    dom.trackBall.style.transform = '';
    dom.chuteTrack.classList.remove('is-rolling');
    clearNode(dom.winnerExit);
    dom.winnerExit.style.left = '';
    dom.winnerExit.style.right = '';
    dom.winnerExit.style.bottom = '';

    dom.stageTicket.classList.remove('is-printed');
    dom.stageTicket.hidden = true;

    dom.drawTimer.hidden = true;
    dom.chargeProgress.style.transition = 'none';
    dom.chargeProgress.style.strokeDashoffset = '100';
  }

  function denyDrawButton() {
    if (!dom.drawButton.animate) { return; }
    try {
      dom.drawButton.animate([
        { transform: 'translateX(0)' },
        { transform: 'translateX(-5px)' },
        { transform: 'translateX(5px)' },
        { transform: 'translateX(-3px)' },
        { transform: 'translateX(0)' }
      ], {
        duration: 230,
        easing: 'ease-out'
      });
    } catch (err) {}
  }

  /* ---------------- Spin / slow / reveal / ticket ---------------- */

  function startSpin() {
    clearPhaseTimers();
    clearSpinUiTimer();
    cancelTrackAnimation();
    audioStopContinuous();

    currentRound = null;
    winnerBallIds = {};
    revealIndex = 0;
    dataDirty = false;

    resetTransientVisuals();
    phase = 'spinning';
    spinStartedAt = nowMs();
    lastSpinTenths = -1;
    spinStatusStage = 0;

    dom.gumballMachine.classList.add('is-spinning');
    dom.drawButton.disabled = false;
    dom.drawButton.classList.remove('is-disabled');
    dom.drawButton.setAttribute('aria-disabled', 'false');
    dom.drawButton.setAttribute('aria-label', '停止抽奖');
    dom.drawPlayIcon.hidden = true;
    dom.drawStopIcon.hidden = false;
    setText(dom.drawButtonLabel, '停！');
    setText(dom.machineStatusText, '摇起来咯');

    dom.drawTimer.hidden = false;
    setText(dom.drawTimer, '0.0s');
    dom.chargeProgress.style.transition = 'none';
    dom.chargeProgress.style.strokeDashoffset = '100';

    audioStartSpin();
    updateSpinUi();
    spinUiTimer = win.setInterval(updateSpinUi, 50);
  }

  function updateSpinUi() {
    if (phase !== 'spinning') { return; }
    if (isAdminView()) { return; }

    var elapsed = nowMs() - spinStartedAt;
    var progress = clamp(elapsed / 6500, 0, 1);

    dom.chargeProgress.style.strokeDashoffset = String(100 * (1 - progress));

    var tenths = Math.floor(elapsed / 100);
    if (tenths !== lastSpinTenths) {
      lastSpinTenths = tenths;
      setText(dom.drawTimer, (elapsed / 1000).toFixed(1) + 's');
    }

    if (elapsed >= 1800 && spinStatusStage < 1) {
      spinStatusStage = 1;
      setText(dom.machineStatusText, '好运正在加速');
    }
    if (elapsed >= 4200 && spinStatusStage < 2) {
      spinStatusStage = 2;
      setText(dom.machineStatusText, '马上锁定幸运球');
    }

    audioUpdateSpin(progress);

    if (elapsed >= 6500) {
      requestStop(true);
    }
  }

  function requestStop(auto) {
    if (phase !== 'spinning') { return; }
    var elapsed = nowMs() - spinStartedAt;

    if (!auto && elapsed < 2200) {
      denyDrawButton();
      audioDeny();
      return;
    }

    enterSlowing();
  }

  function abortToIdle(message, kind) {
    clearSpinUiTimer();
    clearPhaseTimers();
    cancelTrackAnimation();
    audioStopContinuous();

    phase = 'idle';
    currentRound = null;
    winnerBallIds = {};
    resetTransientVisuals();
    refreshStageData();

    if (message) {
      showToast(message, kind || '');
    }
  }

  function enterSlowing() {
    if (phase !== 'spinning') { return; }

    clearSpinUiTimer();
    clearPhaseTimers();
    audioStopSpin();

    var chargeProgress = clamp((nowMs() - spinStartedAt) / 6500, 0, 1);
    dom.chargeProgress.style.strokeDashoffset = String(100 * (1 - chargeProgress));
    dom.drawTimer.hidden = true;

    phase = 'slowing';
    dom.gumballMachine.classList.remove('is-spinning');
    dom.gumballMachine.classList.add('is-slowing');
    dom.drawPlayIcon.hidden = false;
    dom.drawStopIcon.hidden = true;
    setText(dom.drawButtonLabel, '锁定中');
    setText(dom.machineStatusText, '好运正在锁定');

    var before = getState();
    var nextRound = toInt(before.roundSeq, 0) + 1;
    var prize = null;
    var count = 1;
    var result = null;
    var i;

    try {
      if (mode === 'bag') {
        prize = win.Store.pickBagPrize();
        if (!prize) {
          abortToIdle('所有奖项都已发完', '');
          return;
        }
        count = 1;
      } else {
        prize = findPrize(orderedPrizes(), currentPrizeId);
        if (!prize) {
          abortToIdle('当前奖项不见了，请重新选择', 'error');
          return;
        }
        count = Math.min(toInt(prize.perRound, 1), prizeRemaining(prize));
        if (count <= 0) {
          abortToIdle('这个奖项已经没有剩余份数啦', 'error');
          return;
        }
      }

      result = win.Store.drawRound(prize.id, count);
    } catch (err) {
      abortToIdle('抽奖数据出了点小状况，请再试一次', 'error');
      return;
    }

    if (!result || !result.ok) {
      abortToIdle((result && result.error) || '这一轮没能摇起来，请再试一次', 'error');
      return;
    }

    if (result.warning) {
      showToast(result.warning, 'error');
    }

    var winners = result.winners || [];
    if (!winners.length) {
      abortToIdle('这一轮没有摇出幸运儿，请检查可参与名单', 'error');
      return;
    }

    var firstWinner = winners[0] || {};
    var level = firstWinner.level || prize.level || '幸运奖';
    var prizeName = firstWinner.prizeName || prize.name || '神秘奖品';
    var image = firstWinner.image || prize.image || '';
    var roundNo = firstWinner.round != null ? firstWinner.round : nextRound;

    currentRound = {
      winners: winners,
      prize: prize,
      prizeId: prize.id,
      level: level,
      prizeName: prizeName,
      image: image,
      description: prize.desc || prize.description || '',
      roundNo: roundNo
    };

    slowDuration = 2300 + (winners.length % 3) * 200;
    slowStartedAt = nowMs();

    for (i = 0; i < balls.length; i += 1) {
      balls[i].slowVx = balls[i].vx;
      balls[i].slowVy = balls[i].vy;
    }

    buildWinnerBallMap(winners);

    dom.winnerSpotlight.hidden = false;
    dom.winnerSpotlight.classList.add('is-visible');
    updateSpotlight();
    audioStartHeartbeat();

    setPhaseTimer('slowEnd', startReveal, slowDuration);
  }

  function appendNextRevealName() {
    if (phase !== 'revealing' || !currentRound) { return; }

    var winners = currentRound.winners;
    if (revealIndex >= winners.length) { return; }

    var winner = winners[revealIndex];
    revealIndex += 1;

    var item = doc.createElement('div');
    item.className = 'reveal-name';

    var strong = doc.createElement('strong');
    strong.textContent = winner.empName || winner.name || '幸运儿';

    var department = doc.createElement('span');
    department.textContent = winner.dept || winner.department || '';

    item.appendChild(strong);
    item.appendChild(department);
    dom.revealGrid.appendChild(item);

    void item.offsetWidth;
    item.classList.add('is-visible');

    audioPop();
    audioBell();

    if (revealIndex < winners.length) {
      var total = winners.length;
      revealNameTimer = win.setTimeout(appendNextRevealName, total > 6 ? 240 : (total > 2 ? 320 : 380));
    } else {
      revealNameTimer = 0;
      setPhaseTimer('revealFinish', openWinnerModal, 780);
    }
  }

  function finishTrackRoll() {
    if (trackRunId <= 0) { return; }
    if (phase !== 'revealing' && phase !== 'ticket') { return; }

    dom.trackBall.hidden = true;
    dom.chuteTrack.classList.remove('is-rolling');
    dom.gumballMachine.classList.remove('is-releasing');
    showExitEgg();
  }

  function showExitEgg() {
    if (phase !== 'revealing' && phase !== 'ticket') { return; }

    var firstWinner = (currentRound && currentRound.winners && currentRound.winners[0]) || {};
    var firstName = firstWinner.empName || firstWinner.name || '';
    var label = firstName ? firstName.substr(0, 1) : '蛋';
    var color = prizeColor(currentRound && currentRound.prize);

    clearNode(dom.winnerExit);
    var egg = doc.createElement('div');
    egg.className = 'exit-egg is-landed';
    egg.textContent = label;
    egg.style.background = color.main;
    egg.style.color = color.ink;

    var burst = doc.createElement('div');
    burst.className = 'exit-burst';
    egg.appendChild(burst);
    dom.winnerExit.appendChild(egg);

    void egg.offsetWidth;
    egg.classList.add('is-cracked');
    audioCrack();

    setPhaseTimer('eggReveal', showRevealNames, 320);

    setPhaseTimer('eggRemove', function () {
      if (egg.parentNode) { egg.parentNode.removeChild(egg); }
    }, 2400);
  }

  // 中奖球落地开花后，再在玻璃仓里逐位揭晓中奖人
  function showRevealNames() {
    if (phase !== 'revealing' || !currentRound) { return; }

    setText(dom.machineStatusText, '好运揭晓');
    setText(dom.revealKicker, '本轮中奖');
    clearNode(dom.revealGrid);

    dom.revealLayer.hidden = false;
    dom.revealLayer.classList.remove('is-visible');
    void dom.revealLayer.offsetWidth;
    dom.revealLayer.classList.add('is-visible');

    audioPop();
    appendNextRevealName();
  }

  // 落球点贴在扭蛋机底座右侧，球滚出轨道后就在机器旁落地
  function positionWinnerExit() {
    var stage = $('machine-stage');
    var sr;
    var mr;
    if (!stage || !dom.gumballMachine) { return; }
    sr = stage.getBoundingClientRect();
    mr = dom.gumballMachine.getBoundingClientRect();
    dom.winnerExit.style.right = 'auto';
    dom.winnerExit.style.left = Math.round(mr.right - sr.left + 8) + 'px';
    dom.winnerExit.style.bottom = '22px';
  }

  function rollTrackBall() {
    if (!currentRound) { return; }

    positionWinnerExit();

    var winners = currentRound.winners;
    var firstWinner = winners[0] || {};
    var firstName = firstWinner.empName || firstWinner.name || '';
    var label = firstName ? firstName.substr(0, 1) : '?';
    var color = prizeColor(currentRound.prize);

    dom.trackBall.hidden = false;
    dom.trackBall.textContent = label;
    dom.trackBall.style.background = color.main;
    dom.trackBall.style.color = color.ink;
    dom.trackBall.style.transform = '';

    dom.chuteTrack.classList.remove('is-rolling');
    void dom.chuteTrack.offsetWidth;
    dom.chuteTrack.classList.add('is-rolling');
    dom.gumballMachine.classList.add('is-releasing');

    var runId = ++trackRunId;
    var trackWidth = dom.chuteTrack.clientWidth || 300;
    var ballWidth = dom.trackBall.offsetWidth || 54;

    // 计算从轨道起点到落球点的真实位移（轨道本身旋转了 6.5°，需要换算到局部坐标）
    var ballRect = dom.trackBall.getBoundingClientRect();
    var exitRect = dom.winnerExit.getBoundingClientRect();
    var screenDx = (exitRect.left + exitRect.width / 2) - (ballRect.left + ballRect.width / 2);
    var screenDy = (exitRect.top + exitRect.height / 2) - (ballRect.top + ballRect.height / 2);
    var angle = 6.5 * Math.PI / 180;
    var dx = Math.round(screenDx * Math.cos(angle) + screenDy * Math.sin(angle));
    var dy = Math.round(-screenDx * Math.sin(angle) + screenDy * Math.cos(angle));
    var rollDx = Math.max(80, trackWidth - ballWidth - 10);
    var finished = false;

    // 滚动时每小段给一声轻响，滚完落地前再“咚”一下
    audioPop();
    [260, 520, 760].forEach(function (delay) {
      setPhaseTimer('rollTick' + delay, function () {
        if (phase === 'revealing' && runId === trackRunId) { audioClick(); }
      }, delay);
    });

    function finishOnce() {
      if (finished || runId !== trackRunId) { return; }
      finished = true;
      trackAnimation = null;
      finishTrackRoll();
    }

    if (dom.trackBall.animate) {
      try {
        trackAnimation = dom.trackBall.animate([
          { transform: 'translate3d(0, 6px, 0) rotate(0deg) scale(.4)', opacity: 0, offset: 0, easing: 'cubic-bezier(.2,1.4,.4,1)' },
          { transform: 'translate3d(6px, 0, 0) rotate(40deg) scale(1)', opacity: 1, offset: 0.09, easing: 'linear' },
          { transform: 'translate3d(' + Math.round(rollDx * 0.55) + 'px, 2px, 0) rotate(280deg) scale(1)', offset: 0.34, easing: 'linear' },
          { transform: 'translate3d(' + rollDx + 'px, 1px, 0) rotate(520deg) scale(1)', offset: 0.55, easing: 'ease-out' },
          { transform: 'translate3d(' + (rollDx + 8) + 'px, -10px, 0) rotate(570deg) scale(1)', offset: 0.63, easing: 'cubic-bezier(.5,0,.8,.6)' },
          { transform: 'translate3d(' + dx + 'px, ' + dy + 'px, 0) rotate(700deg) scale(1.18, .8)', offset: 0.84, easing: 'cubic-bezier(.2,.8,.3,1)' },
          { transform: 'translate3d(' + dx + 'px, ' + (dy - 30) + 'px, 0) rotate(730deg) scale(1)', offset: 0.92, easing: 'ease-in' },
          { transform: 'translate3d(' + dx + 'px, ' + dy + 'px, 0) rotate(740deg) scale(1.1, .9)', offset: 1 }
        ], {
          duration: 1680,
          fill: 'forwards'
        });
        trackAnimation.onfinish = finishOnce;
      } catch (err) {
        trackAnimation = null;
      }
    }

    if (!trackAnimation) {
      dom.trackBall.style.transform = 'translate3d(' + dx + 'px, ' + dy + 'px, 0) rotate(740deg)';
      setPhaseTimer('trackFallback', finishOnce, 1680);
    }
  }

  function startReveal() {
    if (phase !== 'slowing' || !currentRound) { return; }

    phase = 'revealing';
    clearPhaseTimer('slowEnd');
    audioStopHeartbeat();

    dom.gumballMachine.classList.remove('is-slowing');
    dom.gumballMachine.classList.add('is-revealing');
    setText(dom.machineStatusText, '中奖球要滚出来啦');
    setText(dom.drawButtonLabel, '开球中');

    dom.winnerSpotlight.classList.remove('is-visible');
    setPhaseTimer('spotlightHide', function () {
      dom.winnerSpotlight.hidden = true;
    }, 280);

    // 先收起揭晓层：球滚出来、落地开花之后才展示名字
    dom.revealLayer.classList.remove('is-visible');
    dom.revealLayer.hidden = true;
    clearNode(dom.revealGrid);

    var count = currentRound.winners.length;
    dom.revealGrid.setAttribute('data-layout', layoutForCount(count));
    revealIndex = 0;

    rollTrackBall();
  }

  function buildWinnerCards(winners) {
    clearNode(dom.winnerCards);
    var fragment = doc.createDocumentFragment();
    var template = dom.winnerCardTemplate;
    var i;

    for (i = 0; i < winners.length; i += 1) {
      var winner = winners[i];
      var card;

      if (template && template.content && template.content.firstElementChild) {
        card = template.content.firstElementChild.cloneNode(true);
      } else if (template && template.firstElementChild) {
        card = template.firstElementChild.cloneNode(true);
      } else {
        card = doc.createElement('article');
        card.className = 'winner-card';
        var indexNode = doc.createElement('span');
        indexNode.className = 'winner-card-index';
        var nameNode = doc.createElement('strong');
        nameNode.className = 'winner-name';
        var deptNode = doc.createElement('span');
        deptNode.className = 'winner-department';
        var noNode = doc.createElement('span');
        noNode.className = 'winner-employee-no';
        card.appendChild(indexNode);
        card.appendChild(nameNode);
        card.appendChild(deptNode);
        card.appendChild(noNode);
      }

      var indexEl = card.querySelector('.winner-card-index');
      var nameEl = card.querySelector('.winner-name');
      var deptEl = card.querySelector('.winner-department');
      var noEl = card.querySelector('.winner-employee-no');

      setText(indexEl, pad2(i + 1));
      setText(nameEl, winner.empName || winner.name || '幸运儿');
      setText(deptEl, winner.dept || winner.department || '');

      if (noEl) {
        if (winner.empNo) {
          noEl.hidden = false;
          setText(noEl, '工号 ' + winner.empNo);
        } else {
          noEl.hidden = true;
          setText(noEl, '');
        }
      }

      fragment.appendChild(card);
    }

    dom.winnerCards.appendChild(fragment);
    dom.winnerCards.setAttribute('data-layout', layoutForCount(winners.length));
  }

  function openWinnerModal() {
    if (phase !== 'revealing' || !currentRound) { return; }

    phase = 'ticket';
    var round = currentRound;
    var winners = round.winners;
    var state = getState();
    var level = round.level || '幸运奖';
    var isGrand = level === '特等奖' || String(level).indexOf('特等奖') >= 0;

    setText(dom.winnerModalTitle, level + ' · 好运中奖票');
    setText(dom.winnerPrizeLevel, level);
    setText(dom.winnerPrizeName, round.prizeName);
    setText(dom.winnerPrizeDescription, round.description || '');
    setPrizeImage(dom.winnerPrizeImage, dom.winnerPrizePlaceholder, round.image, round.prizeName);

    buildWinnerCards(winners);

    var congrats = state.congrats || {};
    var greeting = congrats[level];
    setText(dom.winnerGreeting, valueOrDefault(greeting, DEFAULT_GREETING));
    setText(
      dom.winnerRoundMeta,
      '第 ' + pad2(round.roundNo) + ' 轮 · 共 ' + winners.length + ' 人中奖'
    );

    var firstName = winners[0].empName || winners[0].name || '幸运儿';
    setText(dom.stageTicketPrize, round.prizeName);
    setText(
      dom.stageTicketName,
      winners.length > 1 ? firstName + ' 等 ' + winners.length + ' 人' : firstName
    );
    dom.stageTicket.hidden = false;
    dom.stageTicket.classList.remove('is-printed');
    void dom.stageTicket.offsetWidth;
    dom.stageTicket.classList.add('is-printed');

    setText(dom.machineStatusText, '奖票已打印，好运请查收');
    setText(dom.drawButtonLabel, '下一轮');

    openLayer(dom.winnerModal);
    modalOpenedAt = nowMs();
    spaceNeedRelease = !!keysDown.Space;

    startConfetti(isGrand);
    audioTicketPrint();
    setPhaseTimer('winChord', audioWinChord, 220);

    if (isGrand) {
      dom.stageView.classList.add('is-grand');
      audioGrandRumble();
      setPhaseTimer('grandLight', function () {
        dom.stageView.classList.remove('is-grand');
      }, 2000);
    }
  }

  function closeWinnerModal() {
    if (dom.winnerModal.hidden && phase !== 'ticket') { return; }

    closeLayer(dom.winnerModal);
    clearPhaseTimers();
    cancelTrackAnimation();
    audioStopHeartbeat();

    dom.winnerCards.textContent = '';
    clearNode(dom.winnerCards);
    clearNode(dom.revealGrid);

    resetTransientVisuals();

    phase = 'idle';
    currentRound = null;
    winnerBallIds = {};
    dataDirty = false;
    closeLockUntil = nowMs() + 600;
    spaceNeedRelease = !!keysDown.Space;

    refreshStageData();
  }

  /* ---------------- Winner drawer ---------------- */

  function formatWinnerTime(value) {
    if (!value) { return ''; }
    var date = new Date(value);
    if (isNaN(date.getTime()) && typeof value === 'string') {
      date = new Date(value.replace(/-/g, '/'));
    }
    if (isNaN(date.getTime())) { return String(value); }

    var year = date.getFullYear();
    var month = pad2(date.getMonth() + 1);
    var day = pad2(date.getDate());
    var hour = pad2(date.getHours());
    var minute = pad2(date.getMinutes());
    return year + '.' + month + '.' + day + ' ' + hour + ':' + minute;
  }

  function renderWinnerDrawer() {
    var state = getState();
    var winners = state.winners || [];
    setText(dom.winnerDrawerCount, '已产生 ' + winners.length + ' 位幸运儿');

    if (!winners.length) {
      clearNode(dom.winnerList);
      dom.winnerList.hidden = true;
      dom.winnerDrawerEmpty.hidden = false;
      return;
    }

    dom.winnerList.hidden = false;
    dom.winnerDrawerEmpty.hidden = true;

    var groups = [];
    var groupMap = {};
    var i;

    for (i = 0; i < winners.length; i += 1) {
      var winner = winners[i] || {};
      var roundKey = winner.round != null ? String(winner.round) : 'unknown-' + i;
      var mapKey = 'r' + roundKey;
      var group = groupMap[mapKey];

      if (!group) {
        group = {
          round: winner.round,
          level: winner.level || '',
          prizeName: winner.prizeName || '',
          time: winner.time || '',
          items: []
        };
        groupMap[mapKey] = group;
        groups.push(group);
      }

      group.items.push(winner);
    }

    groups.sort(function (a, b) {
      return toInt(b.round, 0) - toInt(a.round, 0);
    });

    clearNode(dom.winnerList);

    for (i = 0; i < groups.length; i += 1) {
      var group = groups[i];
      var section = doc.createElement('section');
      section.className = 'winner-round';

      var header = doc.createElement('header');
      header.className = 'winner-round-head';

      var roundNo = doc.createElement('span');
      roundNo.className = 'winner-round-no';
      roundNo.textContent = '第 ' + pad2(toInt(group.round, i + 1)) + ' 轮';

      var roundLevel = doc.createElement('span');
      roundLevel.className = 'winner-round-level';
      roundLevel.textContent = (group.level || '幸运奖') + ' · ' + (group.prizeName || '神秘奖品');

      var roundTime = doc.createElement('span');
      roundTime.className = 'winner-round-time';
      roundTime.textContent = formatWinnerTime(group.time);

      header.appendChild(roundNo);
      header.appendChild(roundLevel);
      header.appendChild(roundTime);

      var list = doc.createElement('ul');
      list.className = 'winner-round-list';

      var j;
      for (j = 0; j < group.items.length; j += 1) {
        var item = doc.createElement('li');
        var name = doc.createElement('strong');
        var dept = doc.createElement('span');
        var winner = group.items[j];

        name.textContent = winner.empName || winner.name || '幸运儿';
        dept.textContent = winner.dept || winner.department || '';
        item.appendChild(name);
        item.appendChild(dept);
        list.appendChild(item);
      }

      section.appendChild(header);
      section.appendChild(list);
      dom.winnerList.appendChild(section);
    }
  }

  function openWinnerDrawer() {
    renderWinnerDrawer();
    openLayer(dom.winnerDrawer);
  }

  /* ---------------- Fullscreen ---------------- */

  function updateFullscreenIcon() {
    var full = !!(doc.fullscreenElement || doc.webkitFullscreenElement);
    dom.fullscreenOpenIcon.hidden = full;
    dom.fullscreenCloseIcon.hidden = !full;
    dom.fullscreenButton.setAttribute('aria-label', full ? '退出全屏' : '进入全屏');
  }

  function toggleFullscreen() {
    var full = !!(doc.fullscreenElement || doc.webkitFullscreenElement);
    var root = doc.documentElement;

    if (!full) {
      var request = root.requestFullscreen || root.webkitRequestFullscreen;
      if (!request) {
        showToast('当前浏览器不支持全屏模式', 'error');
        return;
      }
      try {
        var result = request.call(root);
        if (result && typeof result.catch === 'function') {
          result.catch(function () {
            showToast('全屏没有打开，请检查浏览器权限', 'error');
          });
        }
      } catch (err) {
        showToast('全屏没有打开，请检查浏览器权限', 'error');
      }
    } else {
      var exit = doc.exitFullscreen || doc.webkitExitFullscreen;
      if (exit) {
        try {
          var exitResult = exit.call(doc);
          if (exitResult && typeof exitResult.catch === 'function') {
            exitResult.catch(function () {});
          }
        } catch (err2) {}
      }
    }
  }

  /* ---------------- Draw actions and keyboard ---------------- */

  function handleDrawAction() {
    if (nowMs() < closeLockUntil) { return; }
    if (phase === 'ended') { return; }

    if (phase === 'spinning') {
      requestStop(false);
      return;
    }

    if (phase !== 'idle') { return; }

    var state = getState();
    var list = orderedPrizes();
    var done = allPrizesExhausted(list);
    var eligible = eligibleCount();
    var reason = getBlockReason(list, done, eligible);

    if (done) { return; }

    if (reason) {
      audioDeny();
      openEmptyModal(reason);
      return;
    }

    startSpin();
  }

  function onDrawButtonClick() {
    audioUnlock();
    audioClick();
    handleDrawAction();
  }

  function cancelResetHold() {
    if (rHoldTimer) {
      win.clearTimeout(rHoldTimer);
      rHoldTimer = 0;
    }
  }

  function performResetAll() {
    var hadModalOpen = !dom.winnerModal.hidden;
    closeLayer(dom.winnerModal);
    closeLayer(dom.emptyModal);

    clearSpinUiTimer();
    clearPhaseTimers();
    cancelTrackAnimation();
    audioStopContinuous();
    stopConfetti();

    phase = 'idle';
    currentRound = null;
    winnerBallIds = {};
    currentPrizeId = null;
    renderedPrizeSignature = null;
    renderedPrizeId = null;
    observedDefaultMode = null;
    balls = [];
    dataDirty = false;
    closeLockUntil = 0;

    resetTransientVisuals();

    if (win.Store && typeof win.Store.resetAll === 'function') {
      win.Store.resetAll();
    }

    var settings = getSettings();
    mode = settings.defaultMode === 'bag' ? 'bag' : 'tier';
    observedDefaultMode = mode;

    refreshStageData();
    renderWinnerDrawer();

    if (hadModalOpen) {
      modalOpenedAt = 0;
    }

    showToast('已恢复示例数据', 'ok');
  }

  function startResetHold() {
    if (rHoldTimer || isAdminView() || isOverlayOpen() && !dom.winnerModal.hidden) {
      return;
    }

    rHoldTimer = win.setTimeout(function () {
      rHoldTimer = 0;
      var confirmed = win.confirm('确定要清空全部抽奖数据并恢复示例名单吗？');
      if (confirmed) {
        performResetAll();
      }
    }, 3000);
  }

  function onKeyDown(event) {
    if (isAdminView()) { return; }
    if (isTypingTarget(event.target)) { return; }
    if (event.ctrlKey || event.metaKey || event.altKey) { return; }

    var key = event.key || '';
    var code = event.code || '';
    var isSpace = code === 'Space' || key === ' ' || key === 'Spacebar';
    var isLeft = key === 'ArrowLeft' || key === 'Left';
    var isRight = key === 'ArrowRight' || key === 'Right';
    var isEnter = key === 'Enter' || code === 'Enter';
    var lowerKey = key.length === 1 ? key.toLowerCase() : '';

    if (isSpace) {
      event.preventDefault();
      if (event.repeat) { return; }
      keysDown.Space = true;

      if (isOverlayOpen()) { return; }
      if (spaceNeedRelease || nowMs() < closeLockUntil) { return; }
      handleDrawAction();
      return;
    }

    if (isLeft || isRight) {
      if (event.repeat) { return; }
      if (phase !== 'idle' || isOverlayOpen()) { return; }
      event.preventDefault();
      audioUnlock();
      audioClick();
      switchPrize(isLeft ? -1 : 1);
      return;
    }

    if (isEnter) {
      if (!dom.winnerModal.hidden) {
        event.preventDefault();
        if (event.repeat) { return; }
        if (nowMs() - modalOpenedAt < 300) { return; }
        audioClick();
        closeWinnerModal();
      }
      return;
    }

    if (lowerKey === 'v' || code === 'KeyV') {
      if (event.repeat) { return; }
      toggleSound();
      return;
    }

    if (lowerKey === 'm' || code === 'KeyM') {
      if (event.repeat) { return; }
      mode = mode === 'tier' ? 'bag' : 'tier';
      setText(dom.prizeModeLabel, mode === 'bag' ? '随机福袋' : '按奖项逐轮');
      audioUnlock();
      audioClick();
      showToast(
        mode === 'bag' ? '已切换为随机福袋模式，惊喜随机掉落。' : '已切换为按奖项逐轮抽取。',
        'ok'
      );
      return;
    }

    if (lowerKey === 'r' || code === 'KeyR') {
      if (event.repeat) { return; }
      startResetHold();
    }
  }

  function onKeyUp(event) {
    var key = event.key || '';
    var code = event.code || '';
    var isSpace = code === 'Space' || key === ' ' || key === 'Spacebar';
    var isR = key.length === 1 ? key.toLowerCase() === 'r' : code === 'KeyR';

    if (isSpace) {
      keysDown.Space = false;
      spaceNeedRelease = false;
    }
    if (isR) {
      cancelResetHold();
    }
  }

  function onWindowBlur() {
    if (keysDown.Space) {
      spaceNeedRelease = true;
    }
    keysDown.Space = false;
    cancelResetHold();
  }

  /* ---------------- Main loop and view lifecycle ---------------- */

  function frame(ts) {
    rafId = 0;
    if (isAdminView()) { return; }

    if (!lastFrameTs) { lastFrameTs = ts; }
    var delta = ts - lastFrameTs;
    lastFrameTs = ts;
    if (!isFinite(delta) || delta < 0) { delta = 16; }
    delta = Math.min(delta, 48);

    var step = delta / 16.6667;
    if (step > 2.2) { step = 2.2; }
    var now = nowMs();

    updatePhysics(now, step);
    if (phase === 'slowing') { updateSpotlight(); }
    drawBalls(now);
    updateConfetti(now, step);

    rafId = requestFrame(frame);
  }

  function startLoop() {
    if (rafId || isAdminView()) { return; }
    lastFrameTs = 0;
    rafId = requestFrame(frame);
  }

  function stopLoop() {
    if (rafId) {
      cancelFrame(rafId);
      rafId = 0;
    }
    lastFrameTs = 0;
  }

  function syncView() {
    var admin = isAdminView();

    if (admin) {
      if (currentViewAdmin === true) { return; }
      currentViewAdmin = true;
      stopLoop();
      cancelResetHold();
      audioStopContinuous();
      return;
    }

    if (currentViewAdmin === false) { return; }
    currentViewAdmin = false;

    if (phase === 'idle' || phase === 'ended') {
      refreshStageData();
    }
    startLoop();

    if (phase === 'spinning' && isSoundEnabled()) {
      audioStartSpin();
    } else if (phase === 'slowing' && isSoundEnabled()) {
      audioStartHeartbeat();
    }
  }

  function onStoreChange() {
    syncSoundFromStore();

    if (!dom.winnerDrawer.hidden) {
      renderWinnerDrawer();
    }

    if (phase === 'idle' || phase === 'ended') {
      refreshStageData();
    } else {
      dataDirty = true;
    }
  }

  /* ---------------- Events and init ---------------- */

  function bindEvents() {
    dom.drawButton.addEventListener('click', onDrawButtonClick);

    dom.prizePrev.addEventListener('click', function () {
      audioUnlock();
      audioClick();
      switchPrize(-1);
    });
    dom.prizeNext.addEventListener('click', function () {
      audioUnlock();
      audioClick();
      switchPrize(1);
    });

    dom.soundToggle.addEventListener('click', function () {
      audioUnlock();
      toggleSound();
    });

    dom.fullscreenButton.addEventListener('click', function () {
      audioUnlock();
      audioClick();
      toggleFullscreen();
    });
    doc.addEventListener('fullscreenchange', updateFullscreenIcon);
    doc.addEventListener('webkitfullscreenchange', updateFullscreenIcon);

    dom.winnerListButton.addEventListener('click', function () {
      audioUnlock();
      audioClick();
      openWinnerDrawer();
    });
    dom.winnerDrawerClose.addEventListener('click', function () {
      audioClick();
      closeLayer(dom.winnerDrawer);
    });
    dom.winnerDrawerBackdrop.addEventListener('click', function () {
      closeLayer(dom.winnerDrawer);
    });

    dom.winnerNext.addEventListener('click', function () {
      audioClick();
      closeWinnerModal();
    });
    dom.winnerModalClose.addEventListener('click', function () {
      audioClick();
      closeWinnerModal();
    });
    dom.winnerModalBackdrop.addEventListener('click', function () {
      closeWinnerModal();
    });

    dom.emptyClose.addEventListener('click', function () {
      audioClick();
      closeLayer(dom.emptyModal);
    });
    dom.emptyModalBackdrop.addEventListener('click', function () {
      closeLayer(dom.emptyModal);
    });
    dom.emptyGoImport.addEventListener('click', function () {
      closeLayer(dom.emptyModal);
      win.location.hash = '#/admin';
    });

    doc.addEventListener('keydown', onKeyDown);
    doc.addEventListener('keyup', onKeyUp);
    win.addEventListener('blur', onWindowBlur);

    doc.addEventListener('pointerdown', function () {
      if (isSoundEnabled()) { audioUnlock(); }
    });
    doc.addEventListener('keydown', function () {
      if (isSoundEnabled()) { audioUnlock(); }
    });

    win.addEventListener('resize', resizeConfetti);
    var fitTimer = 0;
    win.addEventListener('resize', function () {
      if (fitTimer) { return; }
      fitTimer = win.setTimeout(function () {
        fitTimer = 0;
        if (!isAdminView()) { fitStage(); }
      }, 80);
    });
    win.addEventListener('hashchange', syncView);

    if (win.MutationObserver && doc.body) {
      var observer = new win.MutationObserver(function () {
        syncView();
      });
      observer.observe(doc.body, { attributes: true, attributeFilter: ['data-view'] });
    }

    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) {
        cancelResetHold();
      } else {
        lastFrameTs = 0;
      }
    });

    if (win.Store && typeof win.Store.subscribe === 'function') {
      win.Store.subscribe(onStoreChange);
    }
  }

  function init() {
    cacheDom();
    captureDefaultCopy();

    if (dom.ballCanvas && dom.ballCanvas.getContext) {
      ballCtx = dom.ballCanvas.getContext('2d');
    }

    resizeConfetti();
    bindEvents();
    updateFullscreenIcon();

    if (win.Store) {
      refreshStageData();
      renderWinnerDrawer();
    }

    syncView();
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
