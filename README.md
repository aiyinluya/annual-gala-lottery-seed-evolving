# 年会抽奖系统（网页版）

**「零点扭蛋局」** 是一套面向年会现场大屏的抽奖系统：员工名单、奖品清单都从 Excel 导入，抽奖过程有旋转转盘、奖票打印、彩带和合成音效，中奖名单一键导出 Excel。

整套界面与逻辑由 `doubao-seed-evolving` 模型从零生成（概念、大屏、样式、控制台），**纯前端、免安装、免联网**：双击 `index.html` 就能用。

## 快速开始

1. 双击 `index.html`（推荐 Edge / Chrome），页面就是抽奖大屏，已内置 108 人示例名单和 7 个奖项，可直接演练。
2. 右上角齿轮进入控制台（快捷键 `Ctrl + Shift + A`），在「数据导入」页导入正式名单和奖品 Excel。
3. 活动现场按 `F11` 全屏，按 `空格` 开始 / 停止抽奖。

## 新版亮点（v2）

- **主题**：零点扭蛋局 —— 深色夜幕 + 扭蛋机舞台，大屏问候语「2027，把今晚的好运都摇出来 / SPIN INTO THE NEW YEAR」。
- **抽奖舞台**：中央扭蛋机，选奖项后按 `空格` 或按钮启动，奖球高速滚动、计时，随后定格；定格后写有中奖人姓氏的奖球会真的从机器里滚出 —— 沿斜轨滚到末端、掉落弹跳、停在底座旁开壳放礼花，**球落地后**玻璃仓里才逐位揭晓中奖人。中奖弹出「好运中奖票」奖票，支持一轮多人两栏展示，特等奖有专属烫金票据与礼花。
- **自适应屏幕**：扭蛋机按可用高度自动缩放，奖品图完整显示不裁切，笔记本小窗口（如 1918×917、1366×768）也不会挤出奖品卡片和底部提示栏。
- **奖项配置**：7 个奖项共 65 份 —— 阳光奖（小米手环 9 NFC 版，30 份）、周末出逃奖（富士 instax mini 12，12 份）、幸运奖（AirPods 4 主动降噪版，10 份）、三等奖（戴森 Supersonic Nural HD16，6 份）、二等奖（iPad Air 11 英寸 M3，4 份）、一等奖（iPhone 16 256GB，2 份）、特等奖（MacBook Air 13 英寸 M4，1 份）。
- **控制台**：6 个标签页 —— 数据导入（含开场检查）、员工名单、奖品管理、抽奖设置、中奖记录、中奖安排。所有改动自动保存在本机浏览器，刷新不丢。
- **现场快捷键**：`空格` 开始/停止，`←` `→` 切换奖项，`Enter` 关闭弹窗，`V` 静音，`M` 切换福袋模式，长按 `R` 3 秒清空中奖记录，`Ctrl + Shift + A` 进出控制台。
- **中奖后可恢复**：设置页支持「撤销上一轮」「清空中奖记录并重新开始」「恢复示例数据」。

## 数据怎么来

- `templates/员工名单模板.xlsx` —— 108 名员工（工号 ZG001–ZG108，含部门、参与状态、备注），由模型概念 `tools/model/output/10-concept.json` 生成。
- `templates/奖品清单模板.xlsx` —— 7 个奖项，含数量、每轮抽取人数、中奖率(%)、嵌入的奖品图片与奖品说明。
- `templates/中奖统计表模板.xlsx` —— 空白中奖登记 / 领奖签字表，列结构与系统导出的中奖名单一致。
- 奖品图在 `assets/prizes/zero-*.jpg`，均来自公开网络商品图；现场若需替换，直接在控制台奖品管理中改图片，或重新导入 Excel。

Excel 导入规则（表头别名、参与状态写法、图片按行匹配等）见 [使用说明.md](使用说明.md)。

## 指定中奖人（内部安排）

控制台 →「中奖安排」：选择目标奖项（例如特等奖）和员工，可开启「提前锁定」，让该员工在其他奖项轮次不进入随机池，到达目标奖项时保证命中（一轮多人则只占一个名额，其余正常随机）。设置只保存在本机浏览器，大屏、名单与导出 Excel 中都不留任何标记，活动结束可一键「清除安排」。

