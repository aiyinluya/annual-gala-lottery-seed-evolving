你是资深品牌视觉与 UI 工程师（设计工作室水准）。我们为 2027 年会做了一套全新概念的网页抽奖大屏「零点扭蛋局」：整块屏幕是一台奶油纸白的透明扭蛋机，108 个名字是彩色球在超大 2027 前碰撞盘旋；中奖球沿斜轨道滚到出货口，咔哒裂开，奖票像超市小票一样滑出；右侧悬挂圆形奖项盘与奖品大图，番茄红的按钮嵌在底座里。`index.html`、`assets/app.js`、`assets/admin.js` 已由同事定稿（附在最后），现在请你从零编写**全新完整的 `assets/style.css`**。

## 一、设计方向（硬性风格，不能跑偏）
- 色彩只用这套（写进 `:root` 变量）：
  `--paper:#F4EFE4`（奶油纸白，全屏底色/奖票/卡片）、`--ink:#163B40`（深墨绿，正文/描边/暗场）、`--red:#FF5A45`（番茄红，主按钮/特等奖）、`--blue:#2F6BFF`（电光蓝，轨道/一等奖）、`--yellow:#FFD447`（蛋黄黄，中奖球/聚焦）、`--mint:#72D6C9`（薄荷青，辅助/环境光）。可加浅深变体（如 `--paper-deep:#EBE3D2`、`--ink-soft:rgba(22,59,64,.65)`、`--ink-line:rgba(22,59,64,.14)`）。
- **绝对不是深色鎏金/黑金晚宴风，不用金色渐变、不用玻璃拟态霓虹、不用 AI 味的紫蓝渐变光晕。** 是奶油色纸面 + 墨绿粗描边（2.5~4px）+ 硬边偏移阴影（如 `box-shadow: 6px 6px 0 var(--ink)`）+ 圆角 + 贴纸/邮票感 + 番茄红大按钮的「日系扭蛋店 / 复古玩具包装 / 纸质小票」气质。允许 1~2 度的俏皮倾斜（transform: rotate(-1deg)），克制不要乱。
- 大屏按 **1920×1080 投影** 设计：舞台一屏铺满、不出现纵向滚动条（`html,body{height:100%}`、stage 用 grid 撑满视口）；在 1366×768 笔记本与 1280 宽也保持可看（用 `clamp()` / `min(…vw, …px)` / `1fr` 分配，不要写死 1920px 宽度；字号至少用 clamp 下限保证能读）。核心构图：左/中约 70% 是扭蛋机（`#machine-stage`），右侧约 30% 是奖项盘 + 当前奖品卡（`.prize-column`）；右上角一排工具图标；顶部是标题区（`#stage-title` 大字）；底部一行提示。
- 字体只用系统字体栈，**不引外网字体**：
  · 标题/大字：`"PingFang SC","Microsoft YaHei","Noto Sans SC","Source Han Sans SC",sans-serif`，`font-weight: 900`，可 `letter-spacing:-0.02em`；
  · 英文装饰/号码：`"Arial Black","Archivo Black","Impact","Arial Narrow",sans-serif` 大写加字距；
  · 等宽/轮次：`"Space Mono","JetBrains Mono","SF Mono",Consolas,"Courier New",monospace`。
  · 若系统里有 `Smiley Sans`/`得意黑` 可放在标题字体栈最前作为优先项（不许 @font-face 外链）。
- 图标全部来自 index 里的 24×24 线性 SVG（`currentColor`），不要自己重画；也不要加 emoji。
- 不要出现任何“AI / 智能 / 生成”之类的字眼或装饰；CSS 注释用中文简要说明区块即可。

