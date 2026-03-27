# MindShield 💙

Your private AI companion for emotional well-being. Everything runs locally in your browser — no servers, no API keys, 100% private.

## Features

- Supportive chat with calm, empathetic AI responses
- 100% on-device — your data never leaves your browser
- Emotion detection with breathing tips
- Text-to-speech — AI speaks responses naturally
- Conversation history with multiple chats
- Works offline after first model load

## Team — CodeCrafters

| Name | Role |
|------|------|
| Prince Goyal | Team Leader & Full Stack Developer |
| Antra Verma | Frontend Developer & UI/UX Designer |
| Tejas Lamba | Backend Developer & AI/ML Engineer |
| Tanya Garg | Frontend Developer & Content Strategist |

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The AI model downloads automatically on first use and is cached locally.

## Tech Stack

- React + TypeScript
- Vite + Tailwind CSS
- RunAnywhere SDK (on-device LLM, TTS via WebAssembly)
- Browser OPFS for model caching

## Deployment

```bash
npm run build
npx vercel --prod
```

Requires these HTTP headers for SharedArrayBuffer support:

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: credentialless
```

## Browser Requirements

- Chrome/Edge 96+ recommended
- ~350MB disk space for AI models

## Disclaimer

MindShield is a supportive tool, not a replacement for professional mental health care. If you're in crisis, please reach out to a professional or call a helpline.

---

Made with ❤️ by Team CodeCrafters
