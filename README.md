# AI Manbo Video

Codex Skill for generating short vertical AI videos with HyperFrames, Manbo-style TTS voiceover, synced Chinese captions, transitions, BGM, cover art, validation, and MP4 rendering.

This skill packages the workflow used to create a Codex + HyperFrames short video: collect or use provided materials, write a concise Chinese script, generate Manbo TTS in chunks, align subtitles from real audio durations, build a HyperFrames composition, add transitions and music, inspect the layout, and render the final video.

## What It Does

- Creates short-form vertical videos for AI/tutorial/info-gap content.
- Generates Manbo-style narration through the MiloraAPI-compatible endpoint used by `xmimu/manbo-tts`.
- Splits narration into safe TTS chunks and concatenates audio.
- Emits `captions.json` from real segment durations so subtitles stay aligned with speech.
- Guides HyperFrames composition authoring with BGM, transitions, animated captions, and cover output.
- Requires validation with `hyperframes lint`, `hyperframes inspect`, and final MP4 render.

## Repository Contents

```text
ai-manbo-video/
├── SKILL.md
├── agents/
│   └── openai.yaml
├── references/
│   └── manbo-api.md
└── scripts/
    └── manbo_tts_segments.mjs
```

## Install As A Codex Skill

Copy or clone this repository into your Codex skills directory:

```bash
mkdir -p ~/.codex/skills
git clone https://github.com/wwzwangwz/ai-manbo-video.git ~/.codex/skills/ai-manbo-video
```

Restart Codex or reload skills after installation. Then ask Codex for tasks such as:

```text
用 HyperFrames 做一个 1 分钟内的 AI 信息差视频，使用曼波语音、同步字幕、转场、BGM 和封面。
```

## Manbo TTS Script

Create a `chunks.txt` file with one narration/subtitle chunk per line, then run:

```bash
node scripts/manbo_tts_segments.mjs \
  --chunks chunks.txt \
  --out-dir assets/manbo-segments \
  --audio-out assets/narration.wav \
  --captions-out assets/captions.json \
  --format wav \
  --speed 14
```

The script downloads each generated segment, concatenates the WAV audio, and writes caption timing data based on actual audio durations.

If the free endpoint requires quota or a key, run with:

```bash
node scripts/manbo_tts_segments.mjs --chunks chunks.txt --api-key "$MILORA_API_KEY"
```

## Notes

- Keep Chinese narration chunks short, usually 15-45 characters per line.
- Use `assets/captions.json` as the subtitle timing source of truth.
- Keep narration and BGM as separate audio tracks in HyperFrames.
- Validate before rendering final video.
