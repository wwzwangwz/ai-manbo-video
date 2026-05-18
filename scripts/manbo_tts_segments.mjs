#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const args = new Map();
for (let i = 2; i < process.argv.length; i += 1) {
  if (process.argv[i].startsWith("--")) {
    const key = process.argv[i].slice(2);
    const val = process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[++i] : "true";
    args.set(key, val);
  }
}

const chunksPath = args.get("chunks");
if (!chunksPath) {
  console.error("Usage: manbo_tts_segments.mjs --chunks chunks.txt [--out-dir assets/manbo-segments] [--audio-out assets/narration.wav] [--captions-out assets/captions.json] [--speed 14] [--format wav] [--api-key KEY] [--ffmpeg /path/to/ffmpeg]");
  process.exit(2);
}

const outDir = args.get("out-dir") || "assets/manbo-segments";
const audioOut = args.get("audio-out") || "assets/narration.wav";
const captionsOut = args.get("captions-out") || "assets/captions.json";
const speed = args.get("speed") || "14";
const format = args.get("format") || "wav";
const apiKey = args.get("api-key") || process.env.MILORA_API_KEY || "";
const ffmpeg = args.get("ffmpeg") || process.env.FFMPEG || "ffmpeg";

const chunks = fs.readFileSync(chunksPath, "utf8")
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter(Boolean);
if (!chunks.length) throw new Error("No chunks found.");

fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(path.dirname(audioOut), { recursive: true });
fs.mkdirSync(path.dirname(captionsOut), { recursive: true });

async function fetchWithTimeout(url, options = {}, timeoutMs = 45000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function durationOf(file) {
  let text = "";
  try {
    execFileSync(ffmpeg, ["-hide_banner", "-i", file], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (err) {
    text = `${err.stdout || ""}\n${err.stderr || ""}`;
  }
  const match = text.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (!match) throw new Error(`Could not read duration for ${file}`);
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

const segmentFiles = [];
const segmentMeta = [];
for (let i = 0; i < chunks.length; i += 1) {
  const text = chunks[i];
  const endpoint = apiKey ? "https://api.milorapart.top/apis/mbAIscvip" : "https://api.milorapart.top/apis/mbAIsc";
  const url = new URL(endpoint);
  url.searchParams.set("text", text);
  url.searchParams.set("format", format);
  url.searchParams.set("speed", speed);
  if (apiKey) url.searchParams.set("key", apiKey);

  let json;
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const headers = apiKey ? { Authorization: `Bearer ${apiKey}` } : {};
      const res = await fetchWithTimeout(url, { headers }, 45000);
      json = await res.json();
      if (json.code !== 200 || !json.url) throw new Error(JSON.stringify(json));
      break;
    } catch (err) {
      lastError = err;
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
    }
  }
  if (!json?.url) throw new Error(`Chunk ${i + 1} failed: ${lastError?.message || lastError}`);

  const audioRes = await fetchWithTimeout(json.url, {}, 60000);
  if (!audioRes.ok) throw new Error(`Chunk ${i + 1} download failed: ${audioRes.status}`);
  const file = path.join(outDir, `${String(i + 1).padStart(2, "0")}.${format}`);
  fs.writeFileSync(file, Buffer.from(await audioRes.arrayBuffer()));
  segmentFiles.push(file);
  segmentMeta.push({ file, text, url: json.url });
  console.log(`generated ${file}`);
}

const concatPath = path.join(outDir, "concat.txt");
fs.writeFileSync(concatPath, segmentFiles.map((file) => `file '${path.resolve(file).replace(/'/g, "'\\''")}'`).join("\n") + "\n");
execFileSync(ffmpeg, ["-y", "-hide_banner", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", concatPath, "-c", "copy", audioOut], { stdio: "inherit" });

let cursor = 0;
const captions = segmentFiles.map((file, index) => {
  const duration = Number(durationOf(file).toFixed(2));
  const start = Number(cursor.toFixed(2));
  cursor += duration;
  return {
    id: `cap-${index}`,
    start,
    duration,
    text: chunks[index],
    file,
  };
});

const result = {
  totalDuration: Number(cursor.toFixed(2)),
  audio: audioOut,
  captions,
  segments: segmentMeta,
};
fs.writeFileSync(captionsOut, JSON.stringify(result, null, 2));
console.log(`audio ${audioOut}`);
console.log(`captions ${captionsOut}`);
console.log(`totalDuration ${result.totalDuration}`);
