# Korean Mastery V3

Free responsive Korean-learning website for a beginner studying with Hindi + English support. Includes a 24-week / 168-theme learning path, Hangul studio, vocabulary practice, progress checks, browser speech features, and an optional AI speaking tutor.

## Cloudflare Pages deployment
- Framework preset: None
- Production branch: main
- Build command: `exit 0`
- Build output directory: `/`
- Add `OPENAI_API_KEY` as an encrypted secret in Pages Settings → Variables and Secrets. Never put it in GitHub or frontend code.
- Optional `OPENAI_MODEL` variable: set it to a model available to your API account. Default is `gpt-6.3-astra` and may need changing.
- Redeploy after adding secrets. Test `/api/health` and the tutor.

The API tutor uses Cloudflare Pages Functions in `functions/api/`. OpenAI API usage is billed separately from ChatGPT. Add rate limiting/abuse protection before sharing widely. Speech recognition and Korean TTS depend on browser/device support. Progress is local to the current browser. The 168-day path contains daily themes, not fully scripted lessons for every day.