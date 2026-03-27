import { useState, useRef, useEffect, useCallback } from 'react';
import { ModelCategory, AudioCapture, SpeechActivity, AudioPlayback } from '@runanywhere/web';
import { TextGeneration } from '@runanywhere/web-llamacpp';
import { STT, VAD, TTS } from '@runanywhere/web-onnx';
import { useModelLoader } from '../hooks/useModelLoader';

interface Message {
  role: 'user' | 'assistant';
  text: string;
  showBreathingTip?: boolean;
}

const WELLNESS_SYSTEM_PROMPT = `You are a calm, supportive wellness companion. Respond to the user in a warm, understanding tone. Keep your responses very brief (2-3 sentences maximum). Focus on comfort and reassurance.`;

// Emotion detection keywords
const STRESS_KEYWORDS = [
  'stress', 'stressed', 'stressful',
  'anxious', 'anxiety', 'worried', 'worry', 'worrying',
  'sad', 'sadness', 'depressed', 'depression',
  'overwhelm', 'overwhelmed', 'overwhelming',
  'panic', 'panicking', 'scared', 'afraid', 'fear',
  'nervous', 'tense', 'tension',
  'upset', 'frustrated', 'frustration',
  'exhausted', 'tired', 'burnout', 'burnt out'
];

// Breathing tips
const BREATHING_TIPS = [
  '💙 Try box breathing: Breathe in for 4 counts, hold for 4, breathe out for 4, hold for 4.',
  '💙 Take a moment: Deep breath in through your nose, slow breath out through your mouth.',
  '💙 Gentle reminder: Place one hand on your chest, breathe slowly, and feel it rise and fall.',
  '💙 4-7-8 technique: Breathe in for 4, hold for 7, breathe out slowly for 8.',
  '💙 Grounding breath: Breathe in and notice 5 things you can see, breathe out slowly.',
];

// Detect stress-related keywords
function detectStress(text: string): boolean {
  const lowerText = text.toLowerCase();
  return STRESS_KEYWORDS.some(keyword => lowerText.includes(keyword));
}

// Get a random breathing tip
function getBreathingTip(): string {
  return BREATHING_TIPS[Math.floor(Math.random() * BREATHING_TIPS.length)];
}