## 二、布局与组件清单（静态 class 203 个 + 脚本动态 class，必须全部有像样的样式，不能漏掉裸露的原生控件）
脚本动态添加的 class：
- `app.js`：`toast`、`toast-ok`、`toast-error`、`is-leaving`；`is-open`（中奖弹窗/抽屉）、`is-spinning`（机器蓄力，加在 `.gumball-machine` 上）、`is-disabled`（`#draw-button`）、`is-slowing`、`is-revealing`、`is-grand`（加在 `#gumball-machine`/`#stage-view` 上）、`is-visible`（`#reveal-layer` 与 `.reveal-name`）、`is-rolling`（`#chute-track`）、`is-cracked`（`.exit-egg`）、`is-printed`（`#stage-ticket`）；动态元素：`.prize-dial-option`（`<li>`，带内联 CSS 变量 `--angle`（deg）、`--angle-value`、`--i`、`--item-index`；当前项加 `.is-active`，内部有奖项等级文字，可能含 `<span>`）、`.reveal-name`（内含 `<strong>` 姓名、`<span>` 部门）、`.exit-egg`（出货口裂开的扭蛋壳，内部可能有文字）、`.winner-round`（抽屉里的每轮分组：`.winner-round-head` > `.winner-round-no` / `.winner-round-level` / `.winner-round-time`，以及 `.winner-round-list` > `<li>` > `<strong>`/`<span>`）。另外 `#reveal-grid` 与 `#winner-cards` 上有 `data-layout="row|grid|cols|auto"`，请按人数布局：`row` 1~3 人横排大字（姓名 clamp(44px,4.6vw,84px)）；`grid` 4~6 人两行；`cols` 7~10 人左右两栏（姓名约 40~52px，所有人同屏不滚动）。
- `admin.js`：`is-ok`、`is-warn`（`#preflight` 里的 `.preflight-item` 上）、`is-active`/`is-off`（`.status-toggle`）、`admin-empty`、`prize-admin-card`、`prize-admin-thumb`、`prize-admin-placeholder`、`prize-admin-body`、`prize-admin-heading`、`prize-admin-level`（可能 `.is-special`）、`prize-admin-name`、`prize-admin-desc`、`prize-admin-stats`、`prize-admin-delete`、`table-icon-button`、`empty-row`。
- 脚本会通过内联变量控制的地方（样式必须配合，否则动画失效）：
  · `#prize-wheel` 上写 `--dial-rotation`(deg)、`--dial-step`(deg)、`--prize-count`；每个 `.prize-dial-option` 写 `--angle`(deg)。请让 `#prize-wheel` 用 `transform: rotate(var(--dial-rotation, 0deg))` 带过渡（如 `.is-spinning` 时 transition 0.6s cubic-bezier），每个选项 `position:absolute; left:50%; top:50%;` 通过 `transform: translate(-50%,-50%) rotate(var(--angle)) translateY(calc(var(--dial-radius) * -1))` 环形排布（`--dial-radius` 自己定约 38%~42% 的轮盘半径，可用 `%` 或 `px`，确保轮盘尺寸内放得下，文字不溢出：奖项名是 3~5 个汉字）；`.is-active` 高亮为番茄红/蛋黄黄底色 + 墨绿描边。
  · `#winner-spotlight` 写 `--spot-x`、`--spot-y`（像素）：请做成一束圆形追光（radial-gradient 或粗描边大圆），`position:absolute; left:var(--spot-x); top:var(--spot-y); transform:translate(-50%,-50%)`，带柔和脉动。
  · `#current-prize-card` 与 `#gumball-machine` 上写 `--prize-color`：可用于高亮小圆点、底座灯带、卡片边框色等。
  · `#charge-progress` 是 SVG circle（pathLength=100，`stroke-dasharray:100`，初始 `stroke-dashoffset:100`），JS 改 dashoffset；`.draw-button` 的 `.charge-ring` 是 168×168 的 svg 叠在按钮外圈，需 `position:absolute` 居中，并让 ring 不挡住按钮点击（`pointer-events:none`）。
  · `#ball-canvas` 是 960×640 的 canvas，CSS 让它 `width:100%;height:100%` 撑满 `.glass-chamber`（保持比例可 `object-fit` 不适用，给容器固定比例 3:2 或让 canvas 拉伸）。
  · `#confetti-canvas` fixed 全屏、`pointer-events:none`、`z-index` 高于弹窗但低于 toast（弹窗 z-index 约 80，confetti 90，toast 100）。
  · `[hidden]` 必须真的隐藏：`[hidden]{display:none !important}`。
  · modal/drawer 的 `.is-open` 过渡：`#winner-modal` 打开时（去掉 hidden 后 JS 下一帧加 `.is-open`）`.modal-backdrop` 淡入、`.winner-ticket` 从右侧/下方滑出；`#winner-modal.is-open .winner-ticket{transform:none;opacity:1}`，初始 `transform: translateY(40px) scale(.96); opacity:0`。
  · `#stage-ticket.is-printed`：小票往上推出来（初始 translateY(-110%) 藏进 `#ticket-printer` 的 slot 里，`.is-printed` 时 translateY(0)）。
  · `.exit-egg`：从 `#winner-exit` 弹出、`.is-cracked` 时做弹跳两下 + 裂开（用 keyframes 做 scale/rotate/translateY 弹跳与两半分离或裂缝伪元素都行，0.9 秒内结束），它可能含 1 个汉字（姓氏）。
  · `#reveal-layer`：初始 `hidden`，JS 去掉 hidden 并加 `.is-visible` 时淡入放大；`.reveal-name` 初始 `opacity:0; transform: translateY(18px) scale(.8)`，`.is-visible` 时弹出放大到 1。
  · `.gumball-machine.is-spinning`：机器轻微持续抖动/摇摆（0.35s 循环）、底座灯条亮起、`.cap-line` 闪动；`.is-slowing`：整机压暗约 20%（`filter: brightness(.82)` 过渡 0.3s）、球舱边框亮黄；`.is-revealing`、`#stage-view.is-grand`：环境红/黄光脉冲两次（不要高频闪烁，2 秒内 2 次）。
  · `.toast`：墨绿底奶油字的圆角胶囊（ok 带薄荷/黄点缀，error 带番茄红），`.is-leaving` 淡出。

