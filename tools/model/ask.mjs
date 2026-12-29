#!/usr/bin/env node
/**
 * 调用 doubao-seed-evolving（火山方舟 plan 套餐 OpenAI 兼容接口）执行一段提示词，把回复写入文件。
 *
 * 用法：
 *   node tools/model/ask.mjs --prompt-file prompts/01-plan.md --out output/01-plan.txt
 * 可选：--system-file <path>  --temperature 0.8  --max-tokens 16000
 *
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
};

const started = Date.now();
const res = await fetch(`${BASE}/chat/completions`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${readKey()}`,
  },
  body: JSON.stringify(body),
  signal: AbortSignal.timeout(300000),
});

const text = await res.text();
if (!res.ok) {
  console.error(`HTTP ${res.status}: ${text.slice(0, 800)}`);
  process.exit(1);
}
const data = JSON.parse(text);
const content = data?.choices?.[0]?.message?.content ?? '';
if (!content) {
  console.error('模型返回为空：' + text.slice(0, 500));
  process.exit(1);
}
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, content, 'utf8');
const secs = ((Date.now() - started) / 1000).toFixed(1);
console.log(`OK ${secs}s usage=${JSON.stringify(data.usage)} -> ${outFile} (${content.length} chars)`);