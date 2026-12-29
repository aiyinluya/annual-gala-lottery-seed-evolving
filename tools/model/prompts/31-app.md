你是资深创意前端与动效工程师（Canvas 2D + WebAudio 合成音效方向）。我们为 2027 年会做了一套全新概念的网页抽奖大屏「零点扭蛋局」：整块大屏是一台奶油纸白 #F4EFE4 的透明扭蛋机，108 个名字是彩色球在超大 2027 前面碰撞盘旋；中奖球沿斜轨道滚到出货口，咔哒裂开，奖票像超市小票一样滑出。配色：奶油纸白 #F4EFE4、深墨绿 #163B40、番茄红 #FF5A45、电光蓝 #2F6BFF、蛋黄黄 #FFD447、薄荷青 #72D6C9。

`index.html`、`assets/style.css`（稍后由另一位同事编写）和 `assets/store.js`（数据层）已经定稿，现在请你从零编写**大屏脚本 `assets/app.js`**，它只负责 `#stage-view` 大屏的渲染、动画与交互（控制台 `#admin-view` 由 `admin.js` 负责，你不要碰控制台面板）。

## 一、必须遵守的接口
- 全局 `window.UI = { toast(text, kind) }`：在 `#toast-wrap` 里追加 `<div class="toast">`（kind 为 'ok' | 'error' | ''，可加 `toast-ok` / `toast-error` 修饰类），2.6 秒后加上 `.is-leaving` 并移除。
- 数据层 `window.Store`（已存在，直接用）：`getState()` 返回 `{ settings:{title,subtitle,idleMessage,endingMessage,defaultMode:'tier'|'bag',removeWinner,sound}, congrats:{[level]:string}, employees:[{id,empNo,name,dept,active}], prizes:[{id,level,name,qty,perRound,rate,image,desc}], winners:[{id,round,time,prizeId,level,prizeName,image,empId,empName,empNo,dept}], roundSeq, fixed }`；其余 API：`subscribe(fn)`、`orderedPrizes()`（已按抽奖顺序：阳光奖→…→特等奖 排好）、`prizeRemaining(prizeOrId)`、`prizeWonCount(id)`、`eligibleCount()`、`drawRound(prizeId, count)` → `{ok, winners, warning, error}`、`pickBagPrize()` → 奖品或 null、`resetAll()`、`updateSettings(patch)`、`saveNow()`。**不要直接改 state 里的字段**，修改一律走 Store API。
- 脚本是 IIFE `(function(){ 'use strict'; ... })();`，不用 ES Module、不用 `?.` `??` `replaceAll` 等过新语法；不引任何外部资源/字体/音频，音效全部用 WebAudio 合成。
- 页面在 `DOMContentLoaded` 后执行（脚本位于 body 末尾，直接执行即可，但请做好 DOM 就绪判断）。
- DOM 只使用 index.html 里已有的 id / class / template；可以给已有元素增删状态类（如 `is-active`、`is-spinning`、`is-rolling`、`is-visible`）和 `hidden` 属性，可以用 `style.setProperty('--变量', 值)` 传动态参数，但不要重写整块 innerHTML 覆盖 index 的结构。
- 所有图标都在 index 的 SVG `<symbol id="i-xxx">` 里，不要自己拼图标。

## 二、大屏状态机与交互（务必逐条实现）
状态：`idle`（待机）→ `spinning`（旋涡蓄力）→ `slowing`（慢镜锁定）→ `revealing`（球滚出、裂开、名字逐个出现）→ `ticket`（奖票弹窗）→ 回到 `idle` 或 `ended`。