## 三、分区要求
1. **`#stage-view`**：`position:relative` 全屏 grid 或纵向 flex（topbar / heading / layout / footer），底色 `--paper`，加极淡的纸纹或点阵（CSS 径向重复渐变即可），`.bg-grid` 淡网格、`.bg-glow-mint`/`.bg-glow-red` 柔和色块、`.deco-ball-*`/`.deco-ring` 是漂浮的装饰小扭蛋球（带轻微浮动 keyframes，不要抢戏、不要挡字）；这些装饰都在 `.stage-background` 内 `z-index:0; pointer-events:none`。内容层 `z-index:1`。
2. **`.stage-topbar`**：左侧 `.stage-brand`（红底奶油字小方块 `.brand-mark` + `零点扭蛋局` / 英文小字），右侧 `.stage-tools` 四个 48px 圆形/圆角图标按钮 `.icon-button`（墨绿描边、纸上白底、hover 上浮，`#admin-open` 是 `<a>` 同款）；`.icon-badge` 番茄红小圆点数字。
3. **`.stage-heading`**：`#stage-title` 用 clamp(28px, 3.2vw, 56px) 900 字重墨绿大字（可带一行番茄红下划线/贴纸高亮在某个词背后用 background linear-gradient 模拟荧光笔）；`#stage-subtitle` 英文加宽字距小字；`#stage-idle-message` 做成手写感小纸条/便签（淡黄底、轻微倾斜）；`#ending-message` 结束时显示可放大些。`#stage-title` 过长允许 1 行省略或两行不撑破布局。
4. **`.stage-layout`**：`display:grid; grid-template-columns: minmax(0, 7fr) minmax(320px, 3fr); gap: clamp(12px, 1.6vw, 28px); align-items:center;` 填满剩余高度；窄屏（<1100px）改成单列。
5. **机器 `.machine-stage` / `#gumball-machine`**：这是页面主角。`#year-decoration` 是舱后的超大“2027”镂空描边字（`-webkit-text-stroke` 或 `color: transparent; -webkit-text-stroke: 3px var(--ink)`，opacity 约 .12，字体 900，字号 clamp(140px, 20vw, 340px)，`position:absolute; z-index:0`，可带一道薄荷色高光扫过 keyframes）。`.gumball-machine` 是透明扭蛋机：`position:relative; z-index:1;` 自上而下 `.machine-cap`（墨绿顶盖条，奶油英文小字）、`.glass-chamber`（3:2 比例的玻璃舱：浅薄荷/纸白半透明底、粗墨绿描边 4px、大圆角 28px、内侧柔光 `.glass-shine` 斜向高光、内阴影），`.glass-status` 状态小胶囊（`.status-dot` 红黄绿小圆点呼吸），`.draw-timer` 绝对定位右上角等宽小字，`#winner-spotlight` 见上，`#reveal-layer` 覆盖舱内居中展示中奖姓名（半透明奶油遮罩 `.is-visible` 时可见），`.machine-chute`（出蛋滑道：斜向的粗墨绿轨道 `.chute-track` + `.track-rail`，`.track-ball` 是中奖球小圆球带白字，`.is-rolling` 时可点亮灯带），`.chute-lip` 出口；`.machine-base` 底座：奶油/薄荷底、墨绿粗描边、圆角，三栏 grid（左 `.base-side-left` ROUND、中 `.draw-control`、右 `.base-side-right` THIS ROUND），`.base-label` 英文小字、`strong` 等宽数字；`.draw-button`：番茄红大圆按钮（约 clamp(84px, 7vw, 120px)），奶油色图标与文字，墨绿粗描边 + 硬阴影，hover/active 按压反馈；`.is-disabled` 变灰不可点；`.draw-control` 相对定位放 `.charge-ring`。`#delivery-area`（`#winner-exit` 出货口 + `.ticket-printer` 小票出口：奶油白纸卡 + 虚线上沿 `.printer-slot`、`.printer-light` 小灯、`.stage-ticket` 小票本体带 `.mini-ticket-brand` 英文 + 奖品名 + 姓名，齿孔边用渐变画）。
6. **右侧 `.prize-column`**：`.prize-dial-heading`（左边小标题、右边 `#prize-mode-label` 小胶囊）；`.prize-dial-row` 三栏（`.dial-arrow` 圆形箭头按钮 + `.prize-dial`）；`.prize-dial` 是正方形圆形容器（约 min(30vh, 240px)），`.prize-wheel` 圆形（纸白底 + 墨绿粗边 + 硬阴影），`.prize-pointer` 顶部指向三角（番茄红，带白边），`.dial-hub` 中心小圆（显示 `#current-prize-index` 两位数字等宽大号 + 英文小字）；`.current-prize-card` 是纸白卡片（圆角、墨绿描边、硬阴影、可微微倾斜 0.6deg）：`.current-prize-visual` 产品图区域（方形约 16:10，奶油底或棋盘淡纹，`img` `object-fit:contain`、`max-height` 控好，无图时显示 `.prize-image-placeholder` 的礼物图标；角落 `.prize-visual-label` 小英文标签）；`.current-prize-copy`：`#current-prize-level` 番茄红小标签、`#current-prize-name` 字体 900 约 clamp(18px,1.5vw,26px)、`#current-prize-description` 灰墨绿小字；`.prize-stats` 三列小统计（`.prize-stat` 上小字标签下等宽粗数字，项间虚线分隔）。
7. **`.stage-footer`**：`#draw-hint` 小字 + `kbd` 键帽样式（纸白底、墨绿边、底部 2px 硬阴影）；`.stage-footer-mark` 英文等宽小字靠右。
8. **中奖弹窗 `.modal-layer` + `.winner-ticket`**：`position:fixed; inset:0; display:grid; place-items:center; z-index:80;`；`.modal-backdrop` 半透明墨绿遮罩（rgba(22,59,64,.55)）+ `backdrop-filter: blur(2px)`；`.winner-ticket` 是横版奖票卡片（宽 min(1040px, 92vw)，纸白底、墨绿 4px 描边、硬阴影 10px 10px 0，圆角 24px，顶部一个 `.ticket-perforation` 齿孔虚线边）：`.ticket-header`（左：`.ticket-eyebrow` 英文小字 + `#winner-modal-title` 大标题；右关闭按钮 `.icon-button`）；`.ticket-body` 两栏 grid（左 `.ticket-prize-side` 约 40%：`.winner-prize-image-wrap` 奶油底大图 + 角落 `.ticket-stamp` 圆形旋转红色邮戳「GOOD LUCK」；右 `.ticket-info-side`：`#winner-prize-level` 番茄红标签、`#winner-prize-name` 大字、`#winner-prize-description` 小字、`#winner-cards` 获奖人卡片区、`#winner-greeting` 贺词用手写感/便签便条样式（淡黄底、斜 1 度））；`.winner-card`（内 `.winner-card-index` 序号小圆章、`.winner-name` 大号 900 姓名、`.winner-department` 部门小字、`.winner-employee-no` 工号更小字）按 `data-layout` 排：见上；`.ticket-footer`（左 `#winner-round-meta` 等宽小字，右 `#winner-next` 番茄红 `.primary-button` 带箭头图标）。在 1366×768 等矮屏时弹窗内容不超出屏幕（`max-height: 92vh; overflow:auto` 或缩放字号）。
9. **中奖名单抽屉 `.drawer-layer`**：`position:fixed; inset:0; z-index:70;`，`.drawer-backdrop` 半透明墨绿遮罩；`.winner-drawer` 靠右滑出的纸白侧栏（宽 min(460px, 92vw)，左侧墨绿 4px 边、内部可滚动），`.drawer-header` 标题区 + 关闭按钮，`.drawer-summary` 一行摘要和右侧 `2027` 装饰水印，`.winner-list` 可滚动（`flex:1; overflow:auto`），每轮 `.winner-round` 是一张纸卡（淡底、虚线上边、`.winner-round-head` 三段小字，`.winner-round-list` 为 `li` 行：`strong` 姓名大字 + `span` 部门小字，两列或两端对齐），`.drawer-empty` 空状态居中图标+文字。`.drawer-layer.is-open .winner-drawer{transform:none}`，初始 `translateX(100%)`。
10. **空数据弹窗 `.empty-dialog`**：纸白圆角卡片（宽 min(440px,90vw)、墨绿描边、硬阴影），`.empty-dialog-icon` 黄色圆底图标、标题、说明、`.empty-dialog-actions` 两个按钮（`.secondary-button` 纸白墨绿边、`.primary-button` 番茄红底奶油字）。
11. **`.toast-wrap` / `.toast`**：右上/底部居中随你，fixed，z-index 100。
12. **控制台 `#admin-view`**：`display:grid; grid-template-columns: 248px minmax(0,1fr); height:100vh; background: var(--paper)`（进入 admin 时 body 允许正常滚动，`.admin-main{overflow:auto; height:100vh}` 更稳）。`.admin-sidebar` 墨绿 #163B40 底、奶油字（`position:sticky; top:0; height:100vh`），`.admin-brand` 顶部 logo+标题，`.admin-nav` 栏目按钮 `.admin-tab`（透明底、奶油字、左侧图标；`.is-active` 奶油纸底 + 墨绿字 + 圆角，或番茄红左竖条；`.admin-tab-secret` 可加一道虚线边/锁感，`small` 是 SECRET 小字），底部 `.admin-sidebar-footer` 说明与 `#back-to-stage` 返回按钮。`.admin-main` 内边距 clamp(20px,2.4vw,40px)；`.admin-topbar` 左标题 `#admin-page-title`（大号 900）+ `.admin-top-kicker` 英文小字，右 `.admin-top-meta` 状态点 `.admin-live-dot`；`.admin-panel` 面板容器。
   - 通用卡片 `.admin-card`：纸白底、墨绿 2px 描边、圆角 20px、硬阴影 4px 4px 0（或柔和阴影）、内边距 20~24px；`.panel-section-heading` 标题与说明。
   - 导入页：`.import-grid` 两列卡片；`.card-heading` 图标 `.card-icon`（`.card-icon-mint/.card-icon-yellow/.card-icon-blue` 是浅色圆角方块底）；`.import-actions` 一行按钮与 `.text-link`（带下划虚线的小链接 + 图标）；`.file-name` 小字；`.result-field` 是一组 label（小标题 + `textarea` 只读风格：奶油深一点的底、等宽/小字、墨绿边、圆角 12px、`resize:vertical`）；`.overview-strip` 四列数据条（`.overview-item` 小卡片：`.overview-icon` 彩色图标方块 + 标签 + `strong` 等宽大数字）；`.preflight-card`（开场检查大卡片）：`.preflight-summary` 结论行，`.preflight-list` 为列表，`.preflight-item` 每项一行（`.preflight-name` 名称 + `.preflight-status` 状态文字，右侧或左侧圆点；`.is-ok` 用薄荷/墨绿对勾色，`.is-warn` 用番茄红/蛋黄警示色，通过 `::before` 圆点或 `border-left` 表现）。
   - 员工页：`#employee-form`（`.form-grid-employee` 多列表单：`.field` 内 `label` 小标题 + `input/select` 样式：奶油白底、墨绿 2px 边、圆角 12px、focus 时番茄红描边 + 3px 浅红 halo；`.form-actions` 放 `.form-submit` 主按钮）；`.table-toolbar`（`.search-box` 带图标的搜索框 + `.table-count` 计数）；`.table-card` + `.table-scroll` + `.data-table`（表头墨绿底奶油字或奶油底墨绿粗下边，行间虚线分隔，hover 淡黄底；`th/td` padding 10~12px，左对齐，文本不换行溢出可省略；`.status-toggle` 是小胶囊按钮 `.is-active` 薄荷底墨绿字「参与中」/ `.is-off` 灰底灰字「已暂停」；`.table-icon-button` 是 34px 圆角方形墨绿描边图标按钮，hover 变红；`.empty-row` 空行居中灰字）。`.danger-zone` 底部危险操作区（淡红底、虚线红边、`.danger-button` 红色描边按钮）。
   - 奖品页：`.prize-admin-list` 为卡片网格（`grid-template-columns: repeat(auto-fill, minmax(300px,1fr)); gap:16px`）；`.prize-admin-card` 纸白卡片（墨绿 2px 边、圆角 18px、内边距 14px、相对定位 flex 横排或竖排皆可：`.prize-admin-thumb` 88px 方形缩略图（奶油底 `object-fit:contain`）、`.prize-admin-placeholder` 无图时的占位、`.prize-admin-body` 文本区：`.prize-admin-heading` 一行（`.prize-admin-level` 小徽章 + `.prize-admin-name` 粗体，`.prize-admin-level.is-special` 番茄红底奶油字，其余奖项可用蓝/黄/薄荷不同浅色区分）、`.prize-admin-desc` 灰小字、`.prize-admin-stats` 等宽小字一行；右上 `.prize-admin-delete` 删除圆按钮 hover 红）；`.admin-empty` 空状态灰字居中；`#prize-form`（`.form-grid-prize` 多列网格 + `.form-actions`）；`#clear-employees` 等危险按钮。
   - 设置页：`.settings-layout` 单列卡片堆叠或两列（宽限 860px 更好看）；`.form-stack` 纵向字段（`.field-full` 占满一行）；`.switch-row` 一行开关（`.switch-copy` 左文字、`.switch-ui` 右：原生 checkbox 隐藏或美化，纯 CSS 用 `input[type=checkbox]` 的 `appearance:none` 做 44×26 圆角滑轨 + 白色圆点，`:checked` 时滑轨变薄荷/番茄红，`::after` 圆点右移）；`.settings-save` 保存按钮行 + `.form-status`（`#settings-status` 小字）；`.danger-zone` 里 undo / 重置记录 / 恢复示例数据三个按钮横向排列可换行。
   - 记录页：`.table-toolbar`（`.heading-actions` 右侧 `.primary-button` 导出 + `.secondary-button` 重新开始）；`.table-card` 数据表（同 `.data-table`，时间列可用等宽小字，奖项列可用彩色小徽章色点）；`.table-updated` 小字。
   - 中奖安排页：`.secret-card` 一个大卡片（纸白底 + 墨绿 3px 虚线边 + 略微黄纸底，像机密档案袋）；`.secret-notice`（带 `.secret-notice-icon` 盾牌图标的说明条，薄荷浅底、墨绿小字）；`.secret-form`（下拉字段网格）；`.secret-lock-row` 一行开关（复用 switch 样式）；`.secret-actions` 两个按钮（保存安排 `.primary-button`，清除 `.secondary-button`）；`#secret-status` 用 `.form-status` 样式、等宽字样（如「已安排：特等奖 → 张三」）。
