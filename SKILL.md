---
name: ai-manbo-video
description: Create short vertical AI videos using HyperFrames with web-sourced materials, Manbo TTS voiceover via the MiloraAPI-compatible manbo-tts endpoint, synced Chinese captions, transitions, BGM, cover art, validation, and MP4 render. Use when the user asks for automated video editing, "AI video", "Codex + HyperFrames video", "曼波语音/曼波 TTS", subtitle alignment, cover generation, or a repeatable short-video production workflow.
---

# AI Manbo Video

Build a complete HyperFrames short-video project: gather source material, write a concise Chinese script, generate Manbo TTS voiceover in short chunks, align captions from actual audio durations, add BGM/transitions/cover, inspect layout, and render MP4.

## Workflow

1. Clarify the video title, topic, target duration, aspect ratio, and whether user-provided assets exist.
2. If current facts, product pages, or official screenshots are needed, browse or screenshot sources before writing the script.
3. Draft narration as short Chinese chunks. Keep each chunk under the manbo-tts API limit; 15-45 Chinese characters per chunk is safer than one long paragraph.
4. Run `scripts/manbo_tts_segments.mjs` to generate chunk audio, concatenate `assets/narration.wav`, and emit `assets/captions.json`.
5. Build the HyperFrames project using the existing HyperFrames skill/CLI rules. Use `captions.json` for `data-start` and `data-duration`; do not hand-guess caption timing after TTS.
6. Add BGM as a separate audio track at low volume. Always keep narration and BGM as separate `<audio>` clips.
7. Create cover art in deterministic HTML/CSS when exact Chinese text matters; screenshot it to PNG.
8. Run `hyperframes lint` and `hyperframes inspect`. Fix errors before rendering.
9. Render MP4 and report the video, cover, project path, and source notes.

## Manbo TTS

Use the script instead of calling the API ad hoc:

```bash
node scripts/manbo_tts_segments.mjs \
  --chunks chunks.txt \
  --out-dir assets/manbo-segments \
  --audio-out assets/narration.wav \
  --captions-out assets/captions.json \
  --format wav \
  --speed 14
```

`chunks.txt` is one subtitle/narration chunk per line. The script calls `https://api.milorapart.top/apis/mbAIsc`, downloads each generated WAV, concatenates the segments, and calculates caption start/duration values from the generated files.

If the API returns a text-length error, split the failing line into smaller chunks. If it asks for quota/API key, ask the user for a MiloraAPI bearer token and rerun with:

```bash
node scripts/manbo_tts_segments.mjs --chunks chunks.txt --api-key "$MILORA_API_KEY"
```

## Caption Alignment

Use `assets/captions.json` as the timing source of truth. Each entry has:

```json
{ "id": "cap-0", "start": 0, "duration": 2.96, "text": "..." }
```

When writing HyperFrames HTML:

- Set the root duration to the total duration from `captions.json`.
- Set narration `data-duration` to the same total.
- Set each caption clip from the JSON.
- Keep adjacent clips slightly non-overlapping if HyperFrames reports floating-point boundary overlap; subtract about `0.02` from the prior clip duration.

## Validation

Run:

```bash
npx hyperframes lint --verbose
npx hyperframes inspect --samples 16 --json
npx hyperframes render --output renders/final.mp4 --quality standard --fps 30
```

Warnings about dense tracks are acceptable for compact single-file shorts. Errors, text overflow, media overlap, and missing timelines are not acceptable.

## References

- Manbo TTS API notes: `references/manbo-api.md`
- HyperFrames authoring: use the installed HyperFrames skill when available.