export function SimpleChat() {
  const llmLoader = useModelLoader(ModelCategory.Language);
  const sttLoader = useModelLoader(ModelCategory.SpeechRecognition, true);
  const vadLoader = useModelLoader(ModelCategory.Audio, true);
  const ttsLoader = useModelLoader(ModelCategory.SpeechSynthesis, true);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [generating, setGenerating] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [breathingTip, setBreathingTip] = useState<string | null>(null);

  const listRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<(() => void) | null>(null);
  const micRef = useRef<AudioCapture | null>(null);
  const vadUnsubRef = useRef<(() => void) | null>(null);
  const audioPlayerRef = useRef<AudioPlayback | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      micRef.current?.stop();
      vadUnsubRef.current?.();
      audioPlayerRef.current?.dispose();
    };
  }, []);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  // Start recording voice
  const startRecording = useCallback(async () => {
    // Ensure STT and VAD models are loaded
    if (sttLoader.state !== 'ready') {
      await sttLoader.ensure();
    }
    if (vadLoader.state !== 'ready') {
      await vadLoader.ensure();
    }

    setIsRecording(true);
    setTranscribing(false);

    const mic = new AudioCapture({ sampleRate: 16000 });
    micRef.current = mic;

    // Start VAD
    VAD.reset();

    vadUnsubRef.current = VAD.onSpeechActivity((activity) => {
      if (activity === SpeechActivity.Ended) {
        const segment = VAD.popSpeechSegment();
        if (segment && segment.samples.length > 1600) {
          // Stop recording and transcribe
          stopRecording();
          transcribeAudio(segment.samples);
        }
      }
    });

    await mic.start(
      (chunk) => { VAD.processSamples(chunk); },
      () => { }, // No need for audio level visualization
    );
  }, [sttLoader, vadLoader]);

  // Stop recording
  const stopRecording = useCallback(() => {
    micRef.current?.stop();
    vadUnsubRef.current?.();
    setIsRecording(false);
  }, []);

  // Transcribe audio to text
  const transcribeAudio = useCallback(async (audioData: Float32Array) => {
    setTranscribing(true);
    try {
      const result = await STT.transcribe(audioData, { sampleRate: 16000 });
      const text = (result?.text || '').trim();
      if (text) {
        setInput(text);
      }
    } catch (err) {
      console.error('Transcription error:', err);
    } finally {
      setTranscribing(false);
    }
  }, []);

  // Convert text to speech and play
  const speakText = useCallback(async (text: string) => {
    if (!text || text.startsWith('Error:')) return;

    // Ensure TTS model is loaded
    if (ttsLoader.state !== 'ready') {
      await ttsLoader.ensure();
    }

    try {
      setIsSpeaking(true);

      // Generate speech audio
      const result = await TTS.synthesize(text, {
        speed: 0.9, // Slightly slower for calm delivery
      });

      // Play the audio
      if (result && result.audioData) {
        const player = new AudioPlayback({ sampleRate: result.sampleRate });
        audioPlayerRef.current = player;
        await player.play(result.audioData, result.sampleRate);
        player.dispose();
        audioPlayerRef.current = null;
      }
    } catch (err) {
      console.error('TTS error:', err);
    } finally {
      setIsSpeaking(false);
    }
  }, [ttsLoader]);

  const handleSend = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || generating) return;

    // Ensure model is loaded
    if (llmLoader.state !== 'ready') {
      const ok = await llmLoader.ensure();
      if (!ok) return;
    }

    // Detect stress and show breathing tip
    const hasStress = detectStress(text);
    if (hasStress) {
      setBreathingTip(getBreathingTip());
    }

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text, showBreathingTip: hasStress }]);
    setGenerating(true);

    // Add empty assistant message for streaming
    const assistantIdx = messages.length + 1;
    setMessages((prev) => [...prev, { role: 'assistant', text: '' }]);

    let finalResponseText = '';

    try {
      // Build conversation context with system prompt
      const prompt = `${WELLNESS_SYSTEM_PROMPT}\n\nUser: ${text}\n\nAssistant:`;

      const { stream, result: resultPromise, cancel } = await TextGeneration.generateStream(prompt, {
        maxTokens: 150, // Keep responses short
        temperature: 0.7,
      });
      cancelRef.current = cancel;

      let accumulated = '';
      let sentenceCount = 0;

      for await (const token of stream) {
        accumulated += token;

        // Count sentences (approximate)
        const sentences = accumulated.match(/[.!?]+/g);
        sentenceCount = sentences ? sentences.length : 0;

        setMessages((prev) => {
          const updated = [...prev];
          updated[assistantIdx] = { role: 'assistant', text: accumulated.trim() };
          return updated;
        });

        // Stop after 3 sentences
        if (sentenceCount >= 3) {
          cancel();
          break;
        }
      }

      const result = await resultPromise;
      const finalText = (result.text || accumulated).trim();
      // Truncate to 3 sentences max
      const truncated = finalText.split(/[.!?]+/).slice(0, 3).join('. ').trim();
      finalResponseText = truncated + (truncated.endsWith('.') ? '' : '.');

      setMessages((prev) => {
        const updated = [...prev];
        updated[assistantIdx] = {
          role: 'assistant',
          text: finalResponseText
        };
        return updated;
      });

      // Speak the response
      await speakText(finalResponseText);

    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('cancel')) { // Don't show error for manual cancellation
        setMessages((prev) => {
          const updated = [...prev];
          updated[assistantIdx] = { role: 'assistant', text: `Error: ${msg}` };
          return updated;
        });
      }
    } finally {
      cancelRef.current = null;
      setGenerating(false);
    }
  }, [input, generating, messages.length, llmLoader, speakText]);

  return (
    <div className="simple-chat">
      {/* Model loading banner */}
      {llmLoader.state !== 'ready' && (
        <div className="model-banner">
          {llmLoader.state === 'idle' && (
            <>
              <span>Model not loaded</span>
              <button className="btn btn-sm" onClick={llmLoader.ensure}>
                Load Model
              </button>
            </>
          )}
          {llmLoader.state === 'downloading' && (
            <>
              <span>Downloading model...</span>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${llmLoader.progress}%` }} />
              </div>
              <span>{llmLoader.progress}%</span>
            </>
          )}
          {llmLoader.state === 'loading' && (
            <>
              <div className="spinner" style={{ width: '20px', height: '20px' }} />
              <span>Loading model...</span>
            </>
          )}
          {llmLoader.error && (
            <span className="error-text">{llmLoader.error}</span>
          )}
        </div>
      )}

      <div className="simple-chat-messages" ref={listRef}>
        {messages.length === 0 && (
          <div className="simple-chat-empty">
            <h3>Wellness Chat</h3>
            <p>Share your thoughts and feelings. I'm here to listen.</p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i}>
            <div className={`simple-chat-message simple-chat-message-${msg.role}`}>
              <div className="simple-chat-bubble">
                <p>{msg.text || '...'}</p>
                {msg.role === 'assistant' && isSpeaking && i === messages.length - 1 && (
                  <div className="speaking-indicator">
                    🔊 Speaking...
                  </div>
                )}
              </div>
            </div>
            {msg.showBreathingTip && breathingTip && (
              <div className="breathing-tip">
                <div className="breathing-tip-content">
                  <span className="breathing-tip-icon">🫁</span>
                  <span className="breathing-tip-text">{breathingTip}</span>
                  <button
                    className="breathing-tip-close"
                    onClick={() => setBreathingTip(null)}
                    aria-label="Close tip"
                  >
                    ×
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <form className="simple-chat-input" onSubmit={handleSend}>
        <button
          type="button"
          className={`mic-button ${isRecording ? 'recording' : ''}`}
          onClick={isRecording ? stopRecording : startRecording}
          disabled={transcribing || generating}
          title={isRecording ? 'Stop recording' : 'Start recording'}
        >
          {transcribing ? '⏳' : isRecording ? '⏹️' : '🎤'}
        </button>
        <input
          type="text"
          placeholder={transcribing ? 'Transcribing...' : 'Type a message...'}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={generating || llmLoader.state !== 'ready'}
        />
        <button
          type="submit"
          disabled={!input.trim() || generating || llmLoader.state !== 'ready'}
        >
          {generating ? 'Thinking...' : 'Send'}
        </button>
      </form>
    </div>
  );
}
