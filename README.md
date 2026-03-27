# MindShield 💙

**Your private AI companion** — A supportive mental wellness chat app powered by on-device AI. Everything runs locally in your browser via WebAssembly. No servers, no API keys, 100% private.

Built with the [`@runanywhere/web`](https://www.npmjs.com/package/@runanywhere/web) SDK for truly private, on-device AI inference.

## 🌟 Features

- **💬 Supportive Chat**: Calm, empathetic AI responses (2-3 sentences)
- **🔒 100% Private**: All processing happens locally on your device
- **🧠 Emotion Detection**: Detects stress/anxiety keywords and offers breathing tips
- **🔊 Text-to-Speech**: AI speaks responses with a calm, natural voice
- **⚡ On-Device AI**: Uses LFM2 350M language model via WebAssembly
- **🎯 Lightweight**: Rule-based emotion detection, no heavy ML models

## 🚀 Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The AI model downloads automatically on first use and is cached locally in your browser.

## 💙 How MindShield Works

```
User types: "I'm feeling stressed" 
     ↓
Emotion Detection → Detects "stressed" keyword
     ↓
Shows Tip Box → "Take a slow breath and focus on your surroundings"
     ↓
AI Response → "I hear you—stress can feel heavy. Try taking a 
               short break, even just 5 minutes. You're doing your best."
     ↓
Text-to-Speech → AI speaks the response with calm delivery
```

### Tech Stack

```
@runanywhere/web SDK
  ├── LLM: LFM2 350M (language model, ~250MB)
  ├── TTS: Piper English voice (~65MB)
  ├── WASM: llama.cpp + sherpa-onnx
  └── Storage: Browser OPFS cache
```

## 📁 Project Structure

```
src/
├── main.tsx                # React entry point
├── App.tsx                 # Main app shell
├── runanywhere.ts          # SDK initialization & model catalog
├── components/
│   └── MindShield.tsx      # Main chat component
├── hooks/
│   └── useModelLoader.ts   # Model download/load hook
└── styles/
    └── index.css           # MindShield styling
```

## 🎯 Key Features Explained

### 1. Emotion Detection

MindShield detects stress-related keywords in your messages:

```typescript
const STRESS_KEYWORDS = [
  'stress', 'stressed', 'anxious', 'worried',
  'tired', 'exhausted', 'sad', 'overwhelmed'
  // ... and more
];
```

When detected, it shows a helpful tip:
> 💙 **MindShield Tip**: Take a slow breath and focus on your surroundings.

### 2. AI Response System

Uses a carefully crafted prompt:
```
"Respond in a calm, supportive tone. Keep it short (2-3 sentences). 
Acknowledge feelings and suggest a simple positive action. 
Do not give medical advice."
```

### 3. Text-to-Speech

Responses are automatically spoken with:
- **Speed**: 0.9x (slightly slower for calm delivery)
- **Voice**: Piper TTS (natural English)
- **Indicator**: Shows "🔊 Speaking..." while playing

### 4. Privacy-First Design

- ✅ No data leaves your device
- ✅ No server required
- ✅ No API keys needed
- ✅ Models cached locally
- ✅ Works offline after first load

## 🔧 Customization

### Change the AI Prompt

Edit `src/components/MindShield.tsx`:

```typescript
const MINDSHIELD_PROMPT = `Your custom prompt here`;
```

### Add More Emotion Keywords

```typescript
const STRESS_KEYWORDS = [
  'stress', 'anxious', 'tired',
  'your-custom-keyword'
];
```

### Customize the Tip Message

```typescript
<span className="mindshield-tip-text">
  Your custom tip message here
</span>
```

### Change Colors

Edit `src/styles/index.css`:

```css
:root {
  --primary: #3B82F6;      /* Main blue color */
  --primary-hover: #2563EB; /* Darker blue on hover */
  --accent: #60A5FA;        /* Light blue accent */
}
```

## 🌐 Deployment

### Vercel (Recommended)

```bash
npm run build
npx vercel --prod
```

The included `vercel.json` sets required headers automatically.

### Netlify

Create `public/_headers`:

```
/*
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Embedder-Policy: credentialless
```

### Any Static Host

Serve `dist/` with these HTTP headers:

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: credentialless
```

These headers are **required** for SharedArrayBuffer support.

## 💻 Browser Requirements

- **Chrome/Edge**: 96+ (recommended: 120+)
- **WebAssembly**: Required
- **SharedArrayBuffer**: Required (via COOP/COEP headers)
- **OPFS**: For persistent model cache
- **~350MB disk space**: For AI models

## 🤝 Built With

- **React 19** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **RunAnywhere SDK** - On-device AI
  - `@runanywhere/web` - Core SDK
  - `@runanywhere/web-llamacpp` - LLM inference
  - `@runanywhere/web-onnx` - STT/TTS/VAD

## 📚 Documentation

- [RunAnywhere SDK Docs](https://docs.runanywhere.ai)
- [npm package](https://www.npmjs.com/package/@runanywhere/web)
- [GitHub](https://github.com/RunanywhereAI/runanywhere-sdks)

## 🎯 Use Cases

- Personal mental wellness companion
- Stress management tool
- Quick emotional check-ins
- Breathing exercise reminders
- Private journaling assistant
- Mindfulness practice support

## ⚠️ Disclaimer

MindShield is a supportive companion tool, **not a replacement for professional mental health care**. If you're experiencing a mental health crisis, please contact:

- **Crisis Hotline (US)**: 988
- **International**: Find local resources at [findahelpline.com](https://findahelpline.com)

## 📝 License

MIT

---

**Made with 💙 using on-device AI**