13. **响应式 / 高度适配**：大屏在 1920×1080 不要出现滚动；在高度 <760px 时压缩标题区与底部间距（用 `clamp()` 与 `@media (max-height: 800px)` 收紧 padding / 字号）；宽度 <1100px 时 `.stage-layout` 单列、机器在上奖项盘在下（允许滚动）。
14. **无障碍与细节**：`:focus-visible` 用 3px 番茄红 outline + 2px offset 给所有按钮/输入/链接；`button{cursor:pointer}`、`button:disabled{cursor:not-allowed}`；禁用状态 opacity .55；`@media (prefers-reduced-motion: reduce)` 把装饰性循环动画关掉（保留过渡不长于 0.2s）；滚动条美化（细、墨绿滑块）；`textarea`、`input`、`select` 统一继承字体；`::selection` 用蛋黄黄。
15. **动画 keyframes** 至少包含：deco-float（装饰球漂）、shine-sweep（2027 高光扫过）、machine-shake（蓄力抖动）、grand-pulse（特等奖环境光两次脉冲）、egg-bounce / egg-crack（弹跳出蛋裂开）、toast-in / toast-out、reveal-pop（名字弹出）、spot-pulse（追光呼吸）、status-blink（状态点呼吸）、ticket-in（奖票入场）、drawer-in（抽屉滑入）。全部用 transform/opacity 等合成层属性为主，避免大面积重绘；不要用无限高频闪烁。

