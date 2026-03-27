import { useState, useEffect } from 'react';

interface LandingPageProps {
  onGetStarted: () => void;
}

const TEAM_MEMBERS = [
  {
    name: 'Prince Goyal',
    role: 'Team Leader & Full Stack Developer',
    icon: '👨',
    color: '#3B82F6',
  },
  {
    name: 'Antra Verma',
    role: 'Frontend Developer & UI/UX Designer',
    icon: '👩',
    color: '#8B5CF6',
  },
  {
    name: 'Tejas Lamba',
    role: 'Backend Developer & AI/ML Engineer',
    icon: '👨',
    color: '#10B981',
  },
  {
    name: 'Tanya Garg',
    role: 'Frontend Developer & Content Strategist',
    icon: '👩',
    color: '#F59E0B',
  },
];

const FEATURES = [
  {
    icon: '🔒',
    title: '100% Private',
    description: 'All conversations stay on your device. No data sent to any server.',
  },
  {
    icon: '🤖',
    title: 'AI-Powered Support',
    description: 'Advanced AI provides empathetic, supportive responses 24/7.',
  },
  {
    icon: '💬',
    title: 'Smart Chat History',
    description: 'Multiple conversations with full history like ChatGPT or Claude.',
  },
  {
    icon: '🎙️',
    title: 'Voice Support',
    description: 'Listen to responses with text-to-speech technology.',
  },
  {
    icon: '⚡',
    title: 'On-Device AI',
    description: 'Runs entirely in your browser using WebGPU acceleration.',
  },
  {
    icon: '📊',
    title: 'Mood Tracking',
    description: 'Quick emotion buttons and wellness tips for better mental health.',
  },
];

export function LandingPage({ onGetStarted }: LandingPageProps) {
  const [showContent, setShowContent] = useState(false);
  const [activeFeature, setActiveFeature] = useState(0);

  useEffect(() => {
    // Animate content in
    setTimeout(() => setShowContent(true), 100);

    // Rotate features
    const interval = setInterval(() => {
      setActiveFeature((prev) => (prev + 1) % FEATURES.length);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const scrollToFeatures = () => {
    const featuresSection = document.querySelector('.landing-features');
    if (featuresSection) {
      featuresSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="landing-page">
      {/* Hero Section */}
      <section className="landing-hero">
        <div className="landing-hero-content">
          <div className={`landing-hero-text ${showContent ? 'visible' : ''}`}>
            <div className="landing-badge">🧠 Mental Health AI</div>
            <h1 className="landing-title">
              MindShield
              <span className="landing-title-heart">💙</span>
            </h1>
            <p className="landing-tagline">
              Your Private AI Companion for Emotional Well-being
            </p>
            <p className="landing-description">
              A safe, judgment-free space to share your thoughts and feelings.
              Powered by on-device AI — your data never leaves your device.
            </p>
            <button className="landing-cta" onClick={onGetStarted}>
              Get Started Free
              <span className="cta-arrow">→</span>
            </button>
            <p className="landing-privacy-note">
              🔒 No account required to try • 100% Private • Free Forever
            </p>
          </div>

          <div className={`landing-hero-visual ${showContent ? 'visible' : ''}`}>
            <div className="landing-phone">
              <div className="phone-notch"></div>
              <div className="phone-screen">
                <div className="phone-header">
                  <span className="phone-logo">💙</span>
                  <span className="phone-title">MindShield</span>
                </div>
                <div className="phone-chat">
                  <div className="phone-message user">
                    <p>I'm feeling stressed today</p>
                  </div>
                  <div className="phone-message assistant">
                    <p>I hear you. Let's take a moment together. Try taking 3 deep breaths — inhale for 4 seconds, hold for 4, then exhale for 6. You're not alone in this. 💙</p>
                  </div>
                  <div className="phone-tip">
                    <span>💙</span>
                    <p>Tip: It's okay to take breaks</p>
                  </div>
                </div>
                <div className="phone-input">
                  <div className="phone-input-field">Share how you feel...</div>
                  <div className="phone-send">↑</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="landing-scroll-indicator" onClick={scrollToFeatures}>
          <span>Scroll to explore</span>
          <div className="scroll-arrow">↓</div>
        </div>
      </section>

      {/* Features Section */}
      <section className="landing-features">
        <div className="section-container">
          <h2 className="section-title">Why MindShield?</h2>
          <p className="section-subtitle">
            Everything you need for mental wellness, right in your browser
          </p>

          <div className="features-grid">
            {FEATURES.map((feature, index) => (
              <div
                key={index}
                className={`feature-card ${activeFeature === index ? 'active' : ''}`}
              >
                <div className="feature-icon">{feature.icon}</div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Project Info Section */}
      <section className="landing-project">
        <div className="section-container">
          <h2 className="section-title">About the Project</h2>

          <div className="project-content">
            <div className="project-info">
              <div className="project-badge">🏆 Our Project</div>
              <h3>MindShield — AI-Powered Mental Health Support</h3>
              <p>
                MindShield is a privacy-first mental health chatbot that runs entirely
                in your browser. Using advanced on-device AI models, it provides empathetic
                emotional support without ever sending your data to external servers.
              </p>
              <ul className="project-tech">
                <li>⚛️ React + TypeScript</li>
                <li>🧠 On-Device LLM (llama.cpp)</li>
                <li>⚡ WebGPU Acceleration</li>
                <li>🎙️ Text-to-Speech (ONNX)</li>
                <li>💾 Local Storage for Privacy</li>
              </ul>
            </div>

            <div className="project-stats">
              <div className="stat-card">
                <span className="stat-number">100%</span>
                <span className="stat-label">Private</span>
              </div>
              <div className="stat-card">
                <span className="stat-number">0</span>
                <span className="stat-label">Servers Used</span>
              </div>
              <div className="stat-card">
                <span className="stat-number">24/7</span>
                <span className="stat-label">Available</span>
              </div>
              <div className="stat-card">
                <span className="stat-number">∞</span>
                <span className="stat-label">Conversations</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="landing-team">
        <div className="section-container">
          <h2 className="section-title">Meet the Team</h2>
          <p className="section-subtitle">
            CodeCrafters — Building Technology for Mental Health
          </p>

          <div className="team-grid">
            {TEAM_MEMBERS.map((member, index) => (
              <div key={index} className="team-card">
                <div
                  className="team-avatar"
                  style={{ background: `linear-gradient(135deg, ${member.color}, ${member.color}88)` }}
                >
                  <span className="team-avatar-emoji">{member.icon}</span>
                </div>
                <h3 className="team-name">{member.name}</h3>
                <p className="team-role">{member.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="landing-cta-section">
        <div className="section-container">
          <div className="cta-content">
            <h2>Ready to Start Your Journey?</h2>
            <p>Join thousands who trust MindShield for emotional support</p>
            <button className="landing-cta large" onClick={onGetStarted}>
              Start Chatting Now
              <span className="cta-arrow">→</span>
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="section-container">
          <div className="footer-content">
            <div className="footer-brand">
              <span className="footer-logo">💙</span>
              <span className="footer-name">MindShield</span>
            </div>
            <p className="footer-team">Built with ❤️ by Team CodeCrafters</p>
            <p className="footer-copyright">© 2026 MindShield. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