## 技术实现

- 原生 HTML + CSS + JavaScript，无构建步骤；`index.html` 内联页面骨架，`assets/` 下为 `style.css`、`store.js`（状态与抽奖算法）、`app.js`（大屏交互与动效）、`admin.js`（控制台）、`default-data.js`（示例数据）。
- 数据持久化：`localStorage`（键 `zero-gumball-lottery-v1`）。
- Excel 读写：本地化的 SheetJS（`assets/lib/xlsx.mini.min.js`），内嵌图片解析用 JSZip，导入时图片压缩为 dataURL。
- 动效与音效：CSS 关键帧动画 + Canvas 礼花；音效用 WebAudio 合成，不依赖音频文件；已适配 `prefers-reduced-motion`。
- 自适应：以 1920×1080 设计，支持 1080P / 2K / 4K 与窗口缩放。

### 目录结构

```
annual-gala-lottery/
├─ index.html                 抽奖大屏 + 控制台入口（双击打开）
├─ assets/
│  ├─ style.css               全站样式（零点扭蛋局主题）
│  ├─ store.js                数据模型、抽奖与后门逻辑
│  ├─ app.js                  大屏交互与开奖动画
│  ├─ admin.js                控制台（导入、管理、记录、安排）
│  ├─ default-data.js         示例数据（108 人 / 7 奖项）
│  ├─ lib/                    本地化第三方库（SheetJS、JSZip）
│  └─ prizes/                 奖品图片（zero-*.jpg）
├─ templates/                 三份 Excel 模板（含示例数据与图片）
├─ docs/screenshot.png        大屏首页截图
├─ tools/
│  ├─ generate_templates.py   由概念 JSON 生成员工/奖品 Excel 模板
│  └─ model/                  模型调用脚本、提示词（prompts/）与生成留档（output/）
├─ 使用说明.md
├─ 计划书.md
└─ README.md
```

## 模型工作流（可复现）

新版内容由 `doubao-seed-evolving` 模型（火山方舟，OpenAI 兼容接口）按顺序产出，再经脚本拼装校验后落盘：

1. `10-concept` → 概念、主题、奖项、108 人名单、贺词（`normalize.mjs 10-concept` 规整）。
2. `20-index` / `30-store` / `31-app` / `32-admin` / `40-style` + `41-style-cont` → 大屏骨架、状态与抽奖逻辑、舞台交互、控制台、样式。
3. `assemble.mjs` 拼装提示词；`check-refs.mjs` 校验 id/class 引用齐全；`node --check` 校验语法；`test-store.mjs` 单测抽奖与后门；`e2e_a.js` / `e2e_b.js` 用真实浏览器跑两轮抽奖、后门与两份 Excel 导入。
4. `python tools/generate_templates.py` 重新生成模板。

调用脚本：`tools/model/ask.mjs`（流式 SSE 长超时）。API Key 从 `~/.doubao-seed-evolving.key` 读取，不进入仓库；提示词全文见 `tools/model/prompts/`，模型原始产出留档在 `tools/model/output/`。

## 交付前验证（实测）

`e2e_a.js`（抽奖流程）：后门指定特等奖命中、奖票弹窗、Enter 关闭、0.6 秒防误触、第二轮 10 人两栏展示、自动切换到下一个有余量奖项、全部抽完后的结束态，全部通过，控制台零报错、零破图。

`e2e_b.js`（控制台）：员工 Excel 导入（108 人更新）、奖品 Excel 导入（7 个奖项、7 张图全部识别）、搜索/新增/删除、设置保存、记录导出与清空、后门保存/清除、恢复示例数据，全部通过。

单测：`node tools/model/test-store.mjs` 通过（含后门不重复中奖、候选池人数、扣减余量等用例）。

## 许可

- 第三方库：SheetJS（Apache-2.0）、JSZip（MIT / GPLv3 双许可）。
- 代码与模板可自由用于公司年会；奖品图片版权归各品牌方，仅作活动示意。