const log = {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const q = (id) => document.getElementById(id);
const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : null);
window.confirm = () => true;

async function pick(input, url, name) {
  const buf = await (await fetch(url)).arrayBuffer();
  const file = new File([buf], name, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const dt = new DataTransfer();
  dt.items.add(file);
  input.files = dt.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

location.hash = '#/admin';
await sleep(500);
log.view = document.body.dataset.view;
log.stageHidden = q('stage-view').hidden;
log.adminHidden = q('admin-view').hidden;
log.title = txt(q('admin-page-title'));
log.stats = [txt(q('stat-employees')), txt(q('stat-prizes')), txt(q('stat-winners')), txt(q('stat-remaining'))];
log.preflight = [txt(q('preflight-summary')), txt(q('preflight-employees')), txt(q('preflight-prizes')), txt(q('preflight-quantity')), txt(q('preflight-storage'))];
log.preflightStates = [q('preflight-employees').dataset.state, q('preflight-prizes').dataset.state, q('preflight-quantity').dataset.state, q('preflight-storage').dataset.state];

await pick(q('employee-file'), 'templates/员工名单模板.xlsx', '员工名单模板.xlsx');
await sleep(1600);
log.empFile = txt(q('employee-file-name'));
log.empResult = q('employee-import-result').value.replace(/\s+/g, ' ').trim();
log.empState = Store.getState().employees.length;

await pick(q('prize-file'), 'templates/奖品清单模板.xlsx', '奖品清单模板.xlsx');
await sleep(4500);
log.prizeFile = txt(q('prize-file-name'));
log.prizeResult = q('prize-import-result').value.replace(/\s+/g, ' ').trim();
log.prizes = Store.getState().prizes.map((p) => p.level + ':' + p.qty + '|' + p.rate + '|' + (p.image ? p.image.slice(0, 22) + '...len' + p.image.length : 'noimg')).join(' ; ');

// 员工页
q('tab-employees').click();
await sleep(250);
log.tabTitle = txt(q('admin-page-title'));
log.empRows = q('employee-table-body').querySelectorAll('tr').length;
log.empCount = txt(q('employee-table-count'));
q('employee-search').value = '林知夏';
q('employee-search').dispatchEvent(new Event('input', { bubbles: true }));
await sleep(200);
log.visibleAfterSearch = [...q('employee-table-body').querySelectorAll('tr')].filter((tr) => tr.textContent.includes('林知夏') || tr.offsetParent !== null).length;
log.rowsShownByTableCount = txt(q('employee-table-count'));
q('employee-search').value = '';
q('employee-search').dispatchEvent(new Event('input', { bubbles: true }));
await sleep(200);

q('employee-name').value = '测试员甲';
q('employee-no').value = 'TEST001';
q('employee-department').value = '测试部';
q('employee-eligible').value = 'active';
q('employee-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
await sleep(300);
log.addedEmp = Store.getState().employees.length + ' last=' + Store.getState().employees[Store.getState().employees.length - 1].name;
const newRow = [...q('employee-table-body').querySelectorAll('tr')].find((tr) => tr.textContent.includes('测试员甲'));
if (newRow) {
  const del = newRow.querySelector('[data-action="delete"]');
  if (del) del.click();
}
await sleep(300);
log.afterDeleteEmp = Store.getState().employees.length;

// 奖品页
q('tab-prizes').click();
await sleep(300);
log.prizeCards = q('prize-list').querySelectorAll('.prize-admin-card').length;
log.prizeThumbsLoaded = [...q('prize-list').querySelectorAll('.prize-admin-thumb')].filter((i) => i.complete && i.naturalWidth > 0).length;
log.firstPrizeCardText = txt(q('prize-list').querySelector('.prize-admin-card'));
q('prize-level').value = '测试奖';
q('prize-name').value = '测试奖品';
q('prize-quantity').value = '1';
q('prize-round-size').value = '1';
q('prize-win-rate').value = '5';
q('prize-image').value = '';
q('prize-description').value = '测试说明';
q('prize-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
await sleep(300);
log.prizeCardsAfterAdd = q('prize-list').querySelectorAll('.prize-admin-card').length;
log.storePrizeCount = Store.getState().prizes.length;
const lastCard = [...q('prize-list').querySelectorAll('.prize-admin-card')].find((c) => c.textContent.includes('测试奖品'));
if (lastCard) {
  const d = lastCard.querySelector('[data-action="delete-prize"]');
  if (d) d.click();
}
await sleep(300);
log.prizeCardsAfterDel = q('prize-list').querySelectorAll('.prize-admin-card').length;

// 设置页
q('tab-settings').click();
await sleep(200);
log.settingTitle0 = q('setting-title').value;
q('setting-title').value = '测试标题 2027';
q('setting-default-mode').value = 'bag';
q('setting-sound').checked = false;
q('save-settings').click();
await sleep(300);
log.settingsAfterSave = Store.getState().settings.title + ' / ' + Store.getState().settings.defaultMode + ' / ' + Store.getState().settings.sound;
log.settingsStatus = txt(q('settings-status'));
// 改回去
q('setting-title').value = '2027，把今晚的好运都摇出来';
q('setting-default-mode').value = 'tier';
q('setting-sound').checked = true;
q('save-settings').click();
await sleep(200);

// 记录页：先造一条记录
const firstPrize = Store.orderedPrizes()[0];
Store.drawRound(firstPrize.id, 2);
await sleep(300);
q('tab-records').click();
await sleep(250);
log.recordRows = q('record-table-body').querySelectorAll('tr').length;
log.recordCount = txt(q('record-table-count'));
log.recordUpdated = txt(q('records-updated-at'));
log.firstRecord = txt(q('record-table-body').querySelector('tr'));
q('restart-draw').click();
await sleep(300);
log.recordsAfterRestart = Store.getState().winners.length;
log.recordEmptyVisible = q('records-empty-row') ? !q('records-empty-row').hidden : null;

// 后门页
q('tab-secret').click();
await sleep(250);
const special = Store.getState().prizes.find((p) => p.level === '特等奖') || Store.getState().prizes[0];
const emp = Store.getState().employees[7];
q('secret-prize').value = special.id;
q('secret-employee').value = emp.id;
q('secret-lock').checked = true;
q('secret-save').click();
await sleep(300);
log.fixed = JSON.stringify(Store.getState().fixed);
log.secretStatus = txt(q('secret-status'));
log.secretPrizeOptions = q('secret-prize').options.length;
log.secretEmpOptions = q('secret-employee').options.length;

// 全部抽完 → 结束态
const ps = Store.orderedPrizes();
for (const p of ps) {
  let guard = 0;
  while (Store.prizeRemaining(p.id) > 0 && guard < 10) {
    Store.drawRound(p.id, Math.min(p.perRound, Store.prizeRemaining(p.id)));
    guard += 1;
  }
}
await sleep(300);
location.hash = '#/';
await sleep(700);
log.backView = document.body.dataset.view;
log.stageHiddenBack = q('stage-view').hidden;
log.endedVisible = !q('ending-message').hidden;
log.idleHidden = q('stage-idle-message').hidden;
log.drawDisabled = q('draw-button').disabled;
log.drawBtnClass = q('draw-button').className;
log.machineStatus = txt(q('machine-status-text'));
log.eligibleAfterAll = Store.eligibleCount();
return JSON.stringify(log);