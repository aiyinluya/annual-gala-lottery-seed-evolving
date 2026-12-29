(function () {
  'use strict';

  var STORAGE_KEY = 'zero-gumball-lottery-v1';
  var DEFAULT = window.DEFAULT_LOTTERY_DATA || {};
  var REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  var EXPORT_HEADERS = [
    '序号', '轮次', '中奖时间', '奖项', '奖品',
    '姓名', '工号', '部门', '领取签字', '备注'
  ];

  function uid(prefix) {
    return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function nowText() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }

  function timestampName() {
    var d = new Date();
    return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) +
      '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds());
  }

  function asText(v) {
    if (v === undefined || v === null) return '';
    return String(v);
  }

  function cleanText(v) {
    return asText(v).trim();
  }

  function positiveInt(v, fallback) {
    var n = Math.floor(Number(v));
    if (!Number.isFinite(n) || n < 1) n = fallback;
    if (!Number.isFinite(n) || n < 1) n = 1;
    return Math.floor(n);
  }

  function parseRate(v, fallback) {
    if (typeof v === 'string') {
      v = v.replace(/[%％]/g, '').trim();
    }
    if (v === undefined || v === null || v === '') return fallback;
    var n = parseFloat(v);
    if (!Number.isFinite(n) || n < 0) return fallback;
    return n;
  }

  function normalizeEmployee(e) {
    e = e && typeof e === 'object' ? e : {};
    var empNo = cleanText(e.empNo);
    var id = cleanText(e.id);
    if (!id) id = empNo ? 'no_' + empNo : uid('emp');
    return {
      id: id,
      empNo: empNo,
      name: cleanText(e.name),
      dept: asText(e.dept),
      note: asText(e.note),
      active: e.active === false ? false : true
    };
  }

  function normalizePrize(p) {
    p = p && typeof p === 'object' ? p : {};
    return {
      id: cleanText(p.id) || uid('prize'),
      level: cleanText(p.level) || '奖品',
      name: cleanText(p.name),
      qty: positiveInt(p.qty, 1),
      perRound: positiveInt(p.perRound, 1),
      rate: parseRate(p.rate, 1),
      image: asText(p.image),
      desc: asText(p.desc)
    };
  }

  function normalizeWinner(w) {
    w = w && typeof w === 'object' ? w : {};
    var round = Math.floor(Number(w.round));
    if (!Number.isFinite(round) || round < 0) round = 0;
    return {
      id: cleanText(w.id) || uid('win'),
      round: round,
      time: asText(w.time),
      prizeId: asText(w.prizeId),
      level: asText(w.level),
      prizeName: asText(w.prizeName),
      image: asText(w.image),
      empId: asText(w.empId),
      empName: asText(w.empName),
      empNo: asText(w.empNo),
      dept: asText(w.dept)
    };
  }

  function defaultSettings() {
    var theme = DEFAULT.theme && typeof DEFAULT.theme === 'object' ? DEFAULT.theme : {};
    return {
      title: typeof theme.title === 'string' ? theme.title : '零点扭蛋局',
      subtitle: asText(theme.english),
      idleMessage: asText(theme.idle),
      endingMessage: asText(theme.closing),
      defaultMode: 'tier',
      removeWinner: true,
      sound: true
    };
  }

  function buildDefaultState() {
    var employees = Array.isArray(DEFAULT.employees) ? DEFAULT.employees : [];
    var prizes = Array.isArray(DEFAULT.prizes) ? DEFAULT.prizes : [];
    return {
      settings: defaultSettings(),
      congrats: Object.assign({}, DEFAULT.congrats && typeof DEFAULT.congrats === 'object' ? DEFAULT.congrats : {}),
      employees: employees.map(normalizeEmployee),
      prizes: prizes.map(normalizePrize),
      winners: [],
      roundSeq: 0,
      fixed: {
        prizeId: '',
        level: '',
        empId: '',
        empName: '',
        lock: false
      }
    };
  }

  function normalizeSettings(src, base) {
    var s = src && typeof src === 'object' ? src : {};
    return {
      title: typeof s.title === 'string' ? s.title : base.title,
      subtitle: typeof s.subtitle === 'string' ? s.subtitle : base.subtitle,
      idleMessage: typeof s.idleMessage === 'string' ? s.idleMessage : base.idleMessage,
      endingMessage: typeof s.endingMessage === 'string' ? s.endingMessage : base.endingMessage,
      defaultMode: s.defaultMode === 'bag' || s.defaultMode === 'tier' ? s.defaultMode : base.defaultMode,
      removeWinner: typeof s.removeWinner === 'boolean' ? s.removeWinner : base.removeWinner,
      sound: typeof s.sound === 'boolean' ? s.sound : base.sound
    };
  }

  function maxWinnerRound(winners) {
    var max = 0;
    for (var i = 0; i < winners.length; i++) {
      var r = Number(winners[i].round);
      if (Number.isFinite(r) && r > max) max = r;
    }
    return max;
  }

  function normalizeState(parsed) {
    var base = buildDefaultState();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return base;

    var employees;
    if (Array.isArray(parsed.employees)) {
      employees = parsed.employees.map(normalizeEmployee);
    } else if (parsed.employees === undefined) {
      employees = base.employees;
    } else {
      employees = [];
    }

    var prizes;
    if (Array.isArray(parsed.prizes)) {
      prizes = parsed.prizes.map(normalizePrize);
    } else if (parsed.prizes === undefined) {
      prizes = base.prizes;
    } else {
      prizes = [];
    }

    var winners = Array.isArray(parsed.winners) ? parsed.winners.map(normalizeWinner) : [];
    var roundSeq;
    if (parsed.roundSeq === undefined || parsed.roundSeq === null || parsed.roundSeq === '') {
      roundSeq = maxWinnerRound(winners);
    } else {
      roundSeq = Math.floor(Number(parsed.roundSeq));
      if (!Number.isFinite(roundSeq) || roundSeq < 0) roundSeq = maxWinnerRound(winners);
    }

    var congrats = Object.assign({}, base.congrats);
    var congratsSource = parsed.congrats;
    if ((!congratsSource || typeof congratsSource !== 'object') &&
        parsed.settings && typeof parsed.settings === 'object' &&
        parsed.settings.congrats && typeof parsed.settings.congrats === 'object') {
      congratsSource = parsed.settings.congrats;
    }
    if (congratsSource && typeof congratsSource === 'object') {
      Object.keys(congratsSource).forEach(function (key) {
        congrats[key] = asText(congratsSource[key]);
      });
    }

    var f = parsed.fixed && typeof parsed.fixed === 'object' ? parsed.fixed : {};
    return {
      settings: normalizeSettings(parsed.settings, base.settings),
      congrats: congrats,
      employees: employees,
      prizes: prizes,
      winners: winners,
      roundSeq: roundSeq,
      fixed: {
        prizeId: asText(f.prizeId),
        level: asText(f.level),
        empId: asText(f.empId),
        empName: asText(f.empName),
        lock: f.lock === true
      }
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return buildDefaultState();
      return normalizeState(JSON.parse(raw));
    } catch (e) {
      console.warn('读取本地数据失败，使用内置示例数据', e);
      return buildDefaultState();
    }
  }

  var state = loadState();
  var listeners = [];
  var saveTimer = null;

  function emit() {
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i](state);
      } catch (e) {
        console.error(e);
      }
    }
  }

  function showStorageError(e, message) {
    console.error('保存失败（可能是图片过大或本地存储已满）', e);
    if (window.UI && typeof window.UI.toast === 'function') {
      window.UI.toast(message || '本地存储已满，请减少奖品图片数量或大小后重试', 'error');
    }
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      showStorageError(e);
      return false;
    }
  }

  function save() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      saveTimer = null;
      persist();
      emit();
    }, 60);
  }

  function saveNow() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    var ok = persist();
    emit();
    return ok;
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return function () {};
    listeners.push(fn);
    return function () {
      var i = listeners.indexOf(fn);
      if (i >= 0) listeners.splice(i, 1);
    };
  }

  function getState() {
    return state;
  }

  function resetAll() {
    state = buildDefaultState();
    save();
    return state;
  }

  function orderedPrizes() {
    return state.prizes.slice().reverse();
  }

  function findPrize(prizeId) {
    for (var i = 0; i < state.prizes.length; i++) {
      if (state.prizes[i].id === prizeId) return state.prizes[i];
    }
    return null;
  }

  function prizeWonCount(prizeId) {
    var count = 0;
    for (var i = 0; i < state.winners.length; i++) {
      if (state.winners[i].prizeId === prizeId) count++;
    }
    return count;
  }

  function prizeRemaining(prizeOrId) {
    var prize;
    if (prizeOrId && typeof prizeOrId === 'object') {
      prize = prizeOrId;
    } else {
      prize = findPrize(prizeOrId);
    }
    if (!prize) return 0;
    var qty = Number(prize.qty);
    if (!Number.isFinite(qty)) qty = 0;
    return Math.max(0, qty - prizeWonCount(prize.id));
  }

  function employeeWon(empId) {
    for (var i = 0; i < state.winners.length; i++) {
      if (state.winners[i].empId === empId) return true;
    }
    return false;
  }

  function eligibleCount() {
    var count = 0;
    for (var i = 0; i < state.employees.length; i++) {
      var emp = state.employees[i];
      if (emp.active === false) continue;
      if (state.settings.removeWinner && employeeWon(emp.id)) continue;
      count++;
    }
    return count;
  }

  function resolveFixedPrize() {
    var f = state.fixed;
    if (!f) return null;
    var i;
    if (f.prizeId) {
      for (i = 0; i < state.prizes.length; i++) {
        if (state.prizes[i].id === f.prizeId) return state.prizes[i];
      }
    }
    if (f.level) {
      for (i = 0; i < state.prizes.length; i++) {
        if (state.prizes[i].level === f.level) return state.prizes[i];
      }
    }
    return null;
  }

  function resolveFixedEmployee() {
    var f = state.fixed;
    if (!f) return null;
    var i;
    if (f.empId) {
      for (i = 0; i < state.employees.length; i++) {
        if (state.employees[i].id === f.empId) return state.employees[i];
      }
    }
    if (f.empName) {
      for (i = 0; i < state.employees.length; i++) {
        if (state.employees[i].name === f.empName) return state.employees[i];
      }
    }
    return null;
  }

  function candidatePool(prizeId) {
    var wonIds = {};
    if (state.settings.removeWinner) {
      for (var w = 0; w < state.winners.length; w++) {
        wonIds[state.winners[w].empId] = true;
      }
    }

    var f = state.fixed;
    var reserveOther = false;
    var lockedEmp = null;
    if (f && f.lock && (f.prizeId || f.level)) {
      var fixedPrize = resolveFixedPrize();
      var isCurrent = fixedPrize ? fixedPrize.id === prizeId : f.prizeId === prizeId;
      if (!isCurrent) {
        reserveOther = true;
        lockedEmp = resolveFixedEmployee();
      }
    }

    var pool = [];
    for (var i = 0; i < state.employees.length; i++) {
      var emp = state.employees[i];
      if (emp.active === false) continue;
      if (state.settings.removeWinner && wonIds[emp.id]) continue;
      if (reserveOther) {
        if (lockedEmp && emp.id === lockedEmp.id) continue;
        if (f.empId && emp.id === f.empId) continue;
        if (f.empName && emp.name === f.empName) continue;
      }
      pool.push(emp);
    }
    return pool;
  }

  function cryptoObject() {
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') return window.crypto;
    if (typeof crypto !== 'undefined' && crypto && typeof crypto.getRandomValues === 'function') return crypto;
    return null;
  }

  function randomUint32() {
    var c = cryptoObject();
    if (c) return c.getRandomValues(new Uint32Array(1))[0];
    return Math.floor(Math.random() * 4294967296);
  }

  function secureSample(arr, k) {
    var a = arr.slice();
    k = Math.min(Math.max(0, Math.floor(k) || 0), a.length);
    var maxUint = 0x100000000;
    for (var i = a.length - 1; i > 0; i--) {
      var range = i + 1;
      var limit = Math.floor(maxUint / range) * range;
      var j;
      do {
        j = randomUint32();
      } while (j >= limit);
      j = j % range;
      var tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a.slice(0, k);
  }

  function drawRound(prizeId, count) {
    var prize = findPrize(prizeId);
    if (!prize) return { ok: false, error: '请先选择奖项' };

    var remaining = prize.qty - prizeWonCount(prize.id);
    if (remaining <= 0) return { ok: false, error: '该奖项已抽完' };

    var need = Math.floor(Number(count));
    if (!Number.isFinite(need) || need < 1) need = 1;
    need = Math.min(need, remaining);

    var pool = candidatePool(prize.id);
    var forcedEmp = null;
    var warning = '';
    var f = state.fixed;

    if (f && f.lock) {
      var fixedPrize = resolveFixedPrize();
      var fixedHere = fixedPrize ? fixedPrize.id === prize.id : f.prizeId === prize.id;
      if (fixedHere) {
        var emp = resolveFixedEmployee();
        if (!emp) {
          warning = '指定的中奖人不存在，本轮按随机抽取。';
        } else if (emp.active === false) {
          warning = '指定中奖人「' + emp.name + '」当前为不参与状态，本轮按随机抽取。';
        } else if (employeeWon(emp.id)) {
          warning = '指定中奖人「' + emp.name + '」已有中奖记录，本轮按随机抽取。';
        } else {
          forcedEmp = emp;
        }
      }
    }

    if (!pool.length) {
      return { ok: false, error: '可参与抽奖的人员不足（可能都已中奖）' };
    }

    need = Math.min(need, pool.length);
    var picked = secureSample(pool, need);

    if (forcedEmp && need > 0) {
      var forcedIndex = -1;
      for (var p = 0; p < picked.length; p++) {
        if (picked[p].id === forcedEmp.id) {
          forcedIndex = p;
          break;
        }
      }
      if (forcedIndex >= 0) picked.splice(forcedIndex, 1);
      else picked.pop();
      picked.push(forcedEmp);
    }

    state.roundSeq = (Number(state.roundSeq) || 0) + 1;
    var round = state.roundSeq;
    var time = nowText();
    var records = [];
    for (var i = 0; i < picked.length; i++) {
      var winnerEmp = picked[i];
      records.push({
        id: uid('win'),
        round: round,
        time: time,
        prizeId: prize.id,
        level: prize.level,
        prizeName: prize.name,
        image: prize.image || '',
        empId: winnerEmp.id,
        empName: winnerEmp.name,
        empNo: winnerEmp.empNo || '',
        dept: winnerEmp.dept || ''
      });
    }
    for (var r = 0; r < records.length; r++) state.winners.push(records[r]);
    save();
    return { ok: true, winners: records, warning: warning };
  }

  function pickBagPrize() {
    var available = [];
    for (var i = 0; i < state.prizes.length; i++) {
      if (prizeRemaining(state.prizes[i]) > 0) available.push(state.prizes[i]);
    }
    if (!available.length) return null;

    var total = 0;
    for (var j = 0; j < available.length; j++) {
      total += Math.max(0, parseRate(available[j].rate, 0));
    }
    if (total <= 0) return secureSample(available, 1)[0];

    var rnd = randomUint32() / 4294967296 * total;
    var acc = 0;
    for (var k = 0; k < available.length; k++) {
      var weight = Math.max(0, parseRate(available[k].rate, 0));
      if (weight <= 0) continue;
      acc += weight;
      if (rnd < acc) return available[k];
    }
    for (var m = available.length - 1; m >= 0; m--) {
      if (parseRate(available[m].rate, 0) > 0) return available[m];
    }
    return available[available.length - 1];
  }

  function undoLastRound() {
    if (!state.winners.length) return 0;
    var maxRound = maxWinnerRound(state.winners);
    var before = state.winners.length;
    state.winners = state.winners.filter(function (w) {
      return w.round !== maxRound;
    });
    state.roundSeq = maxWinnerRound(state.winners);
    save();
    return before - state.winners.length;
  }

  function resetWinners() {
    state.winners = [];
    state.roundSeq = 0;
    save();
  }

  function findEmployeeForUpsert(empNo, name) {
    var i;
    if (empNo) {
      for (i = 0; i < state.employees.length; i++) {
        if (state.employees[i].empNo === empNo) return state.employees[i];
      }
      return null;
    }
    if (name) {
      for (i = 0; i < state.employees.length; i++) {
        if (state.employees[i].name === name) return state.employees[i];
      }
    }
    return null;
  }

  function upsertEmployeeRecord(data) {
    data = data && typeof data === 'object' ? data : {};
    var empNo = cleanText(data.empNo);
    var name = cleanText(data.name);
    var exist = findEmployeeForUpsert(empNo, name);

    if (exist) {
      if (data.empNo !== undefined) exist.empNo = empNo;
      if (data.name !== undefined) exist.name = name;
      if (data.dept !== undefined) exist.dept = asText(data.dept);
      if (data.note !== undefined) exist.note = asText(data.note);
      if (data.active !== undefined) exist.active = !!data.active;
      return 'updated';
    }

    state.employees.push({
      id: empNo ? 'no_' + empNo : uid('emp'),
      empNo: empNo,
      name: name,
      dept: asText(data.dept),
      note: asText(data.note),
      active: data.active === false ? false : true
    });
    return 'added';
  }

  function upsertEmployee(data) {
    var result = upsertEmployeeRecord(data);
    save();
    return result;
  }

  function setEmployeeActive(id, active) {
    for (var i = 0; i < state.employees.length; i++) {
      if (state.employees[i].id === id) {
        state.employees[i].active = !!active;
        break;
      }
    }
    return saveNow();
  }

  function deleteEmployee(id) {
    state.employees = state.employees.filter(function (e) {
      return e.id !== id;
    });
    save();
  }

  function clearEmployees() {
    state.employees = [];
    save();
  }

  function makePrize(data, id) {
    data = data && typeof data === 'object' ? data : {};
    var qty = positiveInt(data.qty, 1);
    return {
      id: id || uid('prize'),
      level: cleanText(data.level) || '奖品',
      name: cleanText(data.name),
      qty: qty,
      perRound: positiveInt(data.perRound, qty),
      rate: parseRate(data.rate, 1),
      image: asText(data.image),
      desc: asText(data.desc)
    };
  }

  function addPrize(data) {
    var prize = makePrize(data, uid('prize'));
    state.prizes.push(prize);
    save();
    return prize;
  }

  function deletePrize(id) {
    state.prizes = state.prizes.filter(function (p) {
      return p.id !== id;
    });
    save();
  }

  function clearPrizes() {
    state.prizes = [];
    save();
  }

  function updateSettings(patch) {
    patch = patch && typeof patch === 'object' ? patch : {};
    var settingsPatch = {};
    Object.keys(patch).forEach(function (key) {
      if (key === 'congrats') {
        if (patch.congrats && typeof patch.congrats === 'object') {
          state.congrats = Object.assign({}, state.congrats, patch.congrats);
        }
      } else {
        settingsPatch[key] = patch[key];
      }
    });
    Object.assign(state.settings, settingsPatch);
    save();
  }

  function saveFixed(patch) {
    state.fixed = Object.assign({}, state.fixed, patch && typeof patch === 'object' ? patch : {});
    save();
  }

  function normHeader(v) {
    return asText(v).trim().toLowerCase().replace(/[\s\*（）\(\)\/\\:：%％]/g, '');
  }

  function matchColumn(headers, aliases) {
    var normed = headers.map(normHeader);
    for (var a = 0; a < aliases.length; a++) {
      var alias = normHeader(aliases[a]);
      for (var i = 0; i < normed.length; i++) {
        var h = normed[i];
        if (h && (h === alias || h.indexOf(alias) >= 0)) return i;
      }
    }
    return -1;
  }

  function parseActiveValue(v) {
    var s = asText(v).trim().toLowerCase();
    if (!s) return true;
    var inactiveHints = [
      '不参与', '不参加', '不抽奖', '不进入', '排除', '回避', '离职', '请假',
      '缺席', '外派', '嘉宾', '工作人员', '主持', '否', 'false', 'inactive',
      'exclude', 'no'
    ];
    for (var i = 0; i < inactiveHints.length; i++) {
      if (s.indexOf(inactiveHints[i].toLowerCase()) >= 0) return false;
    }
    return true;
  }

  function pickSheetInfo(wb, keywords) {
    var names = wb && Array.isArray(wb.SheetNames) ? wb.SheetNames : [];
    for (var k = 0; k < keywords.length; k++) {
      for (var i = 0; i < names.length; i++) {
        if (names[i].indexOf(keywords[k]) >= 0) {
          return { name: names[i], sheet: wb.Sheets[names[i]] };
        }
      }
    }
    if (names.length) return { name: names[0], sheet: wb.Sheets[names[0]] };
    return { name: '', sheet: null };
  }

  function findHeaderRow(rows, mustContain) {
    var limit = Math.min(rows.length, 10);
    for (var i = 0; i < limit; i++) {
      var cells = (rows[i] || []).map(normHeader);
      for (var c = 0; c < cells.length; c++) {
        for (var k = 0; k < mustContain.length; k++) {
          var key = normHeader(mustContain[k]);
          if (cells[c] && cells[c].indexOf(key) >= 0) return i;
        }
      }
    }
    return 0;
  }

  function readSheetRows(sheet) {
    if (!sheet) return [];
    var startRow = 0;
    try {
      if (sheet['!ref']) {
        var range = XLSX.utils.decode_range(sheet['!ref']);
        startRow = range.s.r || 0;
      }
    } catch (e) {
      startRow = 0;
    }
    var rows = XLSX.utils.sheet_to_json(sheet, {
      header: 1,
      defval: '',
      blankrows: true
    });
    if (startRow > 0) {
      var padded = [];
      for (var i = 0; i < startRow; i++) padded.push([]);
      return padded.concat(rows);
    }
    return rows;
  }

  function cellValue(row, index) {
    if (index < 0 || !row) return '';
    return row[index];
  }

  async function parseWorkbookBuffer(fileName, buf) {
    if (/\.csv$/i.test(fileName || '')) {
      var text;
      try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(buf);
      } catch (e) {
        text = new TextDecoder('gbk').decode(buf);
      }
      return XLSX.read(text, { type: 'string' });
    }
    return XLSX.read(buf.slice(0), { type: 'array' });
  }

  async function importEmployees(file) {
    var fileName = file && file.name ? file.name : '';
    var buf = await file.arrayBuffer();
    var wb = await parseWorkbookBuffer(fileName, buf);
    var info = pickSheetInfo(wb, ['员工', '名单', '人员']);
    var rows = readSheetRows(info.sheet);
    if (!rows.length) throw new Error('表格内容为空');

    var hIdx = findHeaderRow(rows, ['姓名', '名字']);
    var headers = rows[hIdx] || [];
    var cNo = matchColumn(headers, ['工号', '员工编号', '编号', 'empno', 'id']);
    var cName = matchColumn(headers, ['姓名', '名字', '员工姓名', 'name']);
    var cDept = matchColumn(headers, ['部门', '中心', '团队', 'department', 'dept']);
    var cNote = matchColumn(headers, ['备注', '说明', 'note']);
    var cActive = matchColumn(headers, [
      '参与状态', '抽奖资格', '是否参与', '参与抽奖', '资格状态', '是否抽奖'
    ]);
    if (cName < 0) throw new Error('未找到「姓名」列，请使用标准模板');

    var added = 0;
    var updated = 0;
    var skipped = 0;
    var inactive = 0;

    for (var r = hIdx + 1; r < rows.length; r++) {
      var row = rows[r] || [];
      var name = cleanText(cellValue(row, cName));
      if (!name) {
        skipped++;
        continue;
      }

      var active;
      if (cActive >= 0) {
        active = parseActiveValue(cellValue(row, cActive));
        if (active === false) inactive++;
      }

      var result = upsertEmployeeRecord({
        empNo: cNo >= 0 ? cleanText(cellValue(row, cNo)) : undefined,
        name: name,
        dept: cDept >= 0 ? asText(cellValue(row, cDept)) : undefined,
        note: cNote >= 0 ? asText(cellValue(row, cNote)) : undefined,
        active: active
      });
      if (result === 'added') added++;
      else updated++;
    }

    save();
    return {
      added: added,
      updated: updated,
      skipped: skipped,
      inactive: inactive,
      total: state.employees.length
    };
  }

  function xmlLocalName(node) {
    return node.localName || String(node.nodeName || '').split(':').pop();
  }

  function xmlElements(root, name) {
    var result = [];
    if (!root || !root.getElementsByTagName) return result;
    var nodes = root.getElementsByTagName('*');
    for (var i = 0; i < nodes.length; i++) {
      if (xmlLocalName(nodes[i]) === name) result.push(nodes[i]);
    }
    return result;
  }

  function xmlFirst(root, name) {
    var nodes = xmlElements(root, name);
    return nodes.length ? nodes[0] : null;
  }

  function xmlRelationshipId(el, localName) {
    if (!el) return '';
    var direct = el.getAttribute('r:' + localName);
    if (direct) return direct;
    var attrs = el.attributes || [];
    for (var i = 0; i < attrs.length; i++) {
      var attr = attrs[i];
      if (xmlLocalName(attr) === localName &&
          (attr.namespaceURI === REL_NS || String(attr.name).indexOf('r:') === 0)) {
        return attr.value || '';
      }
    }
    return '';
  }

  function parseXml(text) {
    return new DOMParser().parseFromString(text, 'application/xml');
  }

  function relationshipMapFromXml(xml) {
    var map = {};
    if (!xml) return map;
    var doc = parseXml(xml);
    var rels = xmlElements(doc, 'Relationship');
    for (var i = 0; i < rels.length; i++) {
      var id = rels[i].getAttribute('Id');
      var target = rels[i].getAttribute('Target');
      if (id && target) map[id] = target;
    }
    return map;
  }

  function resolvePath(baseDir, target) {
    target = asText(target).replace(/\\/g, '/');
    var parts;
    if (target.charAt(0) === '/') {
      parts = target.slice(1).split('/');
    } else {
      parts = ((baseDir ? baseDir + '/' : '') + target).split('/');
    }
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p === '..') out.pop();
      else if (p && p !== '.') out.push(p);
    }
    return out.join('/');
  }

  async function extractEmbeddedImages(buf) {
    var result = {};
    var zip;
    try {
      zip = await JSZip.loadAsync(buf);
    } catch (e) {
      return result;
    }

    async function getText(path) {
      var file = zip.file(path);
      return file ? file.async('string') : null;
    }

    var wbXml = await getText('xl/workbook.xml');
    var wbRelsXml = await getText('xl/_rels/workbook.xml.rels');
    if (!wbXml || !wbRelsXml) return result;

    var wbDoc = parseXml(wbXml);
    var wbRels = relationshipMapFromXml(wbRelsXml);
    var sheetEls = xmlElements(wbDoc, 'sheet');

    for (var s = 0; s < sheetEls.length; s++) {
      var sheetEl = sheetEls[s];
      var sheetName = sheetEl.getAttribute('name') || '';
      var sheetRid = xmlRelationshipId(sheetEl, 'id');
      var workbookTarget = wbRels[sheetRid];
      if (!workbookTarget) continue;

      var sheetPath;
      if (workbookTarget.charAt(0) === '/' || workbookTarget.indexOf('xl/') === 0) {
        sheetPath = resolvePath('', workbookTarget);
      } else {
        sheetPath = resolvePath('xl', workbookTarget);
      }

      var sheetXml = await getText(sheetPath);
      if (!sheetXml) continue;
      var sheetDoc = parseXml(sheetXml);
      var drawingEls = xmlElements(sheetDoc, 'drawing');
      if (!drawingEls.length) continue;

      var sheetDir = sheetPath.split('/').slice(0, -1).join('/');
      var sheetBase = sheetPath.split('/').pop();
      var sheetRelsXml = await getText(sheetDir + '/_rels/' + sheetBase + '.rels');
      var sheetRelMap = relationshipMapFromXml(sheetRelsXml);
      var rowMap = {};

      for (var d = 0; d < drawingEls.length; d++) {
        var drawingRid = xmlRelationshipId(drawingEls[d], 'id');
        var drawingTarget = sheetRelMap[drawingRid];
        if (!drawingTarget) continue;

        var drawingPath = resolvePath(sheetDir, drawingTarget);
        var drawingXml = await getText(drawingPath);
        if (!drawingXml) continue;

        var drawingDir = drawingPath.split('/').slice(0, -1).join('/');
        var drawingBase = drawingPath.split('/').pop();
        var drawingRelsXml = await getText(drawingDir + '/_rels/' + drawingBase + '.rels');
        var imageRelMap = relationshipMapFromXml(drawingRelsXml);
        var drawingDoc = parseXml(drawingXml);
        var allNodes = drawingDoc.getElementsByTagName('*');

        for (var a = 0; a < allNodes.length; a++) {
          var anchor = allNodes[a];
          var anchorName = xmlLocalName(anchor);
          if (anchorName !== 'twoCellAnchor' && anchorName !== 'oneCellAnchor' &&
              anchorName !== 'absoluteAnchor') {
            continue;
          }

          var from = xmlFirst(anchor, 'from');
          var rowNode = from ? xmlFirst(from, 'row') : null;
          if (!rowNode) continue;
          var row = parseInt(rowNode.textContent, 10);
          if (!Number.isFinite(row) || row < 0) continue;

          var blip = xmlFirst(anchor, 'blip');
          var embedRid = blip ? xmlRelationshipId(blip, 'embed') : '';
          var imageTarget = imageRelMap[embedRid];
          if (!imageTarget) continue;

          var imagePath = resolvePath(drawingDir, imageTarget);
          var imageFile = zip.file(imagePath);
          if (!imageFile) {
            try {
              imageFile = zip.file(decodeURIComponent(imagePath));
            } catch (e) {
              imageFile = null;
            }
          }
          if (!imageFile) continue;

          var base64 = await imageFile.async('base64');
          var ext = (imagePath.split('.').pop() || 'png').toLowerCase();
          var mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' :
            ext === 'gif' ? 'image/gif' :
            ext === 'webp' ? 'image/webp' :
            ext === 'bmp' ? 'image/bmp' : 'image/png';
          if (!rowMap[row]) rowMap[row] = 'data:' + mime + ';base64,' + base64;
        }
      }

      if (Object.keys(rowMap).length) result[sheetName] = rowMap;
    }

    return result;
  }

  function compressImage(dataUrl, maxSize) {
    maxSize = maxSize || 420;
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        try {
          var originalW = img.naturalWidth || img.width;
          var originalH = img.naturalHeight || img.height;
          if (!originalW || !originalH) {
            resolve(dataUrl);
            return;
          }
          var scale = Math.min(1, maxSize / Math.max(originalW, originalH));
          var w = Math.max(1, Math.round(originalW * scale));
          var h = Math.max(1, Math.round(originalH * scale));
          var canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(dataUrl);
            return;
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        } catch (e) {
          resolve(dataUrl);
        }
      };
      img.onerror = function () {
        resolve(dataUrl);
      };
      img.src = dataUrl;
    });
  }

  async function importPrizes(file) {
    var fileName = file && file.name ? file.name : '';
    var buf = await file.arrayBuffer();
    var wb = await parseWorkbookBuffer(fileName, buf);
    var info = pickSheetInfo(wb, ['奖品', '奖项', '礼品']);
    var rows = readSheetRows(info.sheet);
    if (!rows.length) throw new Error('奖品表内容为空');

    var hIdx = findHeaderRow(rows, ['奖品名称', '名称', '奖品']);
    var headers = rows[hIdx] || [];
    var cLevel = matchColumn(headers, ['奖项等级', '奖项级别', '奖项', '等级', '奖等']);
    var cName = matchColumn(headers, ['奖品名称', '奖品名', '礼品名称', '奖品', '名称']);
    var cQty = matchColumn(headers, ['奖品数量', '数量', '总数', '名额']);
    var cPer = matchColumn(headers, ['每轮抽取人数', '每轮人数', '单次抽取人数', '每轮', '一轮人数']);
    var cRate = matchColumn(headers, ['中奖率', '中奖权重', '权重', '中奖概率', '概率']);
    var cUrl = matchColumn(headers, ['图片链接', '图片地址', '图片url', 'url']);
    var cDesc = matchColumn(headers, ['奖品说明', '说明', '描述', '备注']);
    if (cName < 0) throw new Error('未找到「奖品名称」列，请使用标准模板');

    var imageMap = {};
    try {
      var images = await extractEmbeddedImages(buf);
      imageMap = images[info.name] || {};
      if (!Object.keys(imageMap).length) {
        var imageSheetNames = Object.keys(images);
        if (imageSheetNames.length === 1) imageMap = images[imageSheetNames[0]];
      }
    } catch (e) {
      console.warn('解析嵌入图片失败', e);
    }

    var prizes = [];
    for (var r = hIdx + 1; r < rows.length; r++) {
      var row = rows[r] || [];
      var name = cleanText(cellValue(row, cName));
      if (!name) continue;

      var qty = positiveInt(cellValue(row, cQty), 1);
      var perRound = positiveInt(cellValue(row, cPer), qty);
      var rate = parseRate(cellValue(row, cRate), 1);
      var image = imageMap[r] || '';
      if (!image && cUrl >= 0) image = cleanText(cellValue(row, cUrl));
      if (/^data:image\//i.test(image)) image = await compressImage(image, 420);

      prizes.push(makePrize({
        level: cLevel >= 0 ? cleanText(cellValue(row, cLevel)) : '奖品',
        name: name,
        qty: qty,
        perRound: perRound,
        rate: rate,
        image: image,
        desc: cDesc >= 0 ? asText(cellValue(row, cDesc)) : ''
      }, uid('prize')));
    }

    if (!prizes.length) throw new Error('没有解析到有效奖品行');

    state.prizes = prizes;
    if (state.fixed.level) {
      for (var p = 0; p < prizes.length; p++) {
        if (prizes[p].level === state.fixed.level) {
          state.fixed.prizeId = prizes[p].id;
          break;
        }
      }
    }

    save();
    var withImage = 0;
    for (var i = 0; i < prizes.length; i++) {
      if (prizes[i].image) withImage++;
    }
    return { count: prizes.length, withImage: withImage };
  }

  function winnerExportRows() {
    var sorted = state.winners.slice().sort(function (a, b) {
      if (a.round !== b.round) return a.round - b.round;
      if (a.time < b.time) return -1;
      if (a.time > b.time) return 1;
      return 0;
    });
    return sorted.map(function (w, index) {
      return [
        index + 1,
        w.round,
        w.time,
        w.level,
        w.prizeName,
        w.empName,
        w.empNo,
        w.dept,
        '',
        ''
      ];
    });
  }

  function buildWinnerWorkbook() {
    var rows = winnerExportRows();
    var data = [EXPORT_HEADERS].concat(rows);
    var ws = XLSX.utils.aoa_to_sheet(data);
    ws['!cols'] = [
      { wch: 6 }, { wch: 6 }, { wch: 20 }, { wch: 10 }, { wch: 26 },
      { wch: 12 }, { wch: 14 }, { wch: 16 }, { wch: 14 }, { wch: 18 }
    ];
    ws['!views'] = [{ state: 'frozen', ySplit: 1 }];
    ws['!autofilter'] = {
      ref: XLSX.utils.encode_range({
        s: { r: 0, c: 0 },
        e: { r: rows.length, c: EXPORT_HEADERS.length - 1 }
      })
    };
    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '中奖名单');
    return wb;
  }

  function exportWinners() {
    if (!state.winners.length) {
      if (window.UI && typeof window.UI.toast === 'function') {
        window.UI.toast('还没有中奖记录', 'error');
      }
      return false;
    }
    var wb = buildWinnerWorkbook();
    XLSX.writeFile(wb, '中奖名单_' + timestampName() + '.xlsx');
    return true;
  }

  window.Store = {
    getState: getState,
    normalizeState: normalizeState,
    subscribe: subscribe,
    save: save,
    saveNow: saveNow,
    resetAll: resetAll,
    orderedPrizes: orderedPrizes,
    prizeWonCount: prizeWonCount,
    prizeRemaining: prizeRemaining,
    employeeWon: employeeWon,
    eligibleCount: eligibleCount,
    resolveFixedPrize: resolveFixedPrize,
    resolveFixedEmployee: resolveFixedEmployee,
    candidatePool: candidatePool,
    drawRound: drawRound,
    pickBagPrize: pickBagPrize,
    undoLastRound: undoLastRound,
    resetWinners: resetWinners,
    upsertEmployee: upsertEmployee,
    setEmployeeActive: setEmployeeActive,
    deleteEmployee: deleteEmployee,
    clearEmployees: clearEmployees,
    addPrize: addPrize,
    deletePrize: deletePrize,
    clearPrizes: clearPrizes,
    updateSettings: updateSettings,
    saveFixed: saveFixed,
    importEmployees: importEmployees,
    importPrizes: importPrizes,
    exportWinners: exportWinners,
    buildWinnerWorkbook: buildWinnerWorkbook
  };
})();
