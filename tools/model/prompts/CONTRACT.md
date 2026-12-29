# 零点扭蛋局 · 三份脚本之间必须遵守的契约

页面加载顺序：xlsx.full.min.js → jszip.min.js → pinyin-pro.js → default-data.js → store.js → app.js → admin.js
（assets/default-data.js 定义全局 `window.DEFAULT_LOTTERY_DATA`：
`{ theme:{ title, english, idle, closing }, congrats:{ [奖项等级]: 一句话 }, employees:[{empNo,name,dept}], prizes:[{level,name,qty,perRound,rate,desc,image}] }`）

## 1. store.js —— `window.Store`（IIFE，'use strict'，ES2017 语法，不用可选链/空值合并以兼容旧浏览器）

### 持久化
- localStorage key：`zero-gumball-lottery-v1`
- 状态结构（每次 save 时整体写入；图片是 dataURL 字符串）：

```js
{
  settings: { title, subtitle, idleMessage, endingMessage, defaultMode: 'tier' | 'bag', removeWinner: true, sound: true },
  congrats: { [level]: string },       // 来自 DEFAULT.congrats，可被 updateSettings 修改
  employees: [{ id, empNo, name, dept, note, active: true|false }],
  prizes:    [{ id, level, name, qty, perRound, rate, image, desc }],
  winners:   [{ id, round, time: 'YYYY-MM-DD HH:mm:ss', prizeId, level, prizeName, image, empId, empName, empNo, dept }],
  roundSeq: number,
  fixed: { prizeId, level, empId, empName, lock: false }
}
```
- 首次加载：localStorage 无数据时用 `DEFAULT_LOTTERY_DATA` 构建初始状态（员工的 id：有工号用 `'no_'+工号`，否则 `uid('emp')`；奖项 id 用 `uid('prize')`）。
- `normalizeState(parsed)`：读取旧/脏数据时补齐缺失字段、纠正类型；员工 active 仅 `false` 视为不参与；roundSeq 缺失时由 winners 最大轮次推出。
- `save()`：防抖 60ms 写 localStorage 后 `emit()`；若写入抛异常（容量满）用 `console.error` 并在 `window.UI && UI.toast` 时提示。
- `saveNow()`：立即写入并返回 boolean。

### 导出 API（window.Store = { ... }）
- `getState()` → state 引用（调用方只读）
- `subscribe(fn)` → 取消订阅函数；每次 save()/saveNow()/setEmployeeActive 后以 `fn(state)` 通知
- `saveNow()`
- `resetAll()` → 重置为内置示例数据（清空 winners、fixed），save()，返回新 state
- `orderedPrizes()` → 按抽奖顺序（小奖在大奖之前）返回奖品数组：`state.prizes.slice().reverse()`（奖品清单是大奖在前）
- `prizeWonCount(prizeId)` → number
- `prizeRemaining(prizeOrId)` → number = max(0, qty - won)
- `employeeWon(empId)` → boolean
- `eligibleCount()` → 未中奖（removeWinner 时）且 active 的员工数
- `resolveFixedPrize()` → fixed 对应 prize 或 null（先按 prizeId 再按 level 找）
- `resolveFixedEmployee()` → fixed 对应 employee 或 null（先按 empId 再按 empName 找）
- `candidatePool(prizeId)` → 可参与员工数组：active 且（removeWinner 时）未中奖；若 fixed.lock 为 true 且锁定的奖项不是 prizeId，则把被锁定的人从其他奖项的池里排除
- `drawRound(prizeId, count)` → `{ ok, winners?, warning?, error? }`
  - 剩余不足时按剩余数量抽；从 candidatePool 用 `crypto.getRandomValues` 无放回抽取（拒绝采样避免取模偏差）；
  - 若 fixed 指定的奖项就是该奖项且锁定了员工（该员工存在、active、未中奖），必须保证该员工在本轮 winners 内（放最后一个），否则按随机并给 warning 文案；
  - 写入 roundSeq+1 的记录并 save()；** winners 记录里绝不保存任何“被指定/内定”标记**。
- `pickBagPrize()` → 从仍有剩余的奖项里按 `rate` 权重随机选一个（权重全为 0 时随机取一个剩余奖项；无剩余返回 null）
- `undoLastRound()` → 删除最大轮次的全部记录、回退 roundSeq，save()，返回删除条数
- `resetWinners()` → winners=[], roundSeq=0, save()
- `upsertEmployee({ empNo, name, dept, note, active })` → 'added' | 'updated'（empNo 非空只按工号匹配；否则按姓名），save()
- `setEmployeeActive(id, active)` → 立即 saveNow() 并 emit()
- `deleteEmployee(id)`；`clearEmployees()`
- `addPrize({ level, name, qty, perRound, rate, image, desc })` → 规范化（qty/perRound 至少 1 的整数；rate 允许 0，非法时回退 1）后 push、save()，返回新奖品
- `deletePrize(id)`；`clearPrizes()`
- `updateSettings(patch)` → `Object.assign(state.settings, patch)`，save()（patch 可以是 { title, subtitle, idleMessage, endingMessage, defaultMode, removeWinner, sound }）
- `saveFixed(patch)` → 合并进 state.fixed，save()
- `async importEmployees(file)` → `{ added, updated, skipped, inactive, total }`
- `async importPrizes(file)` → `{ count, withImage }`
- `exportWinners()` → 用 XLSX 构建并下载 `中奖名单_YYYYMMDD-HHmmss.xlsx`；无记录时 `UI.toast('还没有中奖记录','error')` 并返回 false
- `buildWinnerWorkbook()` → XLSX workbook（列：序号、轮次、中奖时间、奖项、奖品、姓名、工号、部门、领取签字、备注；冻结首行+自动筛选）

