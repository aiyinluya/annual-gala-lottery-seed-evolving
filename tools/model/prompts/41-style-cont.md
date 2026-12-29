你是资深 UI 工程师。你正在为 2027 年会抽奖大屏「零点扭蛋局」（奶油纸白 #F4EFE4 / 深墨绿 #163B40 / 番茄红 #FF5A45 / 电光蓝 #2F6BFF / 蛋黄黄 #FFD447 / 薄荷青 #72D6C9）编写 `assets/style.css`。你的 `style.css` 已经写了 4100 多行并被输出长度限制截断，最后停在这里：

```css
 }

  .brand-mark svg {
    width: 20px;
    height: 20px;
  }

  .brand-copy strong {
    font-size: 16px;
  }

  .brand-copy small {
    font-size: 7px;
  }

  .icon-button {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    box-shadow: 2.5px 2.5px 0 var(--ink);
  }

  .icon-button svg {
    width: 18px;
    height: 18px;
  }

  .stage-tools {
    gap: 8px;
  }

  .stage-kicker {
    font-size: 8px;
    margin-bottom: 1px;
  }

  #stage-title {
    font-size: clamp(26px, 2.8vw, 40px);
  }

  .stage-subtitle {
    margin-top: 2px;
    font-size: 8px;
  }

  .stage-idle-message,
  .ending-message {
    margin-top: 4px;
    padding: 2px 10px;
    font-size: 10px;
    box-shadow: 2px 2px 0 var(--ink);
  }

  .ending-message {
    font-size: 14px;
  }

  .stage-footer {
    min-height: 18px;
  }

  #draw-hint {
    font-size: 9px;
  }

  #draw-hint kbd {
    min-height: 18px;

```

截断点之后还缺以下内容，请你**只输出剩余的 CSS**（紧接着上面那段继续写，第一行就是补完 `#draw-hint kbd {` 的规则体，例如 `min-height: 18px; ...}`，不要重复输出上面已给出的内容，不要 markdown 围栏，不要解释）：

1. 补完 `@media (max-height: 800px) and (min-width: 1101px) { ... }` 剩下的规则并正确闭合（`#draw-hint kbd`、可能还有 `.stage-layout`、`.machine-*`、`.prize-column`、`.stage-footer` 的紧凑调整，以及 `#winner-modal` 矮屏适配）。
2. 宽度响应式：`@media (max-width: 1100px) { ... }`（大屏改单列：`.stage-layout` 一行，机器在上、`.prize-column` 在下，允许页面正常纵向滚动；`.settings-layout` 等双列也收成单列；控制台 `.admin-view` 网格可改为 `200px 1fr` 或顶部横向导航；`#confetti-canvas` 仍 fixed）与 `@media (max-width: 720px) { ... }`（标题字号缩小、`.price-column`、`.current-prize-card`、`.winner-ticket` 两栏变单栏、`.import-grid` 单列、控制台侧边栏改为顶部横条或 72px 图标栏，`.admin-view` 单列，`.draw-button` 缩小等）。
3. 所有 `@keyframes`（现有样式已在用这些动画名，缺了它们动画不会动，务必逐个按用途实现，且只能用 transform/opacity/filter 等合成属性为主）：
   - `deco-float`（装饰扭蛋球/圆环缓慢上下漂浮并略微旋转）
   - `shine-sweep`（舱后超大「2027」镂空字上一道薄荷色高光从左扫到右，约 8s 循环、大部分时间为空）
   - `machine-shake`（扭蛋机蓄力时 0.35s 线性无限循环的小幅左右摇摆/抖动，±0.6deg + 1~2px 位移，不要晃晕）
   - `status-blink`（状态小圆点呼吸，opacity/scale 变化）
   - `spot-pulse`（中奖追光光圈 1.15s 呼吸，scale 1→1.08，opacity 与光晕轻微变化）
   - `reveal-pop`（中奖姓名 0.46s 弹出：translateY(18px) scale(.82) opacity 0 → 轻微过冲 scale(1.06) → 1，配合 `animation-fill-mode: both`）
   - `grand-pulse`（特等奖时环境光闪两次，1s 一次循环 2 次，柔和亮度/色相变化，不能高频闪烁）
   - `egg-bounce`（出货口扭蛋壳 0.74s 弹出：scale 0.6→1 → 下落到 y+12px 弹起 → 再小弹一次 → 落定）
   - `egg-crack`（裂开后两半微微分离/旋转、内部高光绽放，0.28s 延迟 0.43s 开始，注意原样式可能用在 `.exit-egg` 或伪元素上，用旋转/位移即可）
   - `ticket-in`（奖票弹窗入场 0.46s：从 `translateY(46px) scale(.96)`、opacity 0、轻微 rotate(-1.5deg) → 自然落定）
   - `drawer-in`（右侧抽屉滑入 0.42s：translateX(100%) → 0）
   - `toast-in` / `toast-out`（toast 0.3s 出现/淡出）
   （如果以上有哪个动画在已写部分里已经定义过伪元素形状，请保持兼容；你只需给出纯 @keyframes 块。）
4. 末尾：`@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .12s !important; scroll-behavior: auto !important; } }`。
5. 全文件以换行结尾。不要在剩余部分重复定义 4100 行之前的任何规则。