import fs from 'node:fs';
import vm from 'node:vm';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k)
};
globalThis.window = globalThis;
globalThis.DOMParser = class { parseFromString() { return { getElementsByTagName: () => [] }; } };
globalThis.UI = { toast: (t, k) => console.log('  toast:', t, k || '') };

vm.runInThisContext(fs.readFileSync('assets/default-data.js', 'utf8'), { filename: 'default-data.js' });
vm.runInThisContext(fs.readFileSync('assets/store.js', 'utf8'), { filename: 'store.js' });

const S = window.Store;
const st = S.getState();
console.log('employees', st.employees.length, 'prizes', st.prizes.length, 'roundSeq', st.roundSeq);
console.log('orderedPrizes:', S.orderedPrizes().map((p) => p.level + '/' + p.qty).join(' → '));
console.log('settings', JSON.stringify(st.settings));
console.log('prize sample', JSON.stringify(st.prizes[0]));

// 1) 阳光奖抽 10 人
const sunny = S.orderedPrizes()[0];
let r = S.drawRound(sunny.id, 10);
console.log('round1 ok', r.ok, 'winners', r.winners && r.winners.length, 'warning', r.warning || '-', 'remaining', S.prizeRemaining(sunny.id));
if (!r.ok) process.exit(1);
const ids = new Set(r.winners.map((w) => w.empId));
console.log('unique winners', ids.size, 'has fixed-mark?', JSON.stringify(r.winners[0]).includes('fixed'));

// 2) 后门：特等奖锁定名单外某人
const special = S.orderedPrizes().slice(-1)[0];
const target = st.employees.find((e) => !ids.has(e.id));
S.saveFixed({ prizeId: special.id, level: special.level, empId: target.id, empName: target.name, lock: true });
// 抽一等奖时，被锁定的人不应出现在别的奖项
const first = S.orderedPrizes().find((p) => p.level === '一等奖');
let pool = S.candidatePool(first.id);
console.log('lock excludes target from other prizes:', !pool.some((e) => e.id === target.id));
r = S.drawRound(first.id, 1);
console.log('first prize winner', r.winners && r.winners[0].empName, 'is not target:', r.winners[0].empId !== target.id);
// 抽特等奖时必中 target
r = S.drawRound(special.id, 1);
console.log('special ok', r.ok, 'winner', r.winners && r.winners[0].empName, 'target', target.name, 'match', r.winners[0].empId === target.id);
console.log('special remaining', S.prizeRemaining(special.id), 'eligible', S.eligibleCount());

// 3) 撤销与重置
const removed = S.undoLastRound();
console.log('undo removed', removed, 'roundSeq', S.getState().roundSeq, 'special remaining', S.prizeRemaining(special.id));

// 4) 福袋权重
const bagCount = {};
for (let i = 0; i < 400; i++) {
  const p = S.pickBagPrize();
  bagCount[p.level] = (bagCount[p.level] || 0) + 1;
}
console.log('bag distribution over 400:', JSON.stringify(bagCount));

// 5) 清空记录
S.resetWinners();
console.log('after resetWinners: winners', S.getState().winners.length, 'roundSeq', S.getState().roundSeq);

// 6) 员工增删改与设置
console.log('upsert new:', S.upsertEmployee({ empNo: 'ZG001', name: '测试改名', dept: '测试部' }));
console.log('employee 1 now:', S.getState().employees[0].name, S.getState().employees[0].dept);
S.setEmployeeActive(S.getState().employees[0].id, false);
console.log('active after toggle:', S.getState().employees[0].active);
S.deleteEmployee(S.getState().employees[0].id);
console.log('employees after delete:', S.getState().employees.length);
S.updateSettings({ title: 'X', defaultMode: 'bag', sound: false });
console.log('settings after update:', JSON.stringify(S.getState().settings));

// 7) 持久化
console.log('localStorage saved bytes:', (store.get('zero-gumball-lottery-v1') || '').length);
console.log('ALL STORE CHECKS DONE');