import { useState, useEffect } from 'react';
import { User } from '../stores/auth';
import { Conversation, loadConversations, deleteConversation, togglePinConversation, renameConversation, clearAllConversations } from '../stores/conversations';

interface SidebarProps {
  user: User;
  currentConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onLogout: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({
  user,
  currentConversationId,
  onSelectConversation,
  onNewChat,
  onLogout,
  isOpen,
  onClose,
}: SidebarProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Load conversations
  const refreshConversations = () => {
    setConversations(loadConversations(user.id));
  };

  useEffect(() => {
    refreshConversations();
    // Refresh every second to catch updates
    const interval = setInterval(refreshConversations, 1000);
    return () => clearInterval(interval);
  }, [user.id]);

  const handleNewChat = () => {
    onNewChat();
    onClose();
  };

  const handleSelect = (id: string) => {
    onSelectConversation(id);
    onClose();
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    deleteConversation(user.id, id);
    refreshConversations();
    if (id === currentConversationId) {
      onNewChat();
    }
  };

  const handlePin = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    togglePinConversation(user.id, id);
    refreshConversations();
  };

  const startRename = (e: React.MouseEvent, conv: Conversation) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setEditTitle(conv.title);
  };

  const handleRename = (id: string) => {
    if (editTitle.trim()) {
      renameConversation(user.id, id, editTitle.trim());
      refreshConversations();
    }
    setEditingId(null);
  };

  const handleClearAll = () => {
    clearAllConversations(user.id);
    refreshConversations();
    setShowClearConfirm(false);
    onNewChat();
  };

  // Format date
  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString();
  };

  // Group conversations by date
  const pinnedConversations = conversations.filter(c => c.isPinned);
  const otherConversations = conversations.filter(c => !c.isPinned);

  return (
    <>
      {/* Overlay */}
      {isOpen && <div className="sidebar-overlay" onClick={onClose} />}

      {/* Sidebar */}
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        {/* Header */}
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <span className="sidebar-logo">💙</span>
            <span className="sidebar-title">MindShield</span>
          </div>
          <button className="sidebar-close" onClick={onClose}>×</button>
        </div>

        {/* New Chat Button */}
        <button className="sidebar-new-chat" onClick={handleNewChat}>
          <span className="new-chat-icon">+</span>
          <span>New Chat</span>
        </button>

        {/* Conversations List */}
        <div className="sidebar-conversations">
          {/* Pinned */}
          {pinnedConversations.length > 0 && (
            <div className="sidebar-section">
              <span className="sidebar-section-title">📌 Pinned</span>
              {pinnedConversations.map(conv => (
                <ConversationItem
                  key={conv.id}
                  conversation={conv}
                  isActive={conv.id === currentConversationId}
                  isEditing={conv.id === editingId}
                  editTitle={editTitle}
                  onSelect={() => handleSelect(conv.id)}
                  onDelete={(e) => handleDelete(e, conv.id)}
                  onPin={(e) => handlePin(e, conv.id)}
                  onStartRename={(e) => startRename(e, conv)}
                  onEditChange={setEditTitle}
                  onEditSave={() => handleRename(conv.id)}
                  onEditCancel={() => setEditingId(null)}
                  formatDate={formatDate}
                />
              ))}
            </div>
          )}

          {/* Today */}
          {otherConversations.filter(c => {
            const date = new Date(c.updatedAt);
            const today = new Date();
            return date.toDateString() === today.toDateString();
          }).length > 0 && (
            <div className="sidebar-section">
              <span className="sidebar-section-title">Today</span>
              {otherConversations.filter(c => {
                const date = new Date(c.updatedAt);
                const today = new Date();
                return date.toDateString() === today.toDateString();
              }).map(conv => (
                <ConversationItem
                  key={conv.id}
                  conversation={conv}
                  isActive={conv.id === currentConversationId}
                  isEditing={conv.id === editingId}
                  editTitle={editTitle}
                  onSelect={() => handleSelect(conv.id)}
                  onDelete={(e) => handleDelete(e, conv.id)}
                  onPin={(e) => handlePin(e, conv.id)}
                  onStartRename={(e) => startRename(e, conv)}
                  onEditChange={setEditTitle}
                  onEditSave={() => handleRename(conv.id)}
                  onEditCancel={() => setEditingId(null)}
                  formatDate={formatDate}
                />
              ))}
            </div>
          )}

          {/* Older */}
          {otherConversations.filter(c => {
            const date = new Date(c.updatedAt);
            const today = new Date();
            return date.toDateString() !== today.toDateString();
          }).length > 0 && (
            <div className="sidebar-section">
              <span className="sidebar-section-title">Previous</span>
              {otherConversations.filter(c => {
                const date = new Date(c.updatedAt);
                const today = new Date();
                return date.toDateString() !== today.toDateString();
              }).map(conv => (
                <ConversationItem
                  key={conv.id}
                  conversation={conv}
                  isActive={conv.id === currentConversationId}
                  isEditing={conv.id === editingId}
                  editTitle={editTitle}
                  onSelect={() => handleSelect(conv.id)}
                  onDelete={(e) => handleDelete(e, conv.id)}
                  onPin={(e) => handlePin(e, conv.id)}
                  onStartRename={(e) => startRename(e, conv)}
                  onEditChange={setEditTitle}
                  onEditSave={() => handleRename(conv.id)}
                  onEditCancel={() => setEditingId(null)}
                  formatDate={formatDate}
                />
              ))}
            </div>
          )}

          {conversations.length === 0 && (
            <div className="sidebar-empty">
              <p>No conversations yet</p>
              <p className="sidebar-empty-hint">Start a new chat to begin</p>
            </div>
          )}
        </div>

        {/* Footer / User */}
        <div className="sidebar-footer">
          {/* User Menu */}
          <div className="sidebar-user">
            <button
              className="sidebar-user-btn"
              onClick={() => setShowUserMenu(!showUserMenu)}
            >
              <div className="user-avatar">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="user-info">
                <span className="user-name">{user.name}</span>
                <span className="user-email">{user.email}</span>
              </div>
              <span className="user-menu-arrow">{showUserMenu ? '▲' : '▼'}</span>
            </button>

            {showUserMenu && (
              <div className="user-menu">
                <button onClick={() => { setShowClearConfirm(true); setShowUserMenu(false); }}>
                  🗑️ Clear All Chats
                </button>
                <button onClick={onLogout}>
                  🚪 Sign Out
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Clear Confirmation Modal */}
        {showClearConfirm && (
          <div className="sidebar-confirm">
            <div className="confirm-content">
              <h4>Clear all chats?</h4>
              <p>This will permanently delete all your conversations.</p>
              <div className="confirm-actions">
                <button onClick={() => setShowClearConfirm(false)}>Cancel</button>
                <button className="confirm-danger" onClick={handleClearAll}>Clear All</button>
              </div>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}

// Individual conversation item
interface ConversationItemProps {
  conversation: Conversation;
  isActive: boolean;
  isEditing: boolean;
  editTitle: string;
  onSelect: () => void;
  onDelete: (e: React.MouseEvent) => void;
  onPin: (e: React.MouseEvent) => void;
  onStartRename: (e: React.MouseEvent) => void;
  onEditChange: (value: string) => void;
  onEditSave: () => void;
  onEditCancel: () => void;
  formatDate: (timestamp: number) => string;
}

function ConversationItem({
  conversation,
  isActive,
  isEditing,
  editTitle,
  onSelect,
  onDelete,
  onPin,
  onStartRename,
  onEditChange,
  onEditSave,
  onEditCancel,
  formatDate,
}: ConversationItemProps) {
  const [showActions, setShowActions] = useState(false);

  return (
    <div
      className={`sidebar-item ${isActive ? 'active' : ''}`}
      onClick={onSelect}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {isEditing ? (
        <div className="sidebar-item-edit">
          <input
            type="text"
            value={editTitle}
            onChange={(e) => onEditChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onEditSave();
              if (e.key === 'Escape') onEditCancel();
            }}
            onClick={(e) => e.stopPropagation()}
            autoFocus
          />
          <button onClick={(e) => { e.stopPropagation(); onEditSave(); }}>✓</button>
          <button onClick={(e) => { e.stopPropagation(); onEditCancel(); }}>×</button>
        </div>
      ) : (
        <>
          <span className="sidebar-item-icon">💬</span>
          <div className="sidebar-item-content">
            <span className="sidebar-item-title">
              {conversation.isPinned && '📌 '}
              {conversation.title}
            </span>
            <span className="sidebar-item-date">{formatDate(conversation.updatedAt)}</span>
          </div>
          {showActions && (
            <div className="sidebar-item-actions">
              <button onClick={(e) => { e.stopPropagation(); onPin(e); }} title={conversation.isPinned ? 'Unpin' : 'Pin'}>
                {conversation.isPinned ? '📌' : '📍'}
              </button>
              <button onClick={(e) => { e.stopPropagation(); onStartRename(e); }} title="Rename">
                ✏️
              </button>
              <button onClick={(e) => { e.stopPropagation(); onDelete(e); }} title="Delete">
                🗑️
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