### Excel 导入细节（必须实现，可直接参考旧版算法）
- `importEmployees`：XLSX 读取（csv 支持 utf-8/gbk）；优先选工作表名含 员工/名单/人员；表头行在前 10 行里找含「姓名」的一行；列名别名匹配：工号（工号/员工编号/编号/empno/id）、姓名（姓名/名字/员工姓名/name）、部门（部门/中心/团队/department/dept）、备注（备注/说明/note）、参与状态（参与状态/抽奖资格/是否参与/参与抽奖/资格状态/是否抽奖）。参与状态留空=参与；含 不参与/不参加/不抽奖/排除/回避/离职/请假/缺席/外派/嘉宾/工作人员/主持/否/false/inactive/exclude/no 视为不参与。空姓名跳过。最后统一 save()。
- `importPrizes`：选名含 奖品/奖项/礼品 的工作表；表头行找含「奖品名称/名称/奖品」的一行；别名：奖项等级（奖项等级/奖项级别/奖项/等级/奖等）、奖品名称（奖品名称/奖品名/礼品名称/奖品/名称）、数量（奖品数量/数量/总数/名额）、每轮人数（每轮抽取人数/每轮人数/单次抽取人数/每轮/一轮人数）、中奖率（中奖率/中奖权重/权重/中奖概率/概率）、图片链接（图片链接/图片地址/图片url/url）、说明（奖品说明/说明/描述/备注）。**中奖率列可能写成 `3.1%` 这类带百分号的文本，解析时去掉 % 取数值。**
- 奖品图片：先用 JSZip 从 xlsx 包内提取嵌入图片（xl/drawings 锚点 from.row 与工作表行号对应，兼容 oneCellAnchor/twoCellAnchor/absoluteAnchor；需处理 r:id 命名空间），按行匹配到奖品；无嵌入图时回退「图片链接」列；dataURL 图片用 canvas 压到最长边 420px 的 JPEG（0.85）再存；**链接若是相对路径原样保留，若是 http(s) 且域名外部的也原样保留**（示例数据里是 `assets/prizes/xxx.jpg` 相对路径）。
- 导入成功后：state.prizes 整体替换为解析结果；若 fixed.level 命中新奖项则更新 fixed.prizeId；save()。
- 以上解析逻辑请写成清晰的小函数；不要引用任何外部网络；不要出现 AI 相关字样。

## 2. app.js —— 只负责大屏 `#stage-view`（不碰控制台面板）
- 全局 `window.UI = { toast(text, kind) }`：往 `#toast-wrap` 追加 `.toast`（kind: 'ok'|'error'|''），2.6s 后移除。
- 初始化：读 `Store.getState()` 渲染标题/副标语/待机口号/当前奖项卡；订阅 Store 变化刷新；监听 `hashchange` 与 `body[data-view]` 变化：当视图为 `admin` 时暂停大屏动画循环与提示音，回到 `stage` 时恢复并刷新。
- 所有图标使用 index.html 里已定义的 `<symbol id="i-xxx">`（用 `<use href="#i-xxx">`），按钮切换图标时改 `<use>` 的 href（如 `#i-volume-2` / `#i-volume-x`）。
- 所有 DOM id 以 index.html 实际存在的为准，不要改 index.html 的结构。

## 3. admin.js —— 只负责控制台 `#admin-view`
- 路由：`location.hash === '#/admin'` 时 `document.body.dataset.view='admin'`，显示 `#admin-view`、隐藏 `#stage-view`；否则反向。监听 hashchange。点击 `#back-to-stage` → `location.hash='#/'`；点击 `#admin-open`（在 app.js 还是 admin.js 里绑定都行，建议 admin.js）→ `location.hash='#/admin'`。
- 标签页：`#tab-xxx` 与 `#panel-xxx` 用 data-tab/data-panel 对应，点击切换 active 类；进入控制台默认显示 import。
- 订阅 Store 变化重绘各面板；任何按钮操作结果用 `UI.toast` 反馈。
- 不要出现 AI 相关字样，不要写“必填”等占位提示文案之外的废话。