## 四、输出要求
- 只输出完整 `assets/style.css` 源码，**不要 markdown 代码围栏**，不要解释文字。文件开头用中文注释分节，结尾留一个换行。
- 质量对标设计工作室交付的落地页：间距有节奏、对齐精确、颜色克制而活泼、每个状态（hover/active/focus/disabled/hidden）都有样式；不要写「占位」样式或 `/* TODO */`。
- CSS 体量预计 1500~2500 行，请把下面附的三份文件通读完再写，不要遗漏里面出现的任何 class 与 id。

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

===== app.js 开始 =====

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
      setText(dom.currentPrizeDescription, prize.description || '');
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

    dataDirty = false;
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
    dom.gumballMachine.classList.remove('is-spinning', 'is-slowing', 'is-revealing');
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
      description: prize.description || '',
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
      revealNameTimer = win.setTimeout(appendNextRevealName, 350);
    } else {
      revealNameTimer = 0;
      setPhaseTimer('revealFinish', openWinnerModal, 800);
    }
  }

  function finishTrackRoll() {
    if (trackRunId <= 0) { return; }
    if (phase !== 'revealing' && phase !== 'ticket') { return; }

    dom.trackBall.hidden = true;
    showExitEgg();
  }

  function showExitEgg() {
    if (phase !== 'revealing' && phase !== 'ticket') { return; }

    clearNode(dom.winnerExit);
    var egg = doc.createElement('div');
    egg.className = 'exit-egg';
    dom.winnerExit.appendChild(egg);

    void egg.offsetWidth;
    egg.classList.add('is-cracked');
    audioCrack();

    setPhaseTimer('eggRemove', function () {
      if (egg.parentNode) { egg.parentNode.removeChild(egg); }
    }, 900);
  }

  function rollTrackBall() {
    if (!currentRound) { return; }

    var winners = currentRound.winners;
    var firstWinner = winners[0] || {};
    var firstName = firstWinner.empName || firstWinner.name || '';
    var label = firstName ? firstName.substr(0, 1) : '蛋';
    var color = prizeColor(currentRound.prize);

    dom.trackBall.hidden = false;
    dom.trackBall.textContent = label;
    dom.trackBall.style.background = color.main;
    dom.trackBall.style.color = color.ink;
    dom.trackBall.style.transform = '';

    dom.chuteTrack.classList.remove('is-rolling');
    void dom.chuteTrack.offsetWidth;
    dom.chuteTrack.classList.add('is-rolling');

    var runId = ++trackRunId;
    var trackWidth = dom.chuteTrack.clientWidth || 300;
    var trackHeight = dom.chuteTrack.clientHeight || 90;
    var ballWidth = dom.trackBall.offsetWidth || 44;
    var dx = Math.max(100, trackWidth - ballWidth - 20);
    var dy = Math.max(34, Math.min(110, trackHeight * 0.58 || 58));
    var finished = false;

    function finishOnce() {
      if (finished || runId !== trackRunId) { return; }
      finished = true;
      trackAnimation = null;
      finishTrackRoll();
    }

    if (dom.trackBall.animate) {
      try {
        trackAnimation = dom.trackBall.animate([
          { transform: 'translate3d(0, 0, 0) rotate(0deg)', offset: 0 },
          { transform: 'translate3d(' + (dx * 0.52) + 'px, ' + (dy * 0.28) + 'px, 0) rotate(180deg)', offset: 0.58 },
          { transform: 'translate3d(' + dx + 'px, ' + dy + 'px, 0) rotate(360deg)', offset: 1 }
        ], {
          duration: 700,
          easing: 'cubic-bezier(.3,.7,.4,1)',
          fill: 'forwards'
        });
        trackAnimation.onfinish = finishOnce;
      } catch (err) {
        trackAnimation = null;
      }
    }

    if (!trackAnimation) {
      dom.trackBall.style.transform = 'translate3d(' + dx + 'px, ' + dy + 'px, 0) rotate(360deg)';
      setPhaseTimer('trackFallback', finishOnce, 700);
    }
  }

  function startReveal() {
    if (phase !== 'slowing' || !currentRound) { return; }

    phase = 'revealing';
    clearPhaseTimer('slowEnd');
    audioStopHeartbeat();

    dom.gumballMachine.classList.remove('is-slowing');
    dom.gumballMachine.classList.add('is-revealing');
    setText(dom.machineStatusText, '中奖球滚出来啦');
    setText(dom.drawButtonLabel, '揭晓中');

    dom.winnerSpotlight.classList.remove('is-visible');
    setPhaseTimer('spotlightHide', function () {
      dom.winnerSpotlight.hidden = true;
    }, 280);

    setText(dom.revealKicker, '本轮中奖');
    clearNode(dom.revealGrid);

    var count = currentRound.winners.length;
    var layout = layoutForCount(count);
    dom.revealGrid.setAttribute('data-layout', layout);
    dom.revealLayer.hidden = false;
    dom.revealLayer.classList.remove('is-visible');
    void dom.revealLayer.offsetWidth;
    dom.revealLayer.classList.add('is-visible');

    revealIndex = 0;
    rollTrackBall();
    appendNextRevealName();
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


===== app.js 结束 =====

===== admin.js 开始 =====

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

  function init() {
    activateTab('import');
    bindRouting();
    bindTabs();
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

===== admin.js 结束 =====

现在请通读以上三份定稿文件，输出你为「零点扭蛋局」全新编写的 `assets/style.css` 完整源码（只输出 CSS 本身）：