1. **待机**：读 state 填充 `#stage-title` `#stage-subtitle` `#stage-idle-message` `#ending-message` 文案（settings 为空时保留 index 里的默认文字）。右侧奖项盘显示当前奖项（`#prize-dial-options` 按 `Store.orderedPrizes()` 生成 `<li class="prize-dial-option">`，含奖项等级文字；当前项加 `.is-active`；`#prize-wheel` 用 CSS 变量 `--dial-rotation`（单位 deg）或直接 `style.transform = 'rotate(' + deg + 'deg)'` 旋转使当前项指向顶部指针，每项间隔 `360 / n` 度；`#current-prize-index` 显示两位序号如 `03`）。当前奖项卡（`#current-prize-level/name/description`）、`#current-prize-image`（有图显示并隐藏 `#current-prize-placeholder`，无图反之）、`#prize-remaining`、`#prize-round-size`（= min(perRound, 剩余)）、`#eligible-count`、`#base-round-size`、`#stage-round-label`（`第 NN 轮`，NN = state.roundSeq + 1，两位补零）、`#winner-count-badge`（>0 时显示中奖人数）、`#prize-mode-label`（tier 模式「按奖项逐轮」/ bag 模式「随机福袋」）。待机时若没有任何可参与员工或没有奖品，底座按钮置为不可用外观并提示，但不要自动弹窗；点击开始才弹 `#empty-modal`。
2. **切换奖项**：`#prize-prev` / `#prize-next` / 键盘 `←` `→` 仅在 idle 生效，只在 `Store.orderedPrizes()` 里 `prizeRemaining > 0` 的奖项间循环切换（`#prize-wheel` 平滑旋转，给 wheel 加 `.is-spinning` 过渡类或直接依赖 CSS transition）。切换后刷新卡片；当前项抽完自动跳到下一个仍有剩余的奖项，全部没有剩余 → 进入 `ended`：显示 `#ending-message`、隐藏 `#stage-idle-message`，`#draw-button` 禁用（加 `.is-disabled` 并 `disabled` 属性），`#machine-status-text` 显示「今晚的奖都发完啦」；抽完后的数据变化（Store 变化）也要触发这个判断。
3. **开始**（`#draw-button` 点击 / `空格` keydown（忽略长按 repeat）/ `M` 切换 tier↔bag 模式并 toast 提示；`V` 切换静音并写回 `Store.updateSettings({sound})`）：空闲且可抽时进入 spinning：给 `#gumball-machine` 加 `.is-spinning`，`#draw-button-label` 改「停！」并切换 `#draw-play-icon` / `#draw-stop-icon` 的 hidden，`#machine-status-text` 依次显示「摇起来咯」「好运正在加速」之类；按钮内 `#charge-progress` 的 `stroke-dashoffset` 在 6.5 秒内从 `100` 线性走到 `0`（超过 6.5 秒自动进入停止流程，蓄力长短不影响结果）；`#draw-timer` 显示已经滚动的秒数如 `2.4s`，停止后隐藏；球舱里所有名字球由缓慢漂浮加速成绕舱心旋转的旋涡（转速随蓄力时间上升、外圈球线速度比内圈大、带拖尾）。**滚动不足 2.2 秒时再次按空格/点击忽略，可轻轻抖动按钮提示**。
4. **停止**：进入 slowing 时：**立即**确定结果并保存——tier 模式 `Store.drawRound(当前奖项.id, Math.min(当前奖项.perRound, 剩余))`；bag 模式先 `Store.pickBagPrize()` 得奖品（null 则回 `idle` 并 toast「所有奖项都已发完」），再 `Store.drawRound(奖品.id, 1)`。返回 `ok=false` 则回 idle 并把 `error` toast 出来。结果 `winners` 只用于动画与展示；`warning` 不为空时用 `UI.toast(warning, 'error')` 提示。slowing 持续 2.2~2.8 秒：画面压暗约 20%（给 `#gumball-machine` 加 `.is-slowing`），`#winner-spotlight` 显示并扫过球群，球速逐渐减到接近静止，按名字锁定中奖者所在的球（球用蛋黄黄 #FFD447 高亮 + 发光描边），其余球降低不透明度并保留速度拖影；球舱里如果找不到某位中奖者的球（例如没画出来）也要保证后续流程继续。
5. **揭晓**：给机器加 `.is-revealing`，隐藏 `#winner-spotlight`（淡出），显示 `#reveal-layer`（去掉 hidden 并加 `.is-visible`）：`#reveal-kicker` 写「本轮中奖」；`#reveal-grid` 里按中奖顺序逐个插入 `<div class="reveal-name"><strong>姓名</strong><span>部门</span></div>`，每人间隔 0.35 秒，追加 `.is-visible` 触发放大出现；`#reveal-grid` 的 `data-layout`：1~3 人 `row`，4~6 人 `grid`，7~10 人 `cols`。同时 `#chute-track` 加 `.is-rolling`，让 `#track-ball`（去掉 hidden，显示第一个中奖人的姓氏或「蛋」字，背景用当前奖项颜色）沿轨道从左上滚到出货口（用 Web Animations API `el.animate([...], {duration: 700, easing: 'cubic-bezier(.3,.7,.4,1)'})` 或 CSS 类，自行保证能执行；不支持的浏览器直接落到终点），到达后 `#track-ball` 隐藏、给 `#winner-exit` 写入一个 `.exit-egg` 蛋壳元素并加 `.is-cracked` 做弹跳两下 + 裂开的动画（约 0.9 秒后移除）。每次名字出现时播放 pop 音效。全部名字出现后停 0.8 秒。
6. **奖票弹窗**：给 `#winner-modal` 去掉 hidden、`aria-hidden="false"`，下一帧加 `.is-open`（CSS 负责滑出/入场过渡）。填充：`#winner-modal-title`（如「特等奖 · 好运中奖票」）、`#winner-prize-level`、`#winner-prize-name`（奖品完整名称）、`#winner-prize-description`（奖品说明 desc，没有就留空）、`#winner-prize-image` / `#winner-prize-placeholder`、`#winner-round-meta`（`第 NN 轮 · 共 M 人中奖`）。`#winner-cards` 用 `#winner-card-template` 克隆生成：`.winner-card-index` 两位序号，`.winner-name` 姓名，`.winner-department` 部门，`.winner-employee-no` 有工号显示「工号 XXX」否则隐藏该节点；`#winner-cards` 与 `#reveal-grid` 一样按人数设置 `data-layout`（row/grid/cols）。`#winner-greeting` 取 `state.congrats[winner.level]`，没有就用「恭喜中奖，把这份好运带进新的一年。」。同时 `#stage-ticket` 去掉 hidden 并加 `.is-printed`，填 `#stage-ticket-prize`（奖品名）、`#stage-ticket-name`（首位中奖人姓名 + 人数>1 时「等 N 人」）。弹窗打开时触发彩纸：约 2.8 秒（特等奖 3.6 秒且分两波），纸带是细长条 + 小圆片，颜色只用 番茄红 #FF5A45、电光蓝 #2F6BFF、蛋黄黄 #FFD447、薄荷青 #72D6C9、奶油白 #F4EFE4，不要金色；落在 `#confetti-canvas` 上，画布用 fixed 全屏并适配 devicePixelRatio 与窗口尺寸变化。特等奖（level 为「特等奖」）额外：给 `#stage-view` 加 `.is-grand` 约 2 秒，让环境光闪两次、播放低频轰鸣。
7. **关闭弹窗 / 下一轮**：`Enter`、`#winner-next` 点击、`#winner-modal-close`、点 `#winner-modal-backdrop` 都可关闭（弹窗打开 300ms 内忽略回车，防连按）。关闭时：`#winner-modal` 移除 `.is-open` 并加回 hidden、`aria-hidden="true"`；清空 `#winner-cards` 和 `#reveal-grid`；隐藏 `#reveal-layer`、`#track-ball`、`#stage-ticket`；`#gumball-machine` 移除 `.is-slowing/.is-revealing/.is-grand`、`#stage-view` 移除 `.is-grand`。然后刷新数据驱动的展示：刚抽的奖项若已抽完则自动切到下一个有剩余的奖项；没有剩余的进入 ended（第 2 条）。**关闭后 0.6 秒内的空格/按钮点击一律忽略**（键盘按键还必须是在弹窗关闭之后重新按下的 keyup/keydown，不要用长按状态）。
8. **中奖名单抽屉**：`#winner-list-button` 打开 `#winner-drawer`（去 hidden、aria-hidden=false，下一帧加 `.is-open`），`#winner-drawer-backdrop`/`#winner-drawer-close` 关闭；渲染 `#winner-list`：按轮次从新到旧列出每轮（`<section class="winner-round"><header class="winner-round-head"><span class="winner-round-no">第 NN 轮</span><span class="winner-round-level">奖项 · 奖品名</span><span class="winner-round-time">时间</span></header><ul class="winner-round-list"><li><strong>姓名</strong><span>部门</span></li>…</ul></section>`）；`#winner-drawer-count` 显示「已产生 N 位幸运儿」；无记录时显示 `#winner-drawer-empty`、隐藏列表。
9. **空数据弹窗**：`#empty-modal` 在没有任何可抽（无员工 / 无可参与的人 / 无奖品 / 可参与人数为 0）时点开始弹出；`#empty-close`、`#empty-modal-backdrop` 关闭；`#empty-go-import` → `location.hash = '#/admin'`。`#empty-modal-title`/`#empty-modal-description` 可按原因写（如「还没有可参与的名单」「这份名单里已经没有可以抽的人了」）。
10. **键盘**：`空格` 开始/停止（页面处于控制台 `document.body.dataset.view === 'admin'` 时不响应任何大屏快捷键，也不要处理输入框内按键：事件目标为 input/textarea/select 时跳过）；`←` `→` 切奖项；`Enter` 下一轮；`V` 静音；`M` 切模式；**长按 `R` 满 3 秒**（keydown 计时，提前 keyup 取消）弹 `confirm('确定要清空全部抽奖数据并恢复示例名单吗？')`，确认就 `Store.resetAll()`、重置到第一个奖项并 `UI.toast('已恢复示例数据','ok')`。
11. **工具按钮**：`#sound-toggle` 切换音效并切换 `#sound-on-icon`/`#sound-off-icon` 的 hidden、更新 `aria-pressed`；`#fullscreen-button` 用 `document.documentElement.requestFullscreen()` / `document.exitFullscreen()`，监听 `fullscreenchange` 切换两个图标显隐；`#admin-open` 不用你管（它是 `<a href="#/admin">`，由 admin.js 路由）。
12. **视图切换**：监听 `window` 的 `hashchange` 和 `document.body` 的 `data-view` 变化（MutationObserver）。当 `document.body.dataset.view === 'admin'` 时暂停 requestAnimationFrame 循环（`cancelAnimationFrame`，恢复时重新启动同一个 loop 函数，避免叠加多份循环）与一切滚动音；回到 `stage` 时恢复循环并刷新数据展示。首次加载时如果 hash 是 `#/admin` 则不要启动循环。
13. `Store.subscribe(...)` 时只重绘数据相关部分（奖项盘、卡片、轮次号、徽标），**不要在 spinning/slowing/revealing 期间重建奖项盘或打断动画**；在 idle 时重绘。`Store.updateSettings({sound})` 会立即触发 subscribe，避免死循环（比较值再更新）。

