// Local auth system using localStorage
// This simulates user accounts without a backend server

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  createdAt: number;
}

interface AuthState {
  user: User | null;
  isLoggedIn: boolean;
}

const AUTH_KEY = 'mindshield_auth';
const USERS_KEY = 'mindshield_users';

// Generate unique ID
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Get stored users
function getStoredUsers(): Record<string, { password: string; user: User }> {
  try {
    const data = localStorage.getItem(USERS_KEY);
    return data ? JSON.parse(data) : {};
  } catch {
    return {};
  }
}

// Save users
function saveUsers(users: Record<string, { password: string; user: User }>): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// Get current auth state
export function getAuthState(): AuthState {
  try {
    const data = localStorage.getItem(AUTH_KEY);
    if (data) {
      const user = JSON.parse(data) as User;
      return { user, isLoggedIn: true };
    }
  } catch {
    // ignore
  }
  return { user: null, isLoggedIn: false };
}

// Save auth state
function saveAuthState(user: User | null): void {
  if (user) {
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(AUTH_KEY);
  }
}

// Register new user
export function register(email: string, password: string, name: string): { success: boolean; error?: string; user?: User } {
  const users = getStoredUsers();
  
  // Check if email already exists
  if (users[email]) {
    return { success: false, error: 'Email already registered' };
  }
  
  // Validate
  if (!email || !password || !name) {
    return { success: false, error: 'All fields are required' };
  }
  
  if (password.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters' };
  }
  
  if (!email.includes('@')) {
    return { success: false, error: 'Invalid email address' };
  }
  
  // Create user
  const user: User = {
    id: generateId(),
    email,
    name,
    createdAt: Date.now(),
  };
  
  users[email] = { password, user };
  saveUsers(users);
  saveAuthState(user);
  
  return { success: true, user };
}

// Login
export function login(email: string, password: string): { success: boolean; error?: string; user?: User } {
  const users = getStoredUsers();
  
  const stored = users[email];
  if (!stored) {
    return { success: false, error: 'No account found with this email' };
  }
  
  if (stored.password !== password) {
    return { success: false, error: 'Incorrect password' };
  }
  
  saveAuthState(stored.user);
  return { success: true, user: stored.user };
}

// Logout
export function logout(): void {
  saveAuthState(null);
}

// Update profile
export function updateProfile(updates: Partial<Pick<User, 'name' | 'avatar'>>): User | null {
  const auth = getAuthState();
  if (!auth.user) return null;
  
  const users = getStoredUsers();
  const userData = users[auth.user.email];
  if (!userData) return null;
  
  const updatedUser = { ...auth.user, ...updates };
  userData.user = updatedUser;
  users[auth.user.email] = userData;
  
  saveUsers(users);
  saveAuthState(updatedUser);
  
  return updatedUser;
}

// Delete account
export function deleteAccount(): boolean {
  const auth = getAuthState();
  if (!auth.user) return false;
  
  const users = getStoredUsers();
  delete users[auth.user.email];
  saveUsers(users);
  saveAuthState(null);
  
  // Also clear all conversations for this user
  localStorage.removeItem(`mindshield_conversations_${auth.user.id}`);
  
  return true;
}
