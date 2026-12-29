/* dynamic-classes: is-ok, is-warn, is-active, is-off, status-toggle, icon-button, table-icon-button, empty-row, prize-admin-card, prize-admin-thumb, prize-admin-placeholder, prize-admin-body, prize-admin-heading, prize-admin-level, is-special, prize-admin-delete, prize-admin-name, prize-admin-desc, prize-admin-stats, admin-empty */
(function () {
  'use strict';

  var DEFAULT_TITLE = '2027，把今晚的好运都摇出来';
  var TAB_KEYS = ['import', 'employees', 'prizes', 'settings', 'records', 'secret'];
  var TAB_TITLES = {
    import: '数据导入',
    employees: '员工名单',
    prizes: '奖品管理',
    settings: '抽奖设置',
    records: '中奖记录',
    secret: '中奖安排'
  };

  var currentView = null;
  var employeeQuery = '';
  var pinyinCache = {};
  var secretPrizeSignature = null;
  var secretEmployeeSignature = null;

  function $(id) {
    return document.getElementById(id);
  }

  function getState() {
    return window.Store.getState() || {};
  }

  function asArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function safeString(value) {
    if (value === null || value === undefined) return '';
    return String(value);
  }

  function displayValue(value) {
    var text = safeString(value);
    return text === '' ? '—' : text;
  }

  function toNumber(value, fallback) {
    if (value === null || value === undefined || value === '') return fallback;
    if (typeof value === 'string') value = value.replace(/%/g, '').trim();
    var number = Number(value);
    return isFinite(number) ? number : fallback;
  }

  function formatNumber(value) {
    var number = toNumber(value, 0);
    number = Math.round(number * 100) / 100;
    return String(number);
  }

  function flagOn(value, fallback) {
    if (value === null || value === undefined || value === '') return fallback;
    return !(value === false || value === 0 || value === '0' || value === 'false' || value === 'inactive');
  }

  function escapeHtml(value) {
    return safeString(value).replace(/[&<>"']/g, function (char) {
      var map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      };
      return map[char];
    });
  }

  function icon(name) {
    return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  }

  function toast(text, kind) {
    if (window.UI && typeof window.UI.toast === 'function') {
      window.UI.toast(text, kind || '');
    }
  }

  function setText(id, text) {
    var element = $(id);
    if (element) element.textContent = safeString(text);
  }

  function setInputValue(id, value) {
    var element = $(id);
    if (!element || document.activeElement === element) return;
    var nextValue = safeString(value);
    if (element.value !== nextValue) element.value = nextValue;
  }

  function setCheckedValue(id, checked) {
    var element = $(id);
    if (!element || document.activeElement === element) return;
    var nextChecked = !!checked;
    if (element.checked !== nextChecked) element.checked = nextChecked;
  }

  function pad2(number) {
    return number < 10 ? '0' + number : String(number);
  }

  function formatClock(date) {
    return pad2(date.getHours()) + ':' + pad2(date.getMinutes()) + ':' + pad2(date.getSeconds());
  }

  function formatDateTime(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate()) + ' ' + formatClock(date);
  }

  function getPrizes() {
    var state = getState();
    if (typeof window.Store.orderedPrizes === 'function') {
      var ordered = window.Store.orderedPrizes();
      if (Array.isArray(ordered)) return ordered;
    }
    return asArray(state.prizes);
  }

  function findPrize(prizes, id) {
    if (id === null || id === undefined || id === '') return null;
    for (var i = 0; i < prizes.length; i++) {
      if (prizes[i] && (prizes[i].id === id || String(prizes[i].id) === String(id))) {
        return prizes[i];
      }
    }
    return null;
  }

  function findEmployee(employees, id) {
    if (id === null || id === undefined || id === '') return null;
    for (var i = 0; i < employees.length; i++) {
      if (employees[i] && (employees[i].id === id || String(employees[i].id) === String(id))) {
        return employees[i];
      }
    }
    return null;
  }

  function isAdminRoute() {
    var hash = window.location.hash || '';
    return hash === '#/admin' || hash.indexOf('#/admin') === 0;
  }

  function applyRoute() {
    var admin = isAdminRoute();
    var view = admin ? 'admin' : 'stage';

    if (document.body) document.body.dataset.view = view;

    var adminView = $('admin-view');
    var stageView = $('stage-view');
    if (adminView) adminView.hidden = !admin;
    if (stageView) stageView.hidden = admin;

    if (admin && currentView !== 'admin') {
      activateTab('import');
    }
    currentView = view;
  }

  function activateTab(name) {
    if (TAB_KEYS.indexOf(name) === -1) name = 'import';

    for (var i = 0; i < TAB_KEYS.length; i++) {
      var key = TAB_KEYS[i];
      var active = key === name;
      var tab = $('tab-' + key);
      var panel = $('panel-' + key);

      if (tab) {
        if (active) {
          tab.classList.add('is-active');
        } else {
          tab.classList.remove('is-active');
        }
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
      }
      if (panel) panel.hidden = !active;
    }

    setText('admin-page-title', TAB_TITLES[name] || TAB_TITLES.import);
  }

  function bindRouting() {
    window.addEventListener('hashchange', applyRoute);

    var adminOpen = $('admin-open');
    if (adminOpen) {
      adminOpen.addEventListener('click', function () {
        window.setTimeout(applyRoute, 0);
      });
    }

    var backToStage = $('back-to-stage');
    if (backToStage) {
      backToStage.addEventListener('click', function () {
        window.setTimeout(applyRoute, 0);
      });
    }
  }

  function bindTabs() {
    TAB_KEYS.forEach(function (key) {
      var tab = $('tab-' + key);
      if (!tab) return;
      tab.addEventListener('click', function () {
        activateTab(key);
      });
    });
  }

  function pickStat(result, keys) {
    if (!result || typeof result !== 'object') return undefined;

    var sources = [result];
    var nestedKeys = ['stats', 'counts', 'data', 'summary', 'result', 'value'];
    for (var n = 0; n < nestedKeys.length; n++) {
      var nested = result[nestedKeys[n]];
      if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
        sources.push(nested);
      }
    }

    for (var i = 0; i < sources.length; i++) {
      for (var j = 0; j < keys.length; j++) {
        var value = sources[i][keys[j]];
        if (value !== undefined && value !== null && value !== '') return value;
      }
    }
    return undefined;
  }

  function pickNumber(result, keys) {
    var value = pickStat(result, keys);
    if (value === undefined) return undefined;
    if (typeof value === 'boolean') return value ? 1 : 0;
    var number = Number(safeString(value).replace(/%/g, '').trim());
    return isFinite(number) ? number : undefined;
  }

  function getImportMessage(result) {
    if (!result || typeof result !== 'object') return '';

    var sources = [result];
    var nestedKeys = ['stats', 'counts', 'data', 'result', 'value'];
    for (var n = 0; n < nestedKeys.length; n++) {
      var nested = result[nestedKeys[n]];
      if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
        sources.push(nested);
      }
    }

    var keys = ['message', 'msg', 'summary', 'detail', 'error'];
    for (var i = 0; i < sources.length; i++) {
      for (var j = 0; j < keys.length; j++) {
        if (typeof sources[i][keys[j]] === 'string' && sources[i][keys[j]].trim()) {
          return sources[i][keys[j]].trim();
        }
      }
    }
    return '';
  }

  function errorMessage(error, fallback) {
    if (typeof error === 'string' && error.trim()) return error.trim();
    if (error && typeof error.message === 'string' && error.message.trim()) return error.message.trim();
    if (error && typeof error.error === 'string' && error.error.trim()) return error.error.trim();
    return fallback;
  }

  function getImportFailure(result, fallback) {
    if (result === false) return fallback;
    if (!result || typeof result !== 'object') return '';

    if (result.ok === false || result.success === false) {
      return getImportMessage(result) || fallback;
    }

    if (result.error) {
      if (Array.isArray(result.error)) {
        return result.error.length ? errorMessage(result.error[0], fallback) : '';
      }
      return errorMessage(result.error, fallback);
    }
    return '';
  }

  function getImportMessageLines(result) {
    var lines = [];
    if (!result || typeof result !== 'object') return lines;

    ['errors', 'warnings', 'messages'].forEach(function (group) {
      var entries = result[group];
      if (!Array.isArray(entries)) return;

      var shown = 0;
      entries.forEach(function (entry) {
        if (shown >= 20) return;
        if (entry === null || entry === undefined) return;

        if (typeof entry === 'string') {
          if (entry.trim()) {
            lines.push(entry.trim());
            shown++;
          }
          return;
        }

        if (typeof entry === 'object') {
          var message = entry.message || entry.msg || entry.error || entry.reason;
          if (!message) return;
          var row = entry.row || entry.rowNumber || entry.line;
          lines.push(row ? '第 ' + row + ' 行：' + message : safeString(message));
          shown++;
        }
      });

      if (entries.length > shown) {
        lines.push('另有 ' + (entries.length - shown) + ' 条提示');
      }
    });

    return lines;
  }

  function employeeImportText(result) {
    var total = asArray(getState().employees).length;

    if (typeof result === 'string') return result;

    var added = pickNumber(result, ['added', 'addedCount', 'inserted', 'created', 'newCount', 'newEmployees']);
    var updated = pickNumber(result, ['updated', 'updatedCount', 'updates', 'modified']);
    var skipped = pickNumber(result, ['skipped', 'skippedCount', 'skippedRows', 'ignored', 'ignoredRows', 'invalidRows']);
    var inactive = pickNumber(result, ['inactive', 'inactiveCount', 'disabled', 'paused', 'notParticipating', 'skippedInactive']);
    var message = getImportMessage(result);
    var lines = [];

    if (typeof result === 'number') added = result;

    var hasDetails = added !== undefined || updated !== undefined || skipped !== undefined || inactive !== undefined;

    if (hasDetails) {
      added = added || 0;
      updated = updated || 0;
      skipped = skipped || 0;
      inactive = inactive || 0;
      lines.push('已导入：新增 ' + formatNumber(added) + ' 人，更新 ' + formatNumber(updated) + ' 人，跳过 ' + formatNumber(skipped) + ' 行（不参与 ' + formatNumber(inactive) + ' 人），当前共 ' + total + ' 人');
    } else if (message) {
      lines.push(message);
    } else {
      lines.push('员工名单导入完成，当前共 ' + total + ' 人');
    }

    return lines.concat(getImportMessageLines(result)).join('\n');
  }

  function prizeImportText(result) {
    var prizes = getPrizes();
    var imported = pickNumber(result, ['imported', 'importedCount', 'added', 'addedCount', 'count', 'successCount', 'total']);
    var withImages = pickNumber(result, ['withImages', 'imageCount', 'images', 'withImage', 'imageMatched']);
    var message = getImportMessage(result);
    var hasCount = imported !== undefined;

    if (typeof result === 'number') {
      imported = result;
      hasCount = true;
    } else if (Array.isArray(result)) {
      imported = result.length;
      hasCount = true;
    } else if (result && Array.isArray(result.prizes)) {
      imported = result.prizes.length;
      hasCount = true;
    }

    if (withImages === undefined) {
      withImages = prizes.filter(function (prize) {
        return prize && safeString(prize.image).trim() !== '';
      }).length;
    }

    var lines = [];
    if (hasCount) {
      lines.push('已导入 ' + formatNumber(imported) + ' 个奖项，其中 ' + formatNumber(withImages) + ' 个带图片');
    } else if (message) {
      lines.push(message);
    } else {
      lines.push('已导入 ' + prizes.length + ' 个奖项，其中 ' + formatNumber(withImages) + ' 个带图片');
    }

    return lines.concat(getImportMessageLines(result)).join('\n');
  }

  function bindImports() {
    var employeeChoose = $('employee-choose-file');
    var employeeInput = $('employee-file');
    if (employeeChoose && employeeInput) {
      employeeChoose.addEventListener('click', function () {
        employeeInput.click();
      });
    }

    var prizeChoose = $('prize-choose-file');
    var prizeInput = $('prize-file');
    if (prizeChoose && prizeInput) {
      prizeChoose.addEventListener('click', function () {
        prizeInput.click();
      });
    }

    if (employeeInput) {
      employeeInput.addEventListener('change', async function (event) {
        var input = event.currentTarget;
        var file = input.files && input.files[0];
        if (!file) return;

        var nameElement = $('employee-file-name');
        var resultElement = $('employee-import-result');
        if (nameElement) nameElement.textContent = file.name;

        try {
          var result = await window.Store.importEmployees(file);
          var failure = getImportFailure(result, '员工名单导入失败，请检查文件格式。');
          if (failure) throw new Error(failure);

          if (resultElement) resultElement.value = employeeImportText(result);
          toast('员工名单导入完成', 'ok');
        } catch (error) {
          var message = errorMessage(error, '员工名单导入失败，请检查文件格式。');
          if (resultElement) resultElement.value = message;
          toast(message, 'error');
        } finally {
          input.value = '';
        }
      });
    }

    if (prizeInput) {
      prizeInput.addEventListener('change', async function (event) {
        var input = event.currentTarget;
        var file = input.files && input.files[0];
        if (!file) return;

        var nameElement = $('prize-file-name');
        var resultElement = $('prize-import-result');
        if (nameElement) nameElement.textContent = file.name;

        try {
          var result = await window.Store.importPrizes(file);
          var failure = getImportFailure(result, '奖品清单导入失败，请检查文件格式。');
          if (failure) throw new Error(failure);

          if (resultElement) resultElement.value = prizeImportText(result);
          toast('奖品清单导入完成', 'ok');
        } catch (error) {
          var message = errorMessage(error, '奖品清单导入失败，请检查文件格式。');
          if (resultElement) resultElement.value = message;
          toast(message, 'error');
        } finally {
          input.value = '';
        }
      });
    }
  }

  function prizeWonCount(prize, winners) {
    var count;
    if (typeof window.Store.prizeWonCount === 'function') {
      count = toNumber(window.Store.prizeWonCount(prize.id), NaN);
      if (!isNaN(count)) return count;
    }

    return winners.filter(function (winner) {
      return winner && (winner.prizeId === prize.id || String(winner.prizeId) === String(prize.id));
    }).length;
  }

  function prizeRemaining(prize, won) {
    var remaining;
    if (typeof window.Store.prizeRemaining === 'function') {
      remaining = toNumber(window.Store.prizeRemaining(prize), NaN);
      if (!isNaN(remaining)) return remaining;
    }
    return Math.max(toNumber(prize.qty, 0) - won, 0);
  }

  function renderOverview(state) {
    var employees = asArray(state.employees);
    var prizes = asArray(state.prizes);
    var winners = asArray(state.winners);
    var totalQty = 0;
    var totalRemaining = 0;

    prizes.forEach(function (prize) {
      var qty = toNumber(prize.qty, 0);
      var won = prizeWonCount(prize, winners);
      totalQty += qty;
      totalRemaining += prizeRemaining(prize, won);
    });

    setText('stat-employees', employees.length);
    setText('stat-prizes', formatNumber(totalQty));
    setText('stat-winners', winners.length);
    setText('stat-remaining', formatNumber(totalRemaining));
  }

  function setPreflightItem(item, ok, detailText, statusText) {
    if (!item) return;

    var mode = ok ? 'ok' : 'warn';
    item.setAttribute('data-state', mode);
    item.classList.remove('is-ok', 'is-warn');
    item.classList.add(ok ? 'is-ok' : 'is-warn');

    var detail = item.querySelector('[data-detail]') || item.querySelector('strong');
    if (detail) {
      var strong = detail.tagName && detail.tagName.toUpperCase() === 'STRONG' ? detail : detail.querySelector('strong');
      if (!strong) {
        strong = document.createElement('strong');
        detail.textContent = '';
        detail.appendChild(strong);
      }
      strong.textContent = detailText;
    }

    var status = item.querySelector('[data-status]') || item.querySelector('.preflight-status');
    if (status) status.textContent = statusText;
  }

  function renderPreflight(state) {
    var employees = asArray(state.employees);
    var prizes = asArray(state.prizes);
    var activeCount = employees.filter(function (employee) {
      return flagOn(employee.active, true);
    }).length;
    var totalQty = prizes.reduce(function (sum, prize) {
      return sum + toNumber(prize.qty, 0);
    }, 0);

    var employeeOk = employees.length > 0 && activeCount > 0;
    var employeeDetail;
    var employeeStatus;
    if (employees.length === 0) {
      employeeDetail = '尚未导入员工名单';
      employeeStatus = '待导入';
    } else if (activeCount === 0) {
      employeeDetail = '共 ' + employees.length + ' 人，但都已暂停参与';
      employeeStatus = '需启用';
    } else {
      employeeDetail = activeCount + ' 人参与';
      employeeStatus = '正常';
    }
    setPreflightItem($('preflight-employees'), employeeOk, employeeDetail, employeeStatus);

    var prizeOk = prizes.length > 0;
    var prizeDetail = prizeOk ? prizes.length + ' 个奖项 · ' + formatNumber(totalQty) + ' 份' : '尚未导入奖品';
    setPreflightItem($('preflight-prizes'), prizeOk, prizeDetail, prizeOk ? '正常' : '待导入');

    var quantityOk = totalQty <= activeCount;
    var quantityDetail;
    if (!quantityOk) {
      quantityDetail = '奖品数多于参与人数，会有人抽不到';
    } else if (totalQty < activeCount) {
      quantityDetail = '奖品数小于参与人数（正常）';
    } else {
      quantityDetail = '奖品数等于参与人数（正常）';
    }
    setPreflightItem($('preflight-quantity'), quantityOk, quantityDetail, quantityOk ? '正常' : '请确认');

    var storageText = JSON.stringify(state).length;
    var storagePercent = storageText / (5 * 1024 * 1024) * 100;
    var storageOk = storagePercent < 80;
    var storageDetail = '本地存储已用 ' + storagePercent.toFixed(1).replace(/\.0$/, '') + '%';
    var storageStatus = '正常';
    if (storagePercent > 95) {
      storageOk = false;
      storageDetail += '，请及时清理';
      storageStatus = '请清理';
    } else if (storagePercent >= 80) {
      storageOk = false;
      storageStatus = '留意';
    }
    setPreflightItem($('preflight-storage'), storageOk, storageDetail, storageStatus);

    var warningCount = 0;
    [employeeOk, prizeOk, quantityOk, storageOk].forEach(function (ok) {
      if (!ok) warningCount++;
    });

    var summary = $('preflight-summary');
    if (summary) {
      var summaryOk = warningCount === 0;
      summary.textContent = summaryOk ? '一切就绪，可以开场' : '有 ' + warningCount + ' 项需要留意';
      summary.setAttribute('data-state', summaryOk ? 'ok' : 'warn');
      summary.classList.remove('is-ok', 'is-warn');
      summary.classList.add(summaryOk ? 'is-ok' : 'is-warn');
    }
  }

  function normalizeSearch(value) {
    return safeString(value).toLowerCase().replace(/\s+/g, '');
  }

  function getPinyin(name) {
    var key = '$' + safeString(name);
    if (Object.prototype.hasOwnProperty.call(pinyinCache, key)) return pinyinCache[key];

    var result = { full: '', initial: '' };
    if (name && window.pinyinPro && typeof window.pinyinPro.pinyin === 'function') {
      try {
        var full = window.pinyinPro.pinyin(name, { toneType: 'none', type: 'array' });
        result.full = normalizeSearch(Array.isArray(full) ? full.join('') : full);

        var initial = window.pinyinPro.pinyin(name, { pattern: 'first', toneType: 'none', type: 'array' });
        result.initial = normalizeSearch(Array.isArray(initial) ? initial.join('') : initial);
      } catch (error) {
        result.full = '';
        result.initial = '';
      }
    }

    pinyinCache[key] = result;
    return result;
  }

  function employeeMatches(employee, query) {
    if (!query) return true;

    var pinyin = getPinyin(employee.name);
    var haystack = normalizeSearch([
      employee.name,
      employee.empNo,
      employee.dept,
      employee.note,
      pinyin.full,
      pinyin.initial
    ].join(' '));

    return haystack.indexOf(query) !== -1;
  }

  function updateEmptyRow(row, hide, message) {
    if (!row) return;

    row.hidden = hide;
    if (hide) {
      row.setAttribute('hidden', 'hidden');
    } else {
      row.removeAttribute('hidden');
    }
    if (row.style) row.style.display = hide ? 'none' : '';

    if (message) {
      var cell = row.cells && row.cells[0];
      if (cell) {
        cell.textContent = message;
      } else {
        row.textContent = message;
      }
    }
  }

  function renderEmployees() {
    var state = getState();
    var employees = asArray(state.employees);
    var winners = asArray(state.winners);
    var search = $('employee-search');
    var query = search ? search.value : employeeQuery;
    employeeQuery = query;
    var normalizedQuery = normalizeSearch(query);

    var filtered = employees.filter(function (employee) {
      return employeeMatches(employee, normalizedQuery);
    });

    setText('employee-table-count', '共 ' + employees.length + ' 人（显示 ' + filtered.length + ' 人）');

    var tbody = $('employee-table-body');
    if (!tbody) return;

    var winsById = {};
    var winsByNo = {};
    winners.forEach(function (winner) {
      if (!winner) return;
      if (winner.empId !== undefined && winner.empId !== null && winner.empId !== '') {
        var idKey = '$' + winner.empId;
        if (!winsById[idKey]) winsById[idKey] = [];
        winsById[idKey].push(winner);
      }
      if (winner.empNo !== undefined && winner.empNo !== null && winner.empNo !== '') {
        var noKey = '$' + winner.empNo;
        if (!winsByNo[noKey]) winsByNo[noKey] = [];
        winsByNo[noKey].push(winner);
      }
    });

    function getWins(employee) {
      var list = null;
      if (employee.id !== undefined && employee.id !== null && employee.id !== '') {
        list = winsById['$' + employee.id];
      }
      if (!list && employee.empNo) list = winsByNo['$' + employee.empNo];
      return list || [];
    }

    var oldRows = tbody.querySelectorAll('tr[data-employee-row]');
    for (var i = 0; i < oldRows.length; i++) {
      oldRows[i].parentNode.removeChild(oldRows[i]);
    }

    var rows = [];
    filtered.forEach(function (employee) {
      var active = flagOn(employee.active, true);
      var wins = getWins(employee);
      var winText = '未中奖';
      if (wins.length) {
        var lastWin = wins[wins.length - 1];
        var prizeLabel = lastWin.level || lastWin.prizeName || '奖品';
        winText = '已中奖 · ' + prizeLabel;
      }

      var id = escapeHtml(employee.id);
      var name = safeString(employee.name);
      var statusText = active ? '参与中' : '已暂停';

      rows.push(
        '<tr data-employee-row>' +
          '<td>' + escapeHtml(displayValue(employee.empNo)) + '</td>' +
          '<td>' + escapeHtml(displayValue(employee.name)) + '</td>' +
          '<td>' + escapeHtml(displayValue(employee.dept)) + '</td>' +
          '<td>' + escapeHtml(winText) + '</td>' +
          '<td><button type="button" class="status-toggle ' + (active ? 'is-active' : 'is-off') + '" data-action="toggle" data-id="' + id + '" aria-pressed="' + active + '" title="' + (active ? '点击暂停参与' : '点击恢复参与') + '">' + statusText + '</button></td>' +
          '<td><button type="button" class="icon-button table-icon-button" data-action="delete" data-id="' + id + '" aria-label="删除员工 ' + escapeHtml(name) + '" title="删除">' + icon('trash') + '</button></td>' +
        '</tr>'
      );
    });

    if (rows.length) tbody.insertAdjacentHTML('beforeend', rows.join(''));

    var emptyRow = $('employee-empty-row');
    if (!emptyRow && filtered.length === 0) {
      tbody.insertAdjacentHTML('beforeend', '<tr id="employee-empty-row" class="empty-row"><td colspan="6"></td></tr>');
      emptyRow = $('employee-empty-row');
    }

    var emptyMessage = employees.length === 0 ? '还没有员工数据，请导入名单或手动添加。' : '没有找到匹配的员工。';
    updateEmptyRow(emptyRow, filtered.length > 0, emptyMessage);
  }

  function bindEmployees() {
    var form = $('employee-form');
    if (form) {
      form.noValidate = true;
      form.addEventListener('submit', function (event) {
        event.preventDefault();

        var nameInput = $('employee-name');
        var name = nameInput ? nameInput.value.trim() : '';
        if (!name) {
          toast('请填写员工姓名', 'error');
          if (nameInput) nameInput.focus();
          return;
        }

        var noInput = $('employee-no');
        var departmentInput = $('employee-department');
        var eligibleInput = $('employee-eligible');
        var eligible = eligibleInput ? eligibleInput.value : 'active';
        var active = eligible !== 'inactive' && eligible !== '0' && eligible !== 'false';

        var result = window.Store.upsertEmployee({
          empNo: noInput ? noInput.value.trim() : '',
          name: name,
          dept: departmentInput ? departmentInput.value.trim() : '',
          note: '',
          active: active
        });

        toast((result === 'updated' ? '已更新 ' : '已添加 ') + name, 'ok');

        if (nameInput) nameInput.value = '';
        if (noInput) noInput.value = '';
        if (nameInput) nameInput.focus();
      });
    }

    var search = $('employee-search');
    if (search) {
      search.addEventListener('input', function () {
        employeeQuery = search.value;
        renderEmployees();
      });
      search.addEventListener('search', function () {
        employeeQuery = search.value;
        renderEmployees();
      });
    }

    var tbody = $('employee-table-body');
    if (tbody) {
      tbody.addEventListener('click', function (event) {
        var button = event.target && event.target.closest ? event.target.closest('button[data-action]') : null;
        if (!button || !tbody.contains(button)) return;

        var action = button.getAttribute('data-action');
        var id = button.getAttribute('data-id');
        var state = getState();
        var employee = findEmployee(asArray(state.employees), id);
        if (!employee) return;

        if (action === 'toggle') {
          window.Store.setEmployeeActive(employee.id, !flagOn(employee.active, true));
          return;
        }

        if (action === 'delete') {
          var hasWon = asArray(state.winners).some(function (winner) {
            if (!winner) return false;
            var sameId = employee.id !== undefined && (winner.empId === employee.id || String(winner.empId) === String(employee.id));
            var sameNo = employee.empNo && winner.empNo && String(winner.empNo) === String(employee.empNo);
            return sameId || sameNo;
          });

          var message = '确定把 ' + employee.name + ' 从名单里移除吗？';
          if (hasWon) {
            message = '确定把 ' + employee.name + ' 从名单里移除吗？该员工已有中奖记录，删除后中奖记录仍会保留。';
          }

          if (!window.confirm(message)) return;
          window.Store.deleteEmployee(employee.id);
          toast('已删除员工', 'ok');
        }
      });
    }

    var clearButton = $('clear-employees');
    if (clearButton) {
      clearButton.addEventListener('click', function () {
        if (!window.confirm('确定清空全部员工名单吗？已产生的中奖记录会保留。')) return;
        window.Store.clearEmployees();
        toast('员工名单已清空', 'ok');
      });
    }
  }

  function renderPrizes() {
    var list = $('prize-list');
    if (!list) return;

    var state = getState();
    var prizes = getPrizes();
    var winners = asArray(state.winners);

    if (!prizes.length) {
      list.innerHTML = '<p class="admin-empty">还没有奖品，先导入奖品清单或手动添加一个。</p>';
      return;
    }

    var cards = prizes.map(function (prize) {
      var qty = toNumber(prize.qty, 0);
      var won = prizeWonCount(prize, winners);
      var remaining = prizeRemaining(prize, won);
      var level = safeString(prize.level).trim() || '奖品';
      var name = safeString(prize.name).trim() || '未命名奖品';
      var desc = safeString(prize.desc).trim() || '暂无说明';
      var image = safeString(prize.image).trim();
      var special = level.indexOf('特等奖') !== -1 || level.indexOf('特别奖') !== -1;

      var visual = image
        ? '<img src="' + escapeHtml(image) + '" alt="">'
        : '<span class="prize-admin-placeholder">' + icon('gift') + '</span>';

      return '<article class="prize-admin-card" data-prize-id="' + escapeHtml(prize.id) + '">' +
        '<button type="button" class="icon-button prize-admin-delete" data-action="delete-prize" data-id="' + escapeHtml(prize.id) + '" aria-label="删除奖品 ' + escapeHtml(name) + '" title="删除奖品">' + icon('trash') + '</button>' +
        '<div class="prize-admin-thumb">' + visual + '</div>' +
        '<div class="prize-admin-body">' +
          '<div class="prize-admin-heading">' +
            '<span class="prize-admin-level' + (special ? ' is-special' : '') + '" data-level="' + escapeHtml(level) + '"' + (special ? ' data-special="true"' : '') + '>' + escapeHtml(level) + '</span>' +
          '</div>' +
          '<h4 class="prize-admin-name">' + escapeHtml(name) + '</h4>' +
          '<p class="prize-admin-desc">' + escapeHtml(desc) + '</p>' +
          '<p class="prize-admin-stats">共 ' + formatNumber(qty) + ' 份 · 每轮 ' + formatNumber(prize.perRound) + ' 份 · 中奖率 ' + formatNumber(prize.rate) + '% · 已抽 ' + formatNumber(won) + ' · 剩余 ' + formatNumber(remaining) + '</p>' +
        '</div>' +
      '</article>';
    });

    list.innerHTML = cards.join('');
  }

  function bindPrizes() {
    var list = $('prize-list');
    if (list) {
      list.addEventListener('click', function (event) {
        var button = event.target && event.target.closest ? event.target.closest('button[data-action="delete-prize"]') : null;
        if (!button || !list.contains(button)) return;

        var id = button.getAttribute('data-id');
        var prize = findPrize(getPrizes(), id);
        if (!prize) return;

        var won = prizeWonCount(prize, asArray(getState().winners));
        var message = '确定删除奖品「' + prize.name + '」吗？';
        if (won > 0) message += '该奖项已有中奖记录，删除后记录会保留。';

        if (!window.confirm(message)) return;
        window.Store.deletePrize(prize.id);
        toast('已删除奖品', 'ok');
      });
    }

    var form = $('prize-form');
    if (!form) return;

    form.noValidate = true;
    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var levelInput = $('prize-level');
      var nameInput = $('prize-name');
      var quantityInput = $('prize-quantity');
      var roundInput = $('prize-round-size');
      var rateInput = $('prize-win-rate');
      var imageInput = $('prize-image');
      var descInput = $('prize-description');

      var name = nameInput ? nameInput.value.trim() : '';
      if (!name) {
        toast('请填写奖品名称', 'error');
        if (nameInput) nameInput.focus();
        return;
      }

      var qty = quantityInput ? parseInt(quantityInput.value, 10) : 1;
      if (isNaN(qty) || qty < 1) qty = 1;

      var perRound = roundInput ? parseInt(roundInput.value, 10) : 1;
      if (isNaN(perRound) || perRound < 1) perRound = 1;

      var rate = rateInput ? toNumber(rateInput.value, 0) : 0;
      if (isNaN(rate) || rate < 0) rate = 0;

      var level = levelInput ? levelInput.value.trim() : '';
      var image = imageInput ? imageInput.value.trim() : '';
      var desc = descInput ? descInput.value.trim() : '';

      window.Store.addPrize({
        level: level || '奖品',
        name: name,
        qty: qty,
        perRound: perRound,
        rate: rate,
        image: image,
        desc: desc
      });

      toast('已添加奖品：' + name, 'ok');
      form.reset();
    });
  }

  function syncSettings(state) {
    var settings = state.settings || {};
    setInputValue('setting-title', settings.title);
    setInputValue('setting-subtitle', settings.subtitle);
    setInputValue('setting-idle-message', settings.idleMessage);
    setInputValue('setting-ending-message', settings.endingMessage);
    setInputValue('setting-default-mode', settings.defaultMode === 'bag' ? 'bag' : 'tier');
    setCheckedValue('setting-remove-winner', flagOn(settings.removeWinner, true));
    setCheckedValue('setting-sound', flagOn(settings.sound, true));
  }

  function saveSettings() {
    var state = getState();
    var settings = state.settings || {};

    var titleInput = $('setting-title');
    var title = titleInput ? titleInput.value.trim() : safeString(settings.title);
    if (!title) title = DEFAULT_TITLE;
    if (titleInput && titleInput.value !== title) titleInput.value = title;

    var patch = {};
    if (titleInput) patch.title = title;

    var subtitleInput = $('setting-subtitle');
    if (subtitleInput) patch.subtitle = subtitleInput.value;

    var idleInput = $('setting-idle-message');
    if (idleInput) patch.idleMessage = idleInput.value;

    var endingInput = $('setting-ending-message');
    if (endingInput) patch.endingMessage = endingInput.value;

    var modeInput = $('setting-default-mode');
    if (modeInput) patch.defaultMode = modeInput.value === 'bag' ? 'bag' : 'tier';

    var removeInput = $('setting-remove-winner');
    if (removeInput) patch.removeWinner = removeInput.checked;

    var soundInput = $('setting-sound');
    if (soundInput) patch.sound = soundInput.checked;

    window.Store.updateSettings(patch);

    var status = $('settings-status');
    if (status) status.textContent = '已保存 · ' + formatClock(new Date());
    toast('设置已保存', 'ok');
  }

  function resetWinners() {
    if (!window.confirm('确定清空中奖记录并重新开始抽奖吗？名单和奖品会保留。')) return;
    window.Store.resetWinners();
    toast('中奖记录已清空', 'ok');
  }

  function bindSettings() {
    var form = $('settings-form');
    if (form) {
      form.addEventListener('submit', function (event) {
        event.preventDefault();
        saveSettings();
      });
    }

    var saveButton = $('save-settings');
    if (saveButton) {
      saveButton.addEventListener('click', function (event) {
        event.preventDefault();
        saveSettings();
      });
    }

    var undoButton = $('undo-last-round');
    if (undoButton) {
      undoButton.addEventListener('click', function () {
        var count = window.Store.undoLastRound();
        if (count && typeof count === 'object') {
          count = count.count !== undefined ? count.count : count.length;
        }
        count = toNumber(count, 0);

        if (count > 0) {
          toast('已撤销上一轮，共 ' + formatNumber(count) + ' 人', 'ok');
        } else {
          toast('还没有可以撤销的记录', 'error');
        }
      });
    }

    var resetButton = $('reset-draw-records');
    if (resetButton) resetButton.addEventListener('click', resetWinners);

    var restoreButton = $('restore-demo-data');
    if (restoreButton) {
      restoreButton.addEventListener('click', function () {
        if (!window.confirm('确定恢复内置示例数据吗？当前的名单、奖品和所有中奖记录都会被替换。')) return;
        window.Store.resetAll();
        toast('已恢复示例数据', 'ok');
      });
    }
  }

  function roundNumber(winner) {
    var round = toNumber(winner.round, NaN);
    if (!isNaN(round)) return round;
    var match = safeString(winner.round).match(/\d+/);
    return match ? parseInt(match[0], 10) : 0;
  }

  function timeSortNumber(winner) {
    var value = winner.time;
    if (value === null || value === undefined || value === '') return 0;
    if (value instanceof Date) return value.getTime();
    if (typeof value === 'number') return value;

    var text = safeString(value);
    if (/^\d{10,13}$/.test(text)) return Number(text);
    var parsed = Date.parse(text.replace(/-/g, '/'));
    return isNaN(parsed) ? 0 : parsed;
  }

  function formatWinnerTime(value) {
    if (value === null || value === undefined || value === '') return '—';

    if (value instanceof Date) {
      return isNaN(value.getTime()) ? '—' : formatDateTime(value);
    }

    if (typeof value === 'number' || /^\d{10,13}$/.test(safeString(value))) {
      var timestamp = Number(value);
      if (safeString(value).length === 10) timestamp *= 1000;
      var date = new Date(timestamp);
      if (!isNaN(date.getTime())) return formatDateTime(date);
    }

    return safeString(value);
  }

  function sortedWinners(winners) {
    var indexed = winners.map(function (winner, index) {
      return { winner: winner, index: index };
    });

    indexed.sort(function (a, b) {
      var roundDiff = roundNumber(a.winner) - roundNumber(b.winner);
      if (roundDiff) return roundDiff;

      var timeDiff = timeSortNumber(a.winner) - timeSortNumber(b.winner);
      if (timeDiff) return timeDiff;

      return a.index - b.index;
    });

    return indexed.map(function (item) {
      return item.winner;
    });
  }

  function renderRecords(state) {
    var winners = asArray(state.winners);
    var prizes = asArray(state.prizes);
    var sorted = sortedWinners(winners);

    setText('record-table-count', '共 ' + winners.length + ' 条');
    setText('records-updated-at', '更新于 ' + formatClock(new Date()));

    var tbody = $('record-table-body');
    if (!tbody) return;

    var oldRows = tbody.querySelectorAll('tr[data-record-row]');
    for (var i = 0; i < oldRows.length; i++) {
      oldRows[i].parentNode.removeChild(oldRows[i]);
    }

    var rows = sorted.map(function (winner) {
      var prize = findPrize(prizes, winner.prizeId);
      var level = winner.level || (prize && prize.level) || '—';
      var prizeName = winner.prizeName || (prize && prize.name) || '—';
      var round = safeString(winner.round);
      var roundText = round === '' ? '—' : (round.indexOf('轮') !== -1 ? round : '第 ' + round + ' 轮');

      return '<tr data-record-row>' +
        '<td>' + escapeHtml(roundText) + '</td>' +
        '<td>' + escapeHtml(displayValue(level)) + '</td>' +
        '<td>' + escapeHtml(displayValue(prizeName)) + '</td>' +
        '<td>' + escapeHtml(displayValue(winner.empName)) + '</td>' +
        '<td>' + escapeHtml(displayValue(winner.empNo)) + '</td>' +
        '<td>' + escapeHtml(displayValue(winner.dept)) + '</td>' +
        '<td>' + escapeHtml(formatWinnerTime(winner.time)) + '</td>' +
      '</tr>';
    });

    if (rows.length) tbody.insertAdjacentHTML('beforeend', rows.join(''));

    var emptyRow = $('records-empty-row');
    if (!emptyRow && sorted.length === 0) {
      tbody.insertAdjacentHTML('beforeend', '<tr id="records-empty-row" class="empty-row"><td colspan="7"></td></tr>');
      emptyRow = $('records-empty-row');
    }

    updateEmptyRow(emptyRow, sorted.length > 0, '暂无中奖记录，第一轮好运还没开始。');
  }

  function bindRecords() {
    var exportButton = $('export-records');
    if (exportButton) {
      exportButton.addEventListener('click', function () {
        window.Store.exportWinners();
      });
    }

    var restartButton = $('restart-draw');
    if (restartButton) restartButton.addEventListener('click', resetWinners);
  }

  function renderSecret() {
    var state = getState();
    var fixed = state.fixed || {};
    var prizes = getPrizes();
    var employees = asArray(state.employees);
    var activeEmployees = employees.filter(function (employee) {
      return flagOn(employee.active, true);
    });

    var prizeSelect = $('secret-prize');
    if (prizeSelect) {
      var prizeSignature = JSON.stringify(prizes.map(function (prize) {
        return [prize.id, prize.level, prize.name];
      }));

      if (prizeSignature !== secretPrizeSignature) {
        var options = ['<option value="">请选择奖项</option>'];
        prizes.forEach(function (prize) {
          var level = safeString(prize.level).trim() || '奖品';
          var name = safeString(prize.name).trim() || '未命名奖品';
          options.push('<option value="' + escapeHtml(prize.id) + '">' + escapeHtml(level + ' · ' + name) + '</option>');
        });
        prizeSelect.innerHTML = options.join('');
        secretPrizeSignature = prizeSignature;
      }
    }

    var employeeSelect = $('secret-employee');
    if (employeeSelect) {
      var employeeSignature = JSON.stringify(activeEmployees.map(function (employee) {
        return [employee.id, employee.name, employee.dept, employee.empNo];
      }));

      if (employeeSignature !== secretEmployeeSignature) {
        var employeeOptions = ['<option value="">不指定</option>'];
        activeEmployees.forEach(function (employee) {
          var label = safeString(employee.name) + ' · ' + displayValue(employee.dept) + '（' + displayValue(employee.empNo) + '）';
          employeeOptions.push('<option value="' + escapeHtml(employee.id) + '">' + escapeHtml(label) + '</option>');
        });
        employeeSelect.innerHTML = employeeOptions.join('');
        secretEmployeeSignature = employeeSignature;
      }
    }

    var selectedPrize = findPrize(prizes, fixed.prizeId);
    if (!selectedPrize && fixed.level) {
      for (var i = 0; i < prizes.length; i++) {
        if (prizes[i] && safeString(prizes[i].level) === safeString(fixed.level)) {
          selectedPrize = prizes[i];
          break;
        }
      }
    }

    var hasFixed = !!(fixed.empId || fixed.empName || fixed.prizeId || fixed.level);
    if (hasFixed) {
      setInputValue('secret-prize', selectedPrize ? selectedPrize.id : '');
      setInputValue('secret-employee', fixed.empId || '');
      setCheckedValue('secret-lock', !!fixed.lock);
    } else {
      setInputValue('secret-prize', '');
      setInputValue('secret-employee', '');
      setCheckedValue('secret-lock', false);
    }

    var status = $('secret-status');
    if (status) {
      if (fixed.empId || fixed.empName) {
        var employee = findEmployee(employees, fixed.empId);
        var empName = fixed.empName || (employee && employee.name) || '指定员工';
        var level = fixed.level || (selectedPrize && selectedPrize.level) || (selectedPrize && selectedPrize.name) || '奖品';
        status.textContent = '已安排：' + level + ' → ' + empName + '（已抽中则失效，请更换）；提前锁定已' + (fixed.lock ? '开启' : '关闭');
      } else {
        status.textContent = '当前没有安排，按正常随机抽奖';
      }
    }
  }

  function saveArrangement() {
    var prizeSelect = $('secret-prize');
    var employeeSelect = $('secret-employee');
    var lockInput = $('secret-lock');
    var employees = asArray(getState().employees);
    var prizes = getPrizes();

    var empId = employeeSelect ? employeeSelect.value : '';
    if (!empId) {
      toast('请先选择员工', 'error');
      if (employeeSelect) employeeSelect.focus();
      return;
    }

    var employee = findEmployee(employees, empId);
    if (!employee) {
      toast('请先选择员工', 'error');
      if (employeeSelect) employeeSelect.focus();
      return;
    }

    var prizeId = prizeSelect ? prizeSelect.value : '';
    var prize = findPrize(prizes, prizeId);
    if (!prize) {
      toast('请先选择奖项', 'error');
      if (prizeSelect) prizeSelect.focus();
      return;
    }

    window.Store.saveFixed({
      prizeId: prize.id,
      level: prize.level,
      empId: employee.id,
      empName: employee.name,
      lock: !!(lockInput && lockInput.checked)
    });

    renderSecret();
    toast('安排已保存，仅保存在本机', 'ok');
  }

  function clearArrangement() {
    window.Store.saveFixed({
      prizeId: '',
      level: '',
      empId: '',
      empName: '',
      lock: false
    });

    var prizeSelect = $('secret-prize');
    var employeeSelect = $('secret-employee');
    var lockInput = $('secret-lock');
    if (prizeSelect) prizeSelect.value = '';
    if (employeeSelect) employeeSelect.value = '';
    if (lockInput) lockInput.checked = false;

    renderSecret();

    var status = $('secret-status');
    if (status) status.textContent = '当前没有安排，按正常随机抽奖';
    toast('已清除安排', 'ok');
  }

  function bindSecret() {
    var form = $('secret-form');
    if (form) {
      form.addEventListener('submit', function (event) {
        event.preventDefault();
        saveArrangement();
      });
    }

    var saveButton = $('secret-save');
    if (saveButton) {
      saveButton.addEventListener('click', function (event) {
        event.preventDefault();
        saveArrangement();
      });
    }

    var clearButton = $('secret-clear');
    if (clearButton) clearButton.addEventListener('click', clearArrangement);

    var panel = $('panel-secret');
    if (panel) {
      var notice = panel.querySelector('.secret-notice p');
      if (notice) {
        notice.textContent = '安排只保存在这台电脑的浏览器里，大屏、名单、导出表都不会出现任何标记。';
      }
    }
  }

  function renderAll() {
    var state = getState();
    renderOverview(state);
    renderPreflight(state);
    renderEmployees();
    renderPrizes();
    syncSettings(state);
    renderRecords(state);
    renderSecret();
  }

  // Ctrl + Shift + A：大屏与控制台之间快捷切换
  function bindHotkeys() {
    document.addEventListener('keydown', function (event) {
      if (!event.ctrlKey || !event.shiftKey || event.altKey || event.metaKey) return;
      var key = (event.key || '').toLowerCase();
      if (key !== 'a') return;
      event.preventDefault();
      location.hash = location.hash.indexOf('#/admin') === 0 ? '#/' : '#/admin';
    });
  }

  function init() {
    activateTab('import');
    bindRouting();
    bindTabs();
    bindHotkeys();
    bindImports();
    bindEmployees();
    bindPrizes();
    bindSettings();
    bindRecords();
    bindSecret();
    applyRoute();

    if (window.Store && typeof window.Store.getState === 'function') {
      if (typeof window.Store.subscribe === 'function') {
        window.Store.subscribe(renderAll);
      }
      renderAll();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();