## 三、Canvas 扭蛋机（`#ball-canvas`，内部像素固定 960×640，CSS 负责显示尺寸）
- 用 2D Canvas 画舱内所有名字球：参与抽奖（active 且未中奖，或按 `Store.getState().employees` 里 active 的员工）每人一个球——球半径按人数自适应（108 人时约 21~24px，人少时可放大到 30px），颜色从 番茄红 #FF5A45、电光蓝 #2F6BFF、蛋黄黄 #FFD447、薄荷青 #72D6C9、奶油白 #F4EFE4 里按人稳定取色（同一人每次一样），球体有高光 + 深墨绿 #163B40 描边，球面写名字：2 字全名，3 字全名（字号约 球半径*0.62），超过 3 字取前 2 字 + '…' 或取后两字，保持可读；深色球配奶油色字、浅色球配墨绿字。
- 物理：球舱为宽 960 高 640 的圆角矩形内区（留 28px 边距，底部略收），球与球之间做简单的圆-圆弹性碰撞（108 个球用网格或 O(n²) 都可，60fps 下 O(n²) 约 1.2 万次可接受，但请保持每帧只算一次），待机时受缓慢向上/随机“冒泡”微扰漂浮，绝不重叠穿透；
- spinning：加入绕舱心的旋转速度场（切向速度随蓄力从 0.02 升到 0.12 rad/帧，切向速度叠加离心外推），带半透明拖尾（每帧用 `rgba(244,239,228,0.35)` 清屏或根据舱底色处理，不要留残影过重）；slowing：速度场按缓动衰减到 0（用 2.5 秒），非中奖球 `globalAlpha` 降到 0.22，中奖球半径呼吸放大到 1.25 倍、外壳发光（shadowBlur + #FFD447），并固定到前景不被其他球盖住；
- `#ball-canvas` 的 CSS 尺寸由样式表控制，绘制时按 960×640 坐标即可；请把绘制的舱底色处理干净（不要盖住 `.glass-shine`）。
- 不要用第三方物理库；全部自己写。

## 四、WebAudio 合成音效（不加载任何音频文件）
在第一次用户手势（点击或按键）时创建/恢复 `AudioContext`，之后按 `state.settings.sound` 决定是否发声（静音时不创建新节点）。至少合成：按钮机械「咔哒」、蓄力上行音阶/越来越密的碰撞声、慢镜心跳（每 0.6s 一次，低频 sine 短脉冲）、名字出现的 pop 与清脆铃音、特等奖低频轰鸣、弹窗的出票声（短促噪声）与和弦。控制音量在舒适范围（总输出约 0.15 以内），不要出现刺耳高频；有重复节点时在 spin 结束时停止并清理。

## 五、输出要求
- 只输出完整 `assets/app.js` 源码，不要 markdown 代码围栏，不要解释文字，文件结尾留一个换行。
- 代码必须自洽：所有变量先定义后使用、所有 setInterval/setTimeout 在状态切换时清理、不能有 `undefined` 的 dom 引用（index 里的 id 每个都真实存在）。写之前先通读 index.html。
- 用户可见文字符合「零点扭蛋局」的活泼语气，但不要出现 AI、模型、生成、GPT 等字眼，不要新增 index 里没有的菜单/按钮。

===== 以下是定稿的 index.html =====

<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#F4EFE4">
  <title>零点扭蛋局 · 2027 年会抽奖</title>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%23F4EFE4'/%3E%3Cpath d='M19 25h26l-3 27H22L19 25Z' fill='%23FFD447' stroke='%23163B40' stroke-width='4' stroke-linejoin='round'/%3E%3Ccircle cx='32' cy='25' r='15' fill='%23FF5A45' stroke='%23163B40' stroke-width='4'/%3E%3Cpath d='M24 17c2-3 6-4 9-3' fill='none' stroke='%23F4EFE4' stroke-width='3' stroke-linecap='round'/%3E%3C/svg%3E">
  <link rel="stylesheet" href="assets/style.css?v=20261229b">
</head>
<body data-view="stage">
  <svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" focusable="false">
    <defs>
      <symbol id="i-volume-2" viewBox="0 0 24 24">
        <path d="M11 5 6 9H2v6h4l5 4V5Z"/>
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
      </symbol>
      <symbol id="i-volume-x" viewBox="0 0 24 24">
        <path d="M11 5 6 9H2v6h4l5 4V5Z"/>
        <line x1="22" y1="9" x2="16" y2="15"/>
        <line x1="16" y1="9" x2="22" y2="15"/>
      </symbol>
      <symbol id="i-list" viewBox="0 0 24 24">
        <line x1="8" y1="6" x2="21" y2="6"/>
        <line x1="8" y1="12" x2="21" y2="12"/>
        <line x1="8" y1="18" x2="21" y2="18"/>
        <line x1="3" y1="6" x2="3.01" y2="6"/>
        <line x1="3" y1="12" x2="3.01" y2="12"/>
        <line x1="3" y1="18" x2="3.01" y2="18"/>
      </symbol>
      <symbol id="i-maximize" viewBox="0 0 24 24">
        <path d="M8 3H5a2 2 0 0 0-2 2v3"/>
        <path d="M21 8V5a2 2 0 0 0-2-2h-3"/>
        <path d="M3 16v3a2 2 0 0 0 2 2h3"/>
        <path d="M16 21h3a2 2 0 0 0 2-2v-3"/>
      </symbol>
      <symbol id="i-minimize" viewBox="0 0 24 24">
        <path d="M8 3v3a2 2 0 0 1-2 2H3"/>
        <path d="M21 8h-3a2 2 0 0 1-2-2V3"/>
        <path d="M3 16h3a2 2 0 0 1 2 2v3"/>
        <path d="M16 21v-3a2 2 0 0 1 2-2h3"/>
      </symbol>
      <symbol id="i-settings" viewBox="0 0 24 24">
        <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2Z"/>
        <circle cx="12" cy="12" r="3"/>
      </symbol>
      <symbol id="i-arrow-left" viewBox="0 0 24 24">
        <line x1="19" y1="12" x2="5" y2="12"/>
        <polyline points="12 19 5 12 12 5"/>
      </symbol>
      <symbol id="i-arrow-right" viewBox="0 0 24 24">
        <line x1="5" y1="12" x2="19" y2="12"/>
        <polyline points="12 5 19 12 12 19"/>
      </symbol>
      <symbol id="i-play" viewBox="0 0 24 24">
        <polygon points="6 3 20 12 6 21 6 3"/>
      </symbol>
      <symbol id="i-square" viewBox="0 0 24 24">
        <rect x="6" y="6" width="12" height="12" rx="2"/>
      </symbol>
      <symbol id="i-gift" viewBox="0 0 24 24">
        <rect x="3" y="8" width="18" height="4" rx="1"/>
        <path d="M12 8v13"/>
        <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/>
        <path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>
      </symbol>
      <symbol id="i-x" viewBox="0 0 24 24">
        <line x1="18" y1="6" x2="6" y2="18"/>
        <line x1="6" y1="6" x2="18" y2="18"/>
      </symbol>
      <symbol id="i-sparkles" viewBox="0 0 24 24">
        <path d="m12 3-1.9 5.1L5 10l5.1 1.9L12 17l1.9-5.1L19 10l-5.1-1.9L12 3Z"/>
        <path d="M5 3v4M3 5h4M19 17v4M17 19h4"/>
      </symbol>
      <symbol id="i-ticket" viewBox="0 0 24 24">
        <path d="M3 9a3 3 0 0 1 0 6v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4a3 3 0 0 1 0-6V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v4Z"/>
        <path d="M13 5v2M13 11v2M13 17v2"/>
      </symbol>
      <symbol id="i-users" viewBox="0 0 24 24">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      </symbol>
      <symbol id="i-trophy" viewBox="0 0 24 24">
        <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/>
        <path d="M7 6H3v2a4 4 0 0 0 4 4M17 6h4v2a4 4 0 0 1-4 4"/>
      </symbol>
      <symbol id="i-upload" viewBox="0 0 24 24">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="17 8 12 3 7 8"/>
        <line x1="12" y1="3" x2="12" y2="15"/>
      </symbol>
      <symbol id="i-file-spreadsheet" viewBox="0 0 24 24">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/>
        <polyline points="14 2 14 8 20 8"/>
        <path d="M8 13h8M8 17h8M10 13v6M14 13v6"/>
      </symbol>
      <symbol id="i-download" viewBox="0 0 24 24">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="7 10 12 15 17 10"/>
        <line x1="12" y1="15" x2="12" y2="3"/>
      </symbol>
      <symbol id="i-database" viewBox="0 0 24 24">
        <ellipse cx="12" cy="5" rx="9" ry="3"/>
        <path d="M3 5v14a9 3 0 0 0 18 0V5"/>
        <path d="M3 12a9 3 0 0 0 18 0"/>
      </symbol>
      <symbol id="i-check-circle" viewBox="0 0 24 24">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
        <polyline points="22 4 12 14.01 9 11.01"/>
      </symbol>
      <symbol id="i-alert-triangle" viewBox="0 0 24 24">
        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/>
        <line x1="12" y1="9" x2="12" y2="13"/>
        <line x1="12" y1="17" x2="12.01" y2="17"/>
      </symbol>
      <symbol id="i-search" viewBox="0 0 24 24">
        <circle cx="11" cy="11" r="8"/>
        <line x1="21" y1="21" x2="16.65" y2="16.65"/>
      </symbol>
      <symbol id="i-user-plus" viewBox="0 0 24 24">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <line x1="19" y1="8" x2="19" y2="14"/>
        <line x1="22" y1="11" x2="16" y2="11"/>
      </symbol>
      <symbol id="i-trash" viewBox="0 0 24 24">
        <polyline points="3 6 5 6 21 6"/>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
        <line x1="10" y1="11" x2="10" y2="17"/>
        <line x1="14" y1="11" x2="14" y2="17"/>
      </symbol>
      <symbol id="i-plus" viewBox="0 0 24 24">
        <line x1="12" y1="5" x2="12" y2="19"/>
        <line x1="5" y1="12" x2="19" y2="12"/>
      </symbol>
      <symbol id="i-sliders" viewBox="0 0 24 24">
        <line x1="4" y1="21" x2="4" y2="14"/>
        <line x1="4" y1="10" x2="4" y2="3"/>
        <line x1="12" y1="21" x2="12" y2="12"/>
        <line x1="12" y1="8" x2="12" y2="3"/>
        <line x1="20" y1="21" x2="20" y2="16"/>
        <line x1="20" y1="12" x2="20" y2="3"/>
        <line x1="1" y1="14" x2="7" y2="14"/>
        <line x1="9" y1="8" x2="15" y2="8"/>
        <line x1="17" y1="16" x2="23" y2="16"/>
      </symbol>
      <symbol id="i-rotate-ccw" viewBox="0 0 24 24">
        <polyline points="1 4 1 10 7 10"/>
        <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>
      </symbol>
      <symbol id="i-undo" viewBox="0 0 24 24">
        <path d="M3 7v6h6"/>
        <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>
      </symbol>
      <symbol id="i-refresh" viewBox="0 0 24 24">
        <polyline points="23 4 23 10 17 10"/>
        <polyline points="1 20 1 14 7 14"/>
        <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
      </symbol>
      <symbol id="i-shield" viewBox="0 0 24 24">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>
        <path d="m9 12 2 2 4-4"/>
      </symbol>
      <symbol id="i-save" viewBox="0 0 24 24">
        <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/>
        <polyline points="17 21 17 13 7 13 7 21"/>
        <polyline points="7 3 7 8 15 8"/>
      </symbol>
      <symbol id="i-lock" viewBox="0 0 24 24">
        <rect x="3" y="11" width="18" height="11" rx="2"/>
        <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
      </symbol>
      <symbol id="i-clock" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="10"/>
        <polyline points="12 6 12 12 16 14"/>
      </symbol>
      <symbol id="i-edit" viewBox="0 0 24 24">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
        <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5Z"/>
      </symbol>
    </defs>
  </svg>

  <div id="stage-view" class="stage-view">
    <div class="stage-background" aria-hidden="true">
      <div class="bg-grid"></div>
      <div class="bg-glow bg-glow-mint"></div>
      <div class="bg-glow bg-glow-red"></div>
      <span class="deco-ball deco-ball-yellow"></span>
      <span class="deco-ball deco-ball-blue"></span>
      <span class="deco-ball deco-ball-mint"></span>
      <span class="deco-ring"></span>
    </div>
    <canvas id="confetti-canvas" class="confetti-canvas" aria-hidden="true"></canvas>

    <header class="stage-topbar">
      <div class="stage-brand">
        <span class="brand-mark">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <use href="#i-sparkles"></use>
          </svg>
        </span>
        <span class="brand-copy">
          <strong>零点扭蛋局</strong>
          <small>MIDNIGHT GACHA CLUB</small>
        </span>
      </div>

      <div class="stage-tools" aria-label="舞台工具">
        <button id="sound-toggle" class="icon-button" type="button" aria-label="关闭现场音效" aria-pressed="true" title="声音开关">
          <svg id="sound-on-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <use href="#i-volume-2"></use>
          </svg>
          <svg id="sound-off-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" hidden>
            <use href="#i-volume-x"></use>
          </svg>
        </button>
        <button id="winner-list-button" class="icon-button" type="button" aria-label="打开中奖名单" title="中奖名单">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <use href="#i-list"></use>
          </svg>
          <span id="winner-count-badge" class="icon-badge" hidden>0</span>
        </button>
        <button id="fullscreen-button" class="icon-button" type="button" aria-label="进入全屏" title="全屏">
          <svg id="fullscreen-open-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <use href="#i-maximize"></use>
          </svg>
          <svg id="fullscreen-close-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" hidden>
            <use href="#i-minimize"></use>
          </svg>
        </button>
        <a id="admin-open" class="icon-button" href="#/admin" aria-label="打开控制台" title="控制台">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <use href="#i-settings"></use>
          </svg>
        </a>
      </div>
    </header>

    <header class="stage-heading">
      <p class="stage-kicker"><span></span>2027 LUCKY DRAW<span></span></p>
      <h1 id="stage-title">2027，把今晚的好运都摇出来</h1>
      <p id="stage-subtitle" class="stage-subtitle">SPIN INTO THE NEW YEAR</p>
      <p id="stage-idle-message" class="stage-idle-message">人到齐了，就等好运滚起来。</p>
      <p id="ending-message" class="ending-message" hidden>散场以后，也把这份开心带回去吧。</p>
    </header>

    <div class="stage-layout">
      <section class="machine-column" aria-label="透明扭蛋机抽奖区">
        <div class="machine-stage" id="machine-stage">
          <div class="year-backdrop" aria-hidden="true">
            <span id="year-decoration">2027</span>
          </div>

          <div class="gumball-machine" id="gumball-machine">
            <div class="machine-cap">
              <span class="cap-line"></span>
              <span class="cap-label">LUCKY BALL MACHINE</span>
              <span class="cap-line"></span>
            </div>

            <div class="glass-chamber" id="glass-chamber">
              <canvas id="ball-canvas" width="960" height="640" role="img" aria-label="姓名幸运球碰撞与旋涡滚动区">您的浏览器需要支持 Canvas 才能显示幸运球。</canvas>
              <div class="glass-shine" aria-hidden="true"></div>
              <div class="glass-status">
                <span class="status-dot"></span>
                <span id="machine-status-text">好运待命</span>
              </div>
              <div id="draw-timer" class="draw-timer" aria-hidden="true"></div>
              <div id="winner-spotlight" class="winner-spotlight" hidden></div>
              <div id="reveal-layer" class="reveal-layer" aria-live="polite" hidden>
                <p id="reveal-kicker" class="reveal-kicker">本轮中奖</p>
                <div id="reveal-grid" class="reveal-grid" data-layout="auto"></div>
              </div>
            </div>

            <div class="machine-chute" aria-hidden="true">
              <div class="chute-track" id="chute-track">
                <span class="track-rail"></span>
                <span id="track-ball" class="track-ball" hidden></span>
              </div>
              <div class="chute-lip"></div>
            </div>

            <div class="machine-base">
              <div class="base-side base-side-left">
                <span class="base-label">ROUND</span>
                <strong id="stage-round-label">第 01 轮</strong>
              </div>

              <div class="draw-control">
                <svg class="charge-ring" width="168" height="168" viewBox="0 0 160 160" aria-hidden="true">
                  <circle class="charge-ring-track" cx="80" cy="80" r="70" fill="none" stroke="currentColor" stroke-width="5"></circle>
                  <circle id="charge-progress" class="charge-ring-progress" cx="80" cy="80" r="70" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" transform="rotate(-90 80 80)"></circle>
                </svg>
                <button id="draw-button" class="draw-button" type="button" aria-label="开始抽奖">
                  <svg id="draw-play-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <use href="#i-play"></use>
                  </svg>
                  <svg id="draw-stop-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" hidden>
                    <use href="#i-square"></use>
                  </svg>
                  <span id="draw-button-label">开摇</span>
                </button>
              </div>

              <div class="base-side base-side-right">
                <span class="base-label">THIS ROUND</span>
                <strong><span id="base-round-size">0</span> 人</strong>
              </div>
            </div>
          </div>

          <div class="delivery-area" id="delivery-area">
            <div class="winner-exit" id="winner-exit" aria-live="polite"></div>
            <aside class="ticket-printer" id="ticket-printer" aria-label="奖票出口">
              <div class="printer-head">
                <span class="printer-light"></span>
                <span>LUCKY TICKET</span>
              </div>
              <div class="printer-slot"></div>
              <article id="stage-ticket" class="stage-ticket" hidden>
                <span class="mini-ticket-brand">GOOD LUCK · 2027</span>
                <strong id="stage-ticket-prize">奖品名称</strong>
                <span id="stage-ticket-name">中奖姓名</span>
              </article>
            </aside>
          </div>
        </div>
      </section>

      <aside class="prize-column" aria-label="当前奖项与奖品信息">
        <div class="prize-dial-heading">
          <span>奖项轮盘</span>
          <span id="prize-mode-label">按奖项逐轮</span>
        </div>

        <div class="prize-dial-row">
          <button id="prize-prev" class="dial-arrow" type="button" aria-label="上一个奖项">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <use href="#i-arrow-left"></use>
            </svg>
          </button>

          <div class="prize-dial" id="prize-dial">
            <div id="prize-pointer" class="prize-pointer" aria-hidden="true"></div>
            <div class="prize-wheel" id="prize-wheel">
              <ol id="prize-dial-options" class="prize-dial-options" aria-label="奖项选项"></ol>
              <div class="dial-hub">
                <span id="current-prize-index">01</span>
                <small>PRIZE<br>ROUND</small>
              </div>
            </div>
          </div>

          <button id="prize-next" class="dial-arrow" type="button" aria-label="下一个奖项">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <use href="#i-arrow-right"></use>
            </svg>
          </button>
        </div>

        <article class="current-prize-card" id="current-prize-card" aria-live="polite">
          <div class="current-prize-visual" id="current-prize-visual">
            <img id="current-prize-image" alt="当前奖品图片" hidden>
            <span id="current-prize-placeholder" class="prize-image-placeholder">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <use href="#i-gift"></use>
              </svg>
            </span>
            <span class="prize-visual-label">THIS ROUND PRIZE</span>
          </div>

          <div class="current-prize-copy">
            <p id="current-prize-level" class="current-prize-level">当前奖项</p>
            <h2 id="current-prize-name">奖品准备中</h2>
            <p id="current-prize-description" class="current-prize-description">好运正在路上。</p>

            <div class="prize-stats">
              <div class="prize-stat">
                <span>剩余数量</span>
                <strong id="prize-remaining">0</strong>
              </div>
              <div class="prize-stat">
                <span>本轮人数</span>
                <strong id="prize-round-size">0</strong>
              </div>
              <div class="prize-stat">
                <span>可参与人数</span>
                <strong id="eligible-count">0</strong>
              </div>
            </div>
          </div>
        </article>
      </aside>
    </div>

    <footer class="stage-footer">
      <p id="draw-hint">
        <kbd>空格</kbd> 开摇 / 停止
        <span class="hint-dot">·</span>
        <kbd>←</kbd><kbd>→</kbd> 切换奖项
        <span class="hint-dot">·</span>
        <kbd>Enter</kbd> 下一轮
      </p>
      <span class="stage-footer-mark">GOOD LUCK INTO 2027</span>
    </footer>

    <div id="winner-modal" class="modal-layer winner-modal-layer" role="dialog" aria-modal="true" aria-labelledby="winner-modal-title" aria-hidden="true" hidden>
      <div class="modal-backdrop" id="winner-modal-backdrop"></div>
      <section class="winner-ticket">
        <div class="ticket-perforation" aria-hidden="true"></div>
        <header class="ticket-header">
          <div>
            <p class="ticket-eyebrow">LUCKY WINNING TICKET</p>
            <h2 id="winner-modal-title">好运中奖票</h2>
          </div>
          <button id="winner-modal-close" class="icon-button" type="button" aria-label="关闭中奖弹窗">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <use href="#i-x"></use>
            </svg>
          </button>
        </header>

        <div class="ticket-body">
          <div class="ticket-prize-side">
            <div class="winner-prize-image-wrap">
              <img id="winner-prize-image" alt="中奖奖品图片" hidden>
              <span id="winner-prize-placeholder" class="winner-prize-placeholder">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <use href="#i-gift"></use>
                </svg>
              </span>
            </div>
            <span class="ticket-stamp">GOOD<br>LUCK</span>
          </div>

          <div class="ticket-info-side">
            <p id="winner-prize-level" class="winner-prize-level">奖项等级</p>
            <h3 id="winner-prize-name" class="winner-prize-name">奖品名称</h3>
            <p id="winner-prize-description" class="winner-prize-description"></p>
            <div id="winner-cards" class="winner-cards" data-layout="auto"></div>
            <p id="winner-greeting" class="winner-greeting">恭喜中奖，把这份好运带进新的一年。</p>
          </div>
        </div>

        <footer class="ticket-footer">
          <span id="winner-round-meta" class="winner-round-meta">第 01 轮 · 好运已送达</span>
          <button id="winner-next" class="primary-button" type="button">
            <span>下一轮</span>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <use href="#i-arrow-right"></use>
            </svg>
          </button>
        </footer>
      </section>
    </div>

    <template id="winner-card-template">
      <article class="winner-card">
        <span class="winner-card-index"></span>
        <strong class="winner-name"></strong>
        <span class="winner-department"></span>
        <span class="winner-employee-no"></span>
      </article>
    </template>

    <div id="winner-drawer" class="drawer-layer" aria-hidden="true" hidden>
      <div id="winner-drawer-backdrop" class="drawer-backdrop"></div>
      <aside class="winner-drawer" role="dialog" aria-modal="true" aria-labelledby="winner-drawer-title">
        <header class="drawer-header">
          <div>
            <p class="drawer-eyebrow">WINNER ARCHIVE</p>
            <h2 id="winner-drawer-title">中奖名单</h2>
          </div>
          <button id="winner-drawer-close" class="icon-button" type="button" aria-label="关闭中奖名单">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <use href="#i-x"></use>
            </svg>
          </button>
        </header>
        <div class="drawer-summary">
          <span id="winner-drawer-count">已产生 0 位幸运儿</span>
          <span class="drawer-summary-mark">2027</span>
        </div>
        <div id="winner-list" class="winner-list"></div>
        <div id="winner-drawer-empty" class="drawer-empty">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <use href="#i-ticket"></use>
          </svg>
          <p>还没有中奖记录，第一份好运等你开摇。</p>
        </div>
      </aside>
    </div>

    <div id="empty-modal" class="modal-layer" role="dialog" aria-modal="true" aria-labelledby="empty-modal-title" aria-hidden="true" hidden>
      <div class="modal-backdrop" id="empty-modal-backdrop"></div>
      <section class="empty-dialog">
        <span class="empty-dialog-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <use href="#i-users"></use>
          </svg>
        </span>
        <h2 id="empty-modal-title">还没有可参与的名单</h2>
        <p id="empty-modal-description">先到控制台导入员工名单，再回来摇出今晚的好运。</p>
        <div class="empty-dialog-actions">
          <button id="empty-close" class="secondary-button" type="button">先看看舞台</button>
          <button id="empty-go-import" class="primary-button" type="button">前往导入名单</button>
        </div>
      </section>
    </div>
  </div>

  <div id="admin-view" class="admin-view" hidden>
    <aside class="admin-sidebar">
      <div class="admin-brand">
        <span class="admin-brand-mark">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <use href="#i-sparkles"></use>
          </svg>
        </span>
        <div>
          <strong>零点扭蛋局</strong>
          <span>抽奖控制台</span>
        </div>
      </div>

      <nav class="admin-nav" aria-label="控制台栏目">
        <button id="tab-import" class="admin-tab is-active" type="button" data-tab="import" aria-controls="panel-import" aria-selected="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <use href="#i-upload"></use>
          </svg>
          <span>数据导入</span>
        </button>
        <button id="tab-employees" class="admin-tab" type="button" data-tab="employees" aria-controls="panel-employees" aria-selected="false">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <use href="#i-users"></use>
          </svg>
          <span>员工名单</span>
        </button>
        <button id="tab-prizes" class="admin-tab" type="button" data-tab="prizes" aria-controls="panel-prizes" aria-selected="false">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <use href="#i-gift"></use>
          </svg>
          <span>奖品管理</span>
        </button>
        <button id="tab-settings" class="admin-tab" type="button" data-tab="settings" aria-controls="panel-settings" aria-selected="false">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <use href="#i-sliders"></use>
          </svg>
          <span>抽奖设置</span>
        </button>
        <button id="tab-records" class="admin-tab" type="button" data-tab="records" aria-controls="panel-records" aria-selected="false">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <use href="#i-trophy"></use>
          </svg>
          <span>中奖记录</span>
        </button>
        <button id="tab-secret" class="admin-tab admin-tab-secret" type="button" data-tab="secret" aria-controls="panel-secret" aria-selected="false">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <use href="#i-shield"></use>
          </svg>
          <span>中奖安排</span>
          <small>SECRET</small>
        </button>
      </nav>

      <div class="admin-sidebar-footer">
        <p>数据仅保存在本机浏览器</p>
        <a id="back-to-stage" class="admin-back-button" href="#/">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <use href="#i-arrow-left"></use>
          </svg>
          <span>返回大屏</span>
        </a>
      </div>
    </aside>

    <main class="admin-main">
      <header class="admin-topbar">
        <div>
          <p class="admin-top-kicker">CONTROL ROOM · 2027</p>
          <h1 id="admin-page-title">数据导入</h1>
        </div>
        <div class="admin-top-meta">
          <span class="admin-live-dot"></span>
          <span>准备就绪，等好运开场</span>
        </div>
      </header>

      <section id="panel-import" class="admin-panel" data-panel="import" role="tabpanel" aria-labelledby="tab-import">
        <div class="panel-section-heading">
          <div>
            <h2>先把好运素材准备好</h2>
            <p>导入员工与奖品清单，系统会自动检查数量和参与资格。</p>
          </div>
        </div>

        <div class="import-grid">
          <article class="admin-card import-card" id="employee-import-card">
            <div class="card-heading">
              <span class="card-icon card-icon-mint">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <use href="#i-file-spreadsheet"></use>
                </svg>
              </span>
              <div>
                <h3>员工名单</h3>
                <p>支持工号、姓名、部门与参与状态。</p>
              </div>
            </div>
            <div class="import-actions">
              <button id="employee-choose-file" class="primary-button" type="button">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <use href="#i-upload"></use>
                </svg>
                <span>选择员工文件</span>
              </button>
              <input id="employee-file" name="employeeFile" type="file" accept=".xlsx,.xls" hidden>
              <a class="text-link" href="templates/员工名单模板.xlsx" download>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <use href="#i-download"></use>
                </svg>
                下载模板
              </a>
            </div>
            <p id="employee-file-name" class="file-name">尚未选择文件</p>
            <label class="result-field" for="employee-import-result">
              <span>导入结果</span>
              <textarea id="employee-import-result" rows="4" readonly placeholder="等待导入员工名单……"></textarea>
            </label>
          </article>

          <article class="admin-card import-card" id="prize-import-card">
            <div class="card-heading">
              <span class="card-icon card-icon-yellow">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <use href="#i-gift"></use>
                </svg>
              </span>
              <div>
                <h3>奖品清单</h3>
                <p>支持奖项、数量、每轮人数、图片与说明。</p>
              </div>
            </div>
            <div class="import-actions">
              <button id="prize-choose-file" class="primary-button" type="button">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <use href="#i-upload"></use>
                </svg>
                <span>选择奖品文件</span>
              </button>
              <input id="prize-file" name="prizeFile" type="file" accept=".xlsx,.xls" hidden>
              <a class="text-link" href="templates/奖品清单模板.xlsx" download>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <use href="#i-download"></use>
                </svg>
                下载模板
              </a>
            </div>
            <p id="prize-file-name" class="file-name">尚未选择文件</p>
            <label class="result-field" for="prize-import-result">
              <span>导入结果</span>
              <textarea id="prize-import-result" rows="4" readonly placeholder="等待导入奖品清单……"></textarea>
            </label>
          </article>
        </div>

        <section id="overview-strip" class="overview-strip" aria-label="数据概览">
          <article class="overview-item">
            <span class="overview-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <use href="#i-users"></use>
              </svg>
            </span>
            <div>
              <span>员工总数</span>
              <strong id="stat-employees">0</strong>
            </div>
          </article>
          <article class="overview-item">
            <span class="overview-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <use href="#i-gift"></use>
              </svg>
            </span>
            <div>
              <span>奖品份数</span>
              <strong id="stat-prizes">0</strong>
            </div>
          </article>
          <article class="overview-item">
            <span class="overview-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <use href="#i-trophy"></use>
              </svg>
            </span>
            <div>
              <span>已中奖</span>
              <strong id="stat-winners">0</strong>
            </div>
          </article>
          <article class="overview-item">
            <span class="overview-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <use href="#i-database"></use>
              </svg>
            </span>
            <div>
              <span>剩余可抽</span>
              <strong id="stat-remaining">0</strong>
            </div>
          </article>
        </section>

        <section class="admin-card preflight-card">
          <div class="card-heading">
            <span class="card-icon card-icon-blue">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <use href="#i-check-circle"></use>
              </svg>
            </span>
            <div>
              <h3>开场检查</h3>
              <p>开始前确认名单、奖品和数量都已就位。</p>
            </div>
            <span id="preflight-summary" class="status-pill">等待检查</span>
          </div>
          <div id="preflight" class="preflight-list" aria-live="polite">
            <div id="preflight-employees" class="preflight-item" data-check="employees">
              <span class="preflight-name">员工名单</span>
              <span class="preflight-detail" data-detail>尚未导入</span>
              <span class="preflight-status" data-status>待检查</span>
            </div>
            <div id="preflight-prizes" class="preflight-item" data-check="prizes">
              <span class="preflight-name">奖品清单</span>
              <span class="preflight-detail" data-detail>尚未导入</span>
              <span class="preflight-status" data-status>待检查</span>
            </div>
            <div id="preflight-quantity" class="preflight-item" data-check="quantity">
              <span class="preflight-name">抽取数量</span>
              <span class="preflight-detail" data-detail>检查奖品份数与每轮人数</span>
              <span class="preflight-status" data-status>待检查</span>
            </div>
            <div id="preflight-storage" class="preflight-item" data-check="storage">
              <span class="preflight-name">本机存储</span>
              <span class="preflight-detail" data-detail>刷新页面后数据仍保留</span>
              <span class="preflight-status" data-status>待检查</span>
            </div>
          </div>
        </section>
      </section>

      <section id="panel-employees" class="admin-panel" data-panel="employees" role="tabpanel" aria-labelledby="tab-employees" hidden>
        <div class="panel-section-heading">
          <div>
            <h2>员工名单</h2>
            <p>管理本场参与资格，中奖状态会实时同步到大屏。</p>
          </div>
          <button id="clear-employees" class="danger-button" type="button">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <use href="#i-trash"></use>
            </svg>
            清空名单
          </button>
        </div>

        <article class="admin-card">
          <form id="employee-form" class="employee-form" autocomplete="off">
            <div class="form-grid form-grid-employee">
              <label class="field" for="employee-no">
                <span>工号</span>
                <input id="employee-no" name="employeeNo" type="text" placeholder="例如 A1024" required>
              </label>
              <label class="field" for="employee-name">
                <span>姓名</span>
                <input id="employee-name" name="name" type="text" placeholder="输入员工姓名" required>
              </label>
              <label class="field" for="employee-department">
                <span>部门</span>
                <input id="employee-department" name="department" type="text" placeholder="例如 产品中心">
              </label>
              <label class="field" for="employee-eligible">
                <span>参与状态</span>
                <select id="employee-eligible" name="eligible">
                  <option value="1" selected>可参与</option>
                  <option value="0">暂不参与</option>
                </select>
              </label>
              <button id="employee-add" class="primary-button form-submit" type="submit">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <use href="#i-user-plus"></use>
                </svg>
                添加员工
              </button>
            </div>
          </form>
        </article>

        <article class="admin-card table-card">
          <div class="table-toolbar">
            <label class="search-box" for="employee-search">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <use href="#i-search"></use>
              </svg>
              <input id="employee-search" type="search" placeholder="搜索姓名、工号或部门">
            </label>
            <span id="employee-table-count" class="table-count">共 0 人</span>
          </div>
          <div class="table-scroll">
            <table class="data-table employee-table">
              <thead>
                <tr>
                  <th scope="col">工号</th>
                  <th scope="col">姓名</th>
                  <th scope="col">部门</th>
                  <th scope="col">中奖状态</th>
                  <th scope="col">参与资格</th>
                  <th scope="col">删除</th>
                </tr>
              </thead>
              <tbody id="employee-table-body">
                <tr id="employee-empty-row" class="empty-row">
                  <td colspan="6">还没有员工数据，请导入名单或手动添加。</td>
                </tr>
              </tbody>
            </table>
          </div>
        </article>
      </section>

      <section id="panel-prizes" class="admin-panel" data-panel="prizes" role="tabpanel" aria-labelledby="tab-prizes" hidden>
        <div class="panel-section-heading">
          <div>
            <h2>奖品管理</h2>
            <p>按奖项顺序安排每一轮的惊喜，也可以随时补充奖品。</p>
          </div>
        </div>

        <div id="prize-list" class="prize-admin-list"></div>

        <article class="admin-card">
          <div class="card-heading">
            <span class="card-icon card-icon-yellow">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <use href="#i-plus"></use>
              </svg>
            </span>
            <div>
              <h3>手动添加奖品</h3>
              <p>数量决定总份数，每轮人数决定大屏中奖票排版。</p>
            </div>
          </div>

          <form id="prize-form" autocomplete="off">
            <div class="form-grid form-grid-prize">
              <label class="field" for="prize-level">
                <span>奖项等级</span>
                <input id="prize-level" name="level" type="text" placeholder="例如 一等奖" required>
              </label>
              <label class="field field-wide" for="prize-name">
                <span>奖品名称</span>
                <input id="prize-name" name="name" type="text" placeholder="例如 年度好运礼盒" required>
              </label>
              <label class="field" for="prize-quantity">
                <span>数量</span>
                <input id="prize-quantity" name="quantity" type="number" min="1" step="1" value="1" required>
              </label>
              <label class="field" for="prize-round-size">
                <span>每轮人数</span>
                <input id="prize-round-size" name="roundSize" type="number" min="1" step="1" value="1" required>
              </label>
              <label class="field" for="prize-win-rate">
                <span>中奖率</span>
                <input id="prize-win-rate" name="winRate" type="number" min="0" step="0.01" placeholder="可选">
              </label>
              <label class="field field-wide" for="prize-image">
                <span>图片地址</span>
                <input id="prize-image" name="image" type="text" placeholder="可选，填写本地图片路径">
              </label>
              <label class="field field-full" for="prize-description">
                <span>说明</span>
                <textarea id="prize-description" name="description" rows="2" placeholder="例如：把一整年的好运都装回家。"></textarea>
              </label>
              <div class="form-actions field-full">
                <button id="prize-add" class="primary-button" type="submit">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <use href="#i-plus"></use>
                  </svg>
                  添加奖品
                </button>
              </div>
            </div>
          </form>
        </article>
      </section>

      <section id="panel-settings" class="admin-panel" data-panel="settings" role="tabpanel" aria-labelledby="tab-settings" hidden>
        <div class="panel-section-heading">
          <div>
            <h2>抽奖设置</h2>
            <p>替换大屏文案与抽奖规则，让今晚的节奏更贴合现场。</p>
          </div>
        </div>

        <form id="settings-form" class="settings-layout" autocomplete="off">
          <article class="admin-card">
            <div class="card-heading">
              <span class="card-icon card-icon-mint">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <use href="#i-edit"></use>
                </svg>
              </span>
              <div>
                <h3>大屏文案</h3>
                <p>标题、待机口号和结束语都会实时同步。</p>
              </div>
            </div>
            <div class="form-stack">
              <label class="field" for="setting-title">
                <span>大屏标题</span>
                <input id="setting-title" name="title" data-setting="title" type="text" value="2027，把今晚的好运都摇出来">
              </label>
              <label class="field" for="setting-subtitle">
                <span>英文副标语</span>
                <input id="setting-subtitle" name="subtitle" data-setting="subtitle" type="text" value="SPIN INTO THE NEW YEAR">
              </label>
              <label class="field" for="setting-idle-message">
                <span>待机口号</span>
                <input id="setting-idle-message" name="idleMessage" data-setting="idleMessage" type="text" value="人到齐了，就等好运滚起来。">
              </label>
              <label class="field" for="setting-ending-message">
                <span>结束语</span>
                <textarea id="setting-ending-message" name="endingMessage" data-setting="endingMessage" rows="3">散场以后，也把这份开心带回去吧。</textarea>
              </label>
            </div>
          </article>

          <article class="admin-card">
            <div class="card-heading">
              <span class="card-icon card-icon-blue">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <use href="#i-sliders"></use>
                </svg>
              </span>
              <div>
                <h3>抽奖规则</h3>
                <p>默认模式可在现场开始前随时调整。</p>
              </div>
            </div>
            <div class="form-stack">
              <label class="field" for="setting-default-mode">
                <span>默认模式</span>
                <select id="setting-default-mode" name="defaultMode" data-setting="defaultMode">
                  <option value="tier" selected>按奖项逐轮抽取</option>
                  <option value="bag">随机福袋模式</option>
                </select>
              </label>

              <label class="switch-row" for="setting-remove-winner">
                <span class="switch-copy">
                  <strong>中奖后移出奖池</strong>
                  <small>同一员工不会重复出现在后续轮次。</small>
                </span>
                <input id="setting-remove-winner" name="removeWinners" data-setting="removeWinners" type="checkbox" checked>
                <span class="switch-ui" aria-hidden="true"></span>
              </label>

              <label class="switch-row" for="setting-sound">
                <span class="switch-copy">
                  <strong>现场音效</strong>
                  <small>按钮、滚动、裂开与中奖欢呼音效。</small>
                </span>
                <input id="setting-sound" name="soundEnabled" data-setting="soundEnabled" type="checkbox" checked>
                <span class="switch-ui" aria-hidden="true"></span>
              </label>

              <button id="save-settings" class="primary-button settings-save" type="submit">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <use href="#i-save"></use>
                </svg>
                保存设置
              </button>
              <p id="settings-status" class="form-status" role="status"></p>
            </div>
          </article>
        </form>

        <article class="admin-card danger-zone">
          <div>
            <h3>记录与数据</h3>
            <p>撤销或清空操作前请确认，已导出的 Excel 文件不受影响。</p>
          </div>
          <div class="danger-actions">
            <button id="undo-last-round" class="secondary-button" type="button">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <use href="#i-undo"></use>
              </svg>
              撤销上一轮
            </button>
            <button id="reset-draw-records" class="danger-button" type="button">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <use href="#i-rotate-ccw"></use>
              </svg>
              清空记录并重新开始
            </button>
            <button id="restore-demo-data" class="text-button" type="button">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <use href="#i-refresh"></use>
              </svg>
              恢复内置示例数据
            </button>
          </div>
        </article>
      </section>

      <section id="panel-records" class="admin-panel" data-panel="records" role="tabpanel" aria-labelledby="tab-records" hidden>
        <div class="panel-section-heading">
          <div>
            <h2>中奖记录</h2>
            <p>每一轮好运都留档，可导出完整 Excel 名单。</p>
          </div>
          <div class="heading-actions">
            <button id="restart-draw" class="secondary-button" type="button">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <use href="#i-rotate-ccw"></use>
              </svg>
              重新开始
            </button>
            <button id="export-records" class="primary-button" type="button">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <use href="#i-download"></use>
              </svg>
              导出 Excel
            </button>
          </div>
        </div>

        <article class="admin-card table-card">
          <div class="table-toolbar">
            <span class="table-count" id="record-table-count">共 0 条记录</span>
            <span class="table-updated" id="records-updated-at">尚未产生记录</span>
          </div>
          <div class="table-scroll">
            <table class="data-table record-table">
              <thead>
                <tr>
                  <th scope="col">轮次</th>
                  <th scope="col">奖项</th>
                  <th scope="col">奖品</th>
                  <th scope="col">姓名</th>
                  <th scope="col">工号</th>
                  <th scope="col">部门</th>
                  <th scope="col">时间</th>
                </tr>
              </thead>
              <tbody id="record-table-body">
                <tr id="records-empty-row" class="empty-row">
                  <td colspan="7">暂无中奖记录，第一轮好运还没开始。</td>
                </tr>
              </tbody>
            </table>
          </div>
        </article>
      </section>

      <section id="panel-secret" class="admin-panel" data-panel="secret" role="tabpanel" aria-labelledby="tab-secret" hidden>
        <div class="panel-section-heading">
          <div>
            <h2>中奖安排</h2>
            <p>为需要特别安排的轮次锁定一位中奖人。</p>
          </div>
        </div>

        <article class="admin-card secret-card">
          <div class="secret-notice">
            <span class="secret-notice-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <use href="#i-lock"></use>
              </svg>
            </span>
            <p>仅保存在本机，大屏与导出表中均无标记</p>
          </div>

          <form id="secret-form" class="secret-form" autocomplete="off">
            <div class="form-grid">
              <label class="field" for="secret-prize">
                <span>目标奖项</span>
                <select id="secret-prize" name="prizeId">
                  <option value="">请选择奖项</option>
                </select>
              </label>
              <label class="field" for="secret-employee">
                <span>指定中奖人</span>
                <select id="secret-employee" name="employeeId">
                  <option value="">请选择员工</option>
                </select>
              </label>
            </div>

            <label class="switch-row secret-lock-row" for="secret-lock">
              <span class="switch-copy">
                <strong>提前锁定</strong>
                <small>开始该奖项轮次前，将指定员工放入中奖轨道。</small>
              </span>
              <input id="secret-lock" name="locked" type="checkbox">
              <span class="switch-ui" aria-hidden="true"></span>
            </label>

            <div class="secret-actions">
              <button id="secret-save" class="primary-button" type="submit">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <use href="#i-save"></use>
                </svg>
                保存安排
              </button>
              <button id="secret-clear" class="secondary-button" type="button">清除安排</button>
            </div>
          </form>

          <div id="secret-status" class="secret-status" role="status" aria-live="polite">尚未设置中奖安排。</div>
        </article>
      </section>
    </main>
  </div>

  <div id="toast-wrap" class="toast-wrap" aria-live="polite" aria-atomic="false"></div>

  <noscript>请启用 JavaScript 以使用抽奖大屏与控制台。</noscript>

  <script src="assets/lib/xlsx.full.min.js"></script>
  <script src="assets/lib/jszip.min.js"></script>
  <script src="assets/lib/pinyin-pro.js"></script>
  <script src="assets/default-data.js"></script>
  <script src="assets/store.js"></script>
  <script src="assets/app.js"></script>
</body>
</html>

===== index.html 结束 =====

现在请通读上面的 index.html，输出你为「零点扭蛋局」全新编写的 `assets/app.js` 完整源码（只输出源码本身）：