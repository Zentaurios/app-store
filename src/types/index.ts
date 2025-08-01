export interface User {
  id: string;
  wallet_address?: string;
  email?: string;
  username?: string;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  created_at: string;
  updated_at: string;
}

export interface Subcategory {
  id: string;
  category_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface App {
  id: string;
  creator_id: string;
  status: 'draft' | 'generating' | 'completed' | 'failed' | 'deployed';
  demo_url?: string;
  category_id: string;
  subcategory_id?: string;
  v0_chat_id?: string;
  generation_prompt?: string;
  created_at: string;
  updated_at: string;
  categories?: Category;
  subcategories?: Subcategory;
  // Legacy fields for backward compatibility
  user_id?: string;
  chat_id?: string;
  app_type?: 'web3-dapp' | 'social-app' | 'utility-app' | 'game' | 'defi' | 'nft' | 'dao';
  platform_type?: 'base-app' | 'farcaster' | 'telegram' | 'pwa';
  selected_platforms?: string[];
  user_prompt?: string;
}

export interface Chat {
  id: string;
  user_id: string;
  app_id?: string;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  chat_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at: string;
}

export interface Deployment {
  id: string;
  app_id: string;
  platform: string;
  url: string;
  status: 'pending' | 'deployed' | 'failed';
  created_at: string;
  updated_at: string;
}

// Database response types (with joins)
export interface AppWithRelations extends App {
  categories: Category | null;
  subcategories: Subcategory | null;
}

// API response types
export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T = any> {
  data: T[];
  count: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Form types
export interface CreateAppRequest {
  category_id: string;
  subcategory_id?: string;
  app_type: App['app_type'];
  selected_platforms: string[];
  user_prompt: string;
}

export interface UpdateAppRequest {
  status?: App['status'];
  demo_url?: string;
}

// Auth types
export interface AuthUser {
  id: string;
  wallet_address?: string;
  email?: string;
  username?: string;
}
