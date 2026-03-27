import { useState, useRef, useEffect, useCallback } from 'react';
import { ModelCategory, AudioPlayback } from '@runanywhere/web';
import { TextGeneration } from '@runanywhere/web-llamacpp';
import { TTS } from '@runanywhere/web-onnx';
import { useModelLoader } from '../hooks/useModelLoader';
import { User } from '../stores/auth';
import {
  Message,
  Conversation,
  createConversation,
  addMessage,
  getConversation
} from '../stores/conversations';

const MINDSHIELD_PROMPT = `Respond in a calm, supportive tone. Keep it short (2-3 sentences). Acknowledge feelings and suggest a simple positive action. Do not give medical advice.`;

// Emotion detection keywords
const STRESS_KEYWORDS = [
  'stress', 'stressed', 'stressful',
  'tired', 'exhausted', 'burnout',
  'anxious', 'anxiety', 'worried', 'worry',
  'sad', 'sadness', 'depressed',
  'overwhelm', 'overwhelmed',
  'panic', 'scared', 'afraid'
];

// Quick emotion presets
const EMOTION_PRESETS = [
  { emoji: '😔', label: 'Sad', message: "I'm feeling sad today" },
  { emoji: '😰', label: 'Stressed', message: "I'm feeling stressed and overwhelmed" },
  { emoji: '😴', label: 'Tired', message: "I'm feeling exhausted and tired" },
];

// Rotating tips
const TIPS = [
  "Take 3 deep breaths. Inhale for 4 seconds, hold for 4, exhale for 6.",
  "Step away from your screen for 2 minutes. Look at something far away.",
  "Drink a glass of water. Your brain needs hydration to function well.",
  "Try the 5-4-3-2-1 grounding technique: name 5 things you see, 4 you hear, 3 you feel, 2 you smell, 1 you taste.",
  "It's okay to not be okay. Your feelings are valid.",
  "Stretch your shoulders and neck gently. Release that tension.",
  "Write down one thing you're grateful for today.",
  "Progress, not perfection. You're doing better than you think.",
];

// Detect stress-related keywords
function detectStress(text: string): boolean {
  const lowerText = text.toLowerCase();
  return STRESS_KEYWORDS.some(keyword => lowerText.includes(keyword));
}

interface MindShieldProps {
  user: User;
  conversationId: string | null;
  onNewChat: () => void;
  onOpenSidebar: () => void;
}

export function MindShield({ user, conversationId, onNewChat, onOpenSidebar }: MindShieldProps) {
  const llmLoader = useModelLoader(ModelCategory.Language);
  const ttsLoader = useModelLoader(ModelCategory.SpeechSynthesis, true);

  const [messages, setMessages] = useState<Message[]>([]);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [input, setInput] = useState('');
  const [generating, setGenerating] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showTip, setShowTip] = useState(false);
  const [currentTipIndex, setCurrentTipIndex] = useState(() => Math.floor(Math.random() * TIPS.length));
  const [showAbout, setShowAbout] = useState(false);

  const listRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<(() => void) | null>(null);
  const audioPlayerRef = useRef<AudioPlayback | null>(null);
  const currentConversationRef = useRef<string | null>(null);

  // Load conversation when ID changes
  useEffect(() => {
    if (conversationId) {
      const conv = getConversation(user.id, conversationId);
      if (conv) {
        setConversation(conv);
        setMessages(conv.messages);
        currentConversationRef.current = conversationId;
      }
    } else {
      setConversation(null);
      setMessages([]);
      currentConversationRef.current = null;
    }
  }, [conversationId, user.id]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      audioPlayerRef.current?.dispose();
    };
  }, []);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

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
        speed: 0.9,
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

  const handleSend = useCallback(async (text: string) => {
    if (!text.trim() || generating) return;

    // Ensure model is loaded
    if (llmLoader.state !== 'ready') {
      const ok = await llmLoader.ensure();
      if (!ok) return;
    }

    // Detect stress and show tip
    const hasStress = detectStress(text);
    if (hasStress) {
      setShowTip(true);
      setCurrentTipIndex(Math.floor(Math.random() * TIPS.length));
    }

    setInput('');

    // Create conversation if needed
    let activeConversationId = conversationId || currentConversationRef.current;
    if (!activeConversationId) {
      const newConv = createConversation(user.id, text);
      activeConversationId = newConv.id;
      currentConversationRef.current = newConv.id;
      setConversation(newConv);
      // Notify parent about new conversation
      onNewChat();
    }

    // Add user message
    const userMessage: Message = { role: 'user', text: text.trim(), timestamp: Date.now() };
    addMessage(user.id, activeConversationId, 'user', text.trim());
    setMessages(prev => [...prev, userMessage]);

    setGenerating(true);

    // Add empty assistant message for streaming
    const assistantIdx = messages.length + 1;
    setMessages((prev) => [...prev, { role: 'assistant', text: '', timestamp: Date.now() }]);

    let finalResponseText = '';

    try {
      // Build conversation context with system prompt
      const prompt = `${MINDSHIELD_PROMPT}\n\nUser: ${text}\n\nAssistant:`;

      const { stream, result: resultPromise, cancel } = await TextGeneration.generateStream(prompt, {
        maxTokens: 150,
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
          updated[assistantIdx] = { role: 'assistant', text: accumulated.trim(), timestamp: Date.now() };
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
          text: finalResponseText,
          timestamp: Date.now()
        };
        return updated;
      });

      // Save assistant message
      addMessage(user.id, activeConversationId, 'assistant', finalResponseText);

      // Speak the response
      await speakText(finalResponseText);

    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('cancel')) {
        setMessages((prev) => {
          const updated = [...prev];
          updated[assistantIdx] = { role: 'assistant', text: `Error: ${msg}`, timestamp: Date.now() };
          return updated;
        });
      }
    } finally {
      cancelRef.current = null;
      setGenerating(false);
    }
  }, [input, generating, messages.length, llmLoader, speakText, user.id, conversationId, onNewChat]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    await handleSend(input);
  }, [input, handleSend]);

  const handleEmotionClick = useCallback((message: string) => {
    setInput(message);
    handleSend(message);
  }, [handleSend]);

  return (
    <div className="mindshield">
      {/* Header */}
      <header className="mindshield-header">
        <button className="mindshield-menu-btn" onClick={onOpenSidebar}>
          <span>☰</span>
        </button>
        <div className="mindshield-header-center">
          <h1>MindShield 💙</h1>
          <p className="mindshield-subtitle">
            {conversation ? conversation.title : 'Your private AI companion'}
          </p>
        </div>
        <button
          className="mindshield-about-btn"
          onClick={() => setShowAbout(!showAbout)}
        >
          ⚙️
        </button>
      </header>

      {/* About Section */}
      {showAbout && (
        <div className="mindshield-about">
          <div className="mindshield-about-content">
            <h3>About MindShield</h3>
            <p>
              A private, on-device AI companion for emotional support.
              All conversations stay on your device — no data is sent to any server.
            </p>
            <div className="mindshield-user-info">
              <span className="user-info-label">Logged in as:</span>
              <span className="user-info-value">{user.name} ({user.email})</span>
            </div>
            <button
              className="mindshield-new-chat-btn"
              onClick={onNewChat}
            >
              + New Chat
            </button>
          </div>
        </div>
      )}

      {/* Model loading banner */}
      {llmLoader.state !== 'ready' && (
        <div className="model-banner">
          {llmLoader.state === 'idle' && (
            <>
              <span>Loading AI companion...</span>
              <button className="btn btn-sm" onClick={llmLoader.ensure}>
                Start
              </button>
            </>
          )}
          {llmLoader.state === 'downloading' && (
            <>
              <span>Downloading AI model...</span>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${llmLoader.progress}%` }} />
              </div>
              <span>{llmLoader.progress}%</span>
            </>
          )}
          {llmLoader.state === 'loading' && (
            <>
              <div className="spinner" style={{ width: '20px', height: '20px' }} />
              <span>Initializing...</span>
            </>
          )}
          {llmLoader.error && (
            <span className="error-text">{llmLoader.error}</span>
          )}
        </div>
      )}

      {/* MindShield Tip */}
      {showTip && (
        <div className="mindshield-tip">
          <div className="mindshield-tip-content">
            <span className="mindshield-tip-icon">💙</span>
            <span className="mindshield-tip-text">
              {TIPS[currentTipIndex]}
            </span>
            <button
              className="mindshield-tip-close"
              onClick={() => setShowTip(false)}
              aria-label="Close tip"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="mindshield-messages" ref={listRef}>
        {messages.length === 0 && (
          <div className="mindshield-empty">
            <div className="mindshield-icon">💙</div>
            <h2>Welcome to MindShield</h2>
            <p>A safe space to share your thoughts and feelings.</p>
            <p className="mindshield-privacy">🔒 Everything stays private on your device</p>

            {/* Quick Emotion Buttons */}
            <div className="mindshield-emotions">
              <p className="mindshield-emotions-label">How are you feeling?</p>
              <div className="mindshield-emotion-buttons">
                {EMOTION_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    className="mindshield-emotion-btn"
                    onClick={() => handleEmotionClick(preset.message)}
                    disabled={generating || llmLoader.state !== 'ready'}
                  >
                    <span className="emotion-emoji">{preset.emoji}</span>
                    <span className="emotion-label">{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`mindshield-message mindshield-message-${msg.role}`}>
            <div className="mindshield-bubble">
              <p>{msg.text || '...'}</p>
              {msg.role === 'assistant' && isSpeaking && i === messages.length - 1 && (
                <div className="mindshield-speaking">
                  🔊 Speaking...
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Quick Emotion Buttons (always visible when not empty) */}
      {messages.length > 0 && (
        <div className="mindshield-quick-emotions">
          {EMOTION_PRESETS.map((preset) => (
            <button
              key={preset.label}
              className="mindshield-quick-emotion-btn"
              onClick={() => handleEmotionClick(preset.message)}
              disabled={generating || llmLoader.state !== 'ready'}
              title={preset.message}
            >
              {preset.emoji} {preset.label}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form className="mindshield-input" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Share how you feel..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={generating || llmLoader.state !== 'ready'}
        />
        <button
          type="submit"
          className="mindshield-send"
          disabled={!input.trim() || generating || llmLoader.state !== 'ready'}
        >
          {generating ? '...' : 'Send'}
        </button>
      </form>

      {/* Footer */}
      <footer className="mindshield-footer">
        <span>MindShield v1.0 • On-Device AI • Your data stays yours</span>
      </footer>
    </div>
  );
}
