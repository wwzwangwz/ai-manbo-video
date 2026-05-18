# Manbo TTS API Notes

The `xmimu/manbo-tts` desktop app is a Tauri shell around MiloraAPI.

Relevant endpoint behavior from the app source:

- Free endpoint: `https://api.milorapart.top/apis/mbAIsc`
- API-key endpoint: `https://api.milorapart.top/apis/mbAIscvip`
- Query parameters:
  - `text`: text to synthesize
  - `format`: `wav` or `mp3`
  - `speed`: integer speed adjustment
  - `key`: API key when using the VIP endpoint
- If an API key is used, also send `Authorization: Bearer <key>`.
- Success response includes `{ "code": 200, "url": "https://..." }`.

Practical constraints:

- Long text may return `音频生成失败: TTS字数超限`.
- Split narration into short chunks and concatenate audio.
- Use generated segment durations to align captions. Do not reuse timing from a prior non-Manbo voice.
