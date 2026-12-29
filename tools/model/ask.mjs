#!/usr/bin/env node
/**
 * 调用 doubao-seed-evolving（火山方舟 plan 套餐 OpenAI 兼容接口）执行一段提示词，把回复写入文件。
 *
 * 用法：
 *   node tools/model/ask.mjs --prompt-file prompts/01-plan.md --out output/01-plan.txt
 * 可选：--system-file <path>  --temperature 0.8  --max-tokens 16000  --timeout-ms 1500000
 *
 * 采用 SSE 流式读取，避免长推理时 HTTP 头等待超时。
 * Key 来源：环境变量 ARK_PLAN_KEY，或 ~/.doubao-seed-evolving.key（不要把 Key 写进仓库）。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE = 'https://ark.cn-beijing.volces.com/api/plan/v3';
const MODEL = 'doubao-seed-evolving';

function arg(name, def = '') {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def;
}

function readKey() {
  if (process.env.ARK_PLAN_KEY) return process.env.ARK_PLAN_KEY.trim();
  const keyFile = path.join(os.homedir(), '.doubao-seed-evolving.key');
  if (fs.existsSync(keyFile)) return fs.readFileSync(keyFile, 'utf8').trim();
  throw new Error('缺少 API Key：请设置环境变量 ARK_PLAN_KEY 或创建 ~/.doubao-seed-evolving.key');
}

const promptFile = arg('prompt-file');
const outFile = arg('out');
if (!promptFile || !outFile) {
  console.error('用法: node tools/model/ask.mjs --prompt-file <file> --out <file>');
  process.exit(1);
}

const prompt = fs.readFileSync(promptFile, 'utf8');
const systemFile = arg('system-file');
const sys = systemFile ? fs.readFileSync(systemFile, 'utf8') : '';

const messages = [];
if (sys) messages.push({ role: 'system', content: sys });
messages.push({ role: 'user', content: prompt });

const body = {
  model: MODEL,
  messages,
  temperature: Number(arg('temperature', '0.8')),
  max_tokens: Number(arg('max-tokens', '16000')),
  stream: true,
};

const started = Date.now();
const res = await fetch(`${BASE}/chat/completions`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${readKey()}`,
  },
  body: JSON.stringify(body),
  signal: AbortSignal.timeout(Number(arg('timeout-ms', '1500000'))),
});

if (!res.ok) {
  console.error(`HTTP ${res.status}: ${(await res.text()).slice(0, 800)}`);
  process.exit(1);
}

let content = '';
let reasoningLen = 0;
let rawTail = '';
const decoder = new TextDecoder();
let buf = '';
try {
  for await (const chunk of res.body) {
    buf += decoder.decode(chunk, { stream: true });
    let idx;
    while ((idx = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const j = JSON.parse(payload);
        rawTail = payload.slice(0, 400);
        const choice = j.choices && j.choices[0];
        const d = (choice && choice.delta) || {};
        if (d.content) content += d.content;
        if (d.reasoning_content) reasoningLen += d.reasoning_content.length;
      } catch (e) { /* 忽略非 JSON 行 */ }
    }
  }
} catch (e) {
  console.error(`读取流中断（已收到 ${content.length} 字符）: ${e && e.message || e}`);
  if (rawTail) console.error('最后一条: ' + rawTail);
  process.exit(1);
}

if (!content) {
  console.error('模型返回为空。最后一条数据: ' + rawTail);
  process.exit(1);
}
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, content, 'utf8');
const secs = ((Date.now() - started) / 1000).toFixed(1);
console.log(`OK ${secs}s content=${content.length} chars reasoning=${reasoningLen} chars -> ${outFile}`);