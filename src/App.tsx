import { useState, useEffect, useCallback } from 'react';
import { initSDK, getAccelerationMode } from './runanywhere';
import { MindShield } from './components/MindShield';
import { LandingPage } from './components/LandingPage';
import { AuthScreen } from './components/AuthScreen';
import { Sidebar } from './components/Sidebar';
import { User, getAuthState, logout } from './stores/auth';
import { loadConversations } from './stores/conversations';

type AppScreen = 'landing' | 'auth' | 'chat';

export function App() {
  const [sdkReady, setSdkReady] = useState(false);
  const [sdkError, setSdkError] = useState<string | null>(null);
  
  // Screen navigation
  const [currentScreen, setCurrentScreen] = useState<AppScreen>('landing');
  
  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  
  // Conversation state
  const [conversationId, setConversationId] = useState<string | null>(null);
  
  // UI state
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Initialize SDK
  useEffect(() => {
    initSDK()
      .then(() => setSdkReady(true))
      .catch((err) => setSdkError(err instanceof Error ? err.message : String(err)));
  }, []);

  // Check for existing auth session
  useEffect(() => {
    const auth = getAuthState();
    if (auth.isLoggedIn && auth.user) {
      setUser(auth.user);
      setIsLoggedIn(true);
      setCurrentScreen('chat');
      
      // Load most recent conversation
      const conversations = loadConversations(auth.user.id);
      if (conversations.length > 0) {
        setConversationId(conversations[0].id);
      }
    }
  }, []);

  const handleGetStarted = useCallback(() => {
    // Check if already logged in
    const auth = getAuthState();
    if (auth.isLoggedIn && auth.user) {
      setUser(auth.user);
      setIsLoggedIn(true);
      setCurrentScreen('chat');
      
      const conversations = loadConversations(auth.user.id);
      if (conversations.length > 0) {
        setConversationId(conversations[0].id);
      }
    } else {
      setCurrentScreen('auth');
    }
  }, []);

  const handleAuthSuccess = useCallback(() => {
    const auth = getAuthState();
    if (auth.isLoggedIn && auth.user) {
      setUser(auth.user);
      setIsLoggedIn(true);
      setCurrentScreen('chat');
      
      const conversations = loadConversations(auth.user.id);
      if (conversations.length > 0) {
        setConversationId(conversations[0].id);
      } else {
        setConversationId(null);
      }
    }
  }, []);

  const handleLogout = useCallback(() => {
    logout();
    setUser(null);
    setIsLoggedIn(false);
    setConversationId(null);
    setCurrentScreen('landing');
  }, []);

  const handleNewChat = useCallback(() => {
    setConversationId(null);
  }, []);

  const handleSelectConversation = useCallback((id: string) => {
    setConversationId(id);
  }, []);

  const handleBackToLanding = useCallback(() => {
    setCurrentScreen('landing');
  }, []);

  // Landing Page
  if (currentScreen === 'landing') {
    return <LandingPage onGetStarted={handleGetStarted} />;
  }

  // Auth Screen
  if (currentScreen === 'auth') {
    return (
      <div className="auth-wrapper">
        <button className="back-to-home" onClick={handleBackToLanding}>
          ← Back to Home
        </button>
        <AuthScreen onAuthSuccess={handleAuthSuccess} />
      </div>
    );
  }

  // Show loading/error states
  if (sdkError) {
    return (
      <div className="app-loading">
        <h2>SDK Error</h2>
        <p className="error-text">{sdkError}</p>
      </div>
    );
  }

  if (!sdkReady) {
    return (
      <div className="app-loading">
        <div className="spinner" />
        <h2>Loading MindShield...</h2>
        <p>Initializing on-device AI</p>
      </div>
    );
  }

  const accel = getAccelerationMode();

  return (
    <div className="app">
      {accel && (
        <div className="acceleration-badge">
          {accel === 'webgpu' ? '⚡ WebGPU' : '💻 CPU'}
        </div>
      )}
      
      {/* Sidebar */}
      {user && (
        <Sidebar
          user={user}
          currentConversationId={conversationId}
          onSelectConversation={handleSelectConversation}
          onNewChat={handleNewChat}
          onLogout={handleLogout}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
      )}
      
      {/* Main Chat */}
      {user && (
        <MindShield
          user={user}
          conversationId={conversationId}
          onNewChat={handleNewChat}
          onOpenSidebar={() => setSidebarOpen(true)}
        />
      )}
    </div>
  );
}
