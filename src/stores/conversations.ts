// Conversation management store
// Handles multiple conversations per user (like ChatGPT)

export interface Message {
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
  isPinned?: boolean;
}

function getStorageKey(userId: string): string {
  return `mindshield_conversations_${userId}`;
}

// Generate unique ID
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Generate title from first message
function generateTitle(firstMessage: string): string {
  const cleaned = firstMessage.trim();
  if (cleaned.length <= 40) return cleaned;
  return cleaned.substring(0, 37) + '...';
}

// Load all conversations for a user
export function loadConversations(userId: string): Conversation[] {
  try {
    const data = localStorage.getItem(getStorageKey(userId));
    if (data) {
      const conversations = JSON.parse(data) as Conversation[];
      // Sort by updatedAt descending (newest first)
      return conversations.sort((a, b) => b.updatedAt - a.updatedAt);
    }
  } catch (err) {
    console.error('Failed to load conversations:', err);
  }
  return [];
}

// Save all conversations for a user
function saveConversations(userId: string, conversations: Conversation[]): void {
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(conversations));
  } catch (err) {
    console.error('Failed to save conversations:', err);
  }
}

// Create new conversation
export function createConversation(userId: string, firstMessage?: string): Conversation {
  const now = Date.now();
  const conversation: Conversation = {
    id: generateId(),
    title: firstMessage ? generateTitle(firstMessage) : 'New Chat',
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
  
  const conversations = loadConversations(userId);
  conversations.unshift(conversation);
  saveConversations(userId, conversations);
  
  return conversation;
}

// Get a single conversation
export function getConversation(userId: string, conversationId: string): Conversation | null {
  const conversations = loadConversations(userId);
  return conversations.find(c => c.id === conversationId) || null;
}

// Update conversation (add message, update title, etc.)
export function updateConversation(
  userId: string,
  conversationId: string,
  updates: Partial<Pick<Conversation, 'title' | 'isPinned'> & { message?: Message }>
): Conversation | null {
  const conversations = loadConversations(userId);
  const index = conversations.findIndex(c => c.id === conversationId);
  
  if (index === -1) return null;
  
  const conversation = conversations[index];
  
  if (updates.title !== undefined) {
    conversation.title = updates.title;
  }
  
  if (updates.isPinned !== undefined) {
    conversation.isPinned = updates.isPinned;
  }
  
  if (updates.message) {
    conversation.messages.push(updates.message);
    
    // Auto-generate title from first user message
    if (conversation.messages.length === 1 && updates.message.role === 'user') {
      conversation.title = generateTitle(updates.message.text);
    }
  }
  
  conversation.updatedAt = Date.now();
  
  // Move to top if not pinned
  if (!conversation.isPinned) {
    conversations.splice(index, 1);
    conversations.unshift(conversation);
  }
  
  saveConversations(userId, conversations);
  return conversation;
}

// Add message to conversation
export function addMessage(
  userId: string,
  conversationId: string,
  role: 'user' | 'assistant',
  text: string
): Conversation | null {
  return updateConversation(userId, conversationId, {
    message: { role, text, timestamp: Date.now() }
  });
}

// Delete conversation
export function deleteConversation(userId: string, conversationId: string): boolean {
  const conversations = loadConversations(userId);
  const filtered = conversations.filter(c => c.id !== conversationId);
  
  if (filtered.length === conversations.length) return false;
  
  saveConversations(userId, filtered);
  return true;
}

// Pin/unpin conversation
export function togglePinConversation(userId: string, conversationId: string): Conversation | null {
  const conversations = loadConversations(userId);
  const conversation = conversations.find(c => c.id === conversationId);
  
  if (!conversation) return null;
  
  conversation.isPinned = !conversation.isPinned;
  saveConversations(userId, conversations);
  
  return conversation;
}

// Clear all conversations
export function clearAllConversations(userId: string): void {
  localStorage.removeItem(getStorageKey(userId));
}

// Rename conversation
export function renameConversation(userId: string, conversationId: string, newTitle: string): Conversation | null {
  return updateConversation(userId, conversationId, { title: newTitle });
}
