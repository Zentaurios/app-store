// Core types for the multi-platform app creation system

import type { 
  Category, 
  Subcategory, 
  Tag, 
  AppType as DBAppType, 
  PlatformType as DBPlatformType,
  AppStatus,
  App
} from '@/types/database';

// Re-export database types for consistency
export type Platform = DBPlatformType;
export type AppType = DBAppType;
export type Category = Category;
export type Subcategory = Subcategory; 
export type Tag = Tag;

export type GenerationStatus = 'idle' | 'generating' | 'completed' | 'failed';
export type DeploymentStep = 'configure' | 'generate' | 'preview' | 'deploy';

// ===========================================
// ENHANCED CATEGORY SELECTION
// ===========================================

// Category selection state with full database support
export interface CategorySelection {
  category: Category | null;
  subcategory: Subcategory | null;
  tags: Tag[];
}

// ===========================================
// PLATFORM & APP TYPE INFO
// ===========================================

export interface PlatformInfo {
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  iconColor: string;
  borderColor: string;
  bgColor: string;
  features: string[];
  deployTime: string;
  compatibility: AppType[];
}

export interface AppTypeInfo {
  name: string;
  description: string;
  emoji: string;
  platforms: Platform[];
}

// ===========================================
// GENERATION & DEPLOYMENT
// ===========================================

export interface GeneratedApp {
  id: string;
  chatId: string;
  demoUrl?: string;
  status: GenerationStatus;
  versionId?: string;
  files?: Array<{
    name: string;
    content: string;
  }>;
}

export interface CreateAppState {
  // Step 1: Configuration with enhanced database support
  categorySelection: CategorySelection;
  appType: AppType;
  selectedPlatforms: Platform[];
  
  // Step 2: Generation
  userPrompt: string;
  enhancedPrompt: string;
  isGenerating: boolean;
  
  // Step 3: Preview & Validation
  generatedApp: GeneratedApp | null;
  
  // Step 4: Deployment Preparation
  isValidated: boolean;
  deploymentProvider: 'github' | 'vercel' | null;
  
  // UI State
  currentStep: DeploymentStep;
  errors: Record<string, string>;
  warnings: Record<string, string>;
}

// ===========================================
// APP CREATION DATA (for database)
// ===========================================

export interface AppCreationData {
  title: string;
  description: string;
  short_description?: string;
  creator_id: string;
  category_id: string; // References categories.id
  subcategory_id?: string; // References subcategories.id
  app_type: AppType;
  supported_platforms: Platform[];
  primary_platform: Platform;
  generation_prompt: string;
  v0_chat_id?: string;
  status?: AppStatus;
  tags?: string[]; // Array of tag IDs to be inserted into app_tags
  // Optional fields
  app_code?: string;
  app_bundle_hash?: string;
  preview_images?: string[];
  demo_url?: string;
  nft_contract_address?: string;
  nft_token_id?: number;
  price_eth?: number;
  price_usd?: number;
  version?: string;
}

// ===========================================
// API REQUEST/RESPONSE TYPES
// ===========================================

export interface GenerationRequest {
  prompt: string;
  appType: AppType;
  selectedPlatforms: Platform[];
  categoryId: string;
  subcategoryId?: string;
  tags?: string[];
}

export interface GenerationResponse {
  chatId: string;
  appId: string;
  status: GenerationStatus;
  estimatedTime?: number;
}

export interface ChatStatusResponse {
  status: GenerationStatus;
  demoUrl?: string;
  messages?: number;
  error?: string;
  progress?: {
    step: string;
    percentage: number;
  };
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
}

export interface PlatformCompatibility {
  platform: Platform;
  compatible: boolean;
  reason?: string;
}

// ===========================================
// TAG MANAGEMENT
// ===========================================

export interface TagSearchResult {
  tag_id: string;
  tag_name: string;
  tag_slug: string;
  tag_description: string | null;
  usage_count: number;
  is_verified: boolean;
  color: string;
  popularity_tier: string;
  search_rank: number;
}

export interface SimilarTagResult {
  tag_id: string;
  tag_name: string;
  usage_count: number;
  similarity_score: number;
  is_verified: boolean;
}

export interface CreateTagData {
  name: string;
  description?: string;
  color?: string;
}

// ===========================================
// DEPLOYMENT CONFIGURATION
// ===========================================

export interface DeploymentConfig {
  provider: 'github' | 'vercel' | 'walrus' | 'ipfs' | 'arweave';
  settings: {
    repositoryName?: string;
    customDomain?: string;
    environmentVariables?: Record<string, string>;
    buildSettings?: Record<string, any>;
  };
}

export interface AppAnalytics {
  views: number;
  installs: number;
  shares: number;
  rating: number;
  trending_score: number;
}

// ===========================================
// FORM VALIDATION TYPES
// ===========================================

export interface FormValidationErrors {
  title?: string;
  description?: string;
  category_id?: string;
  subcategory_id?: string;
  app_type?: string;
  supported_platforms?: string;
  primary_platform?: string;
  generation_prompt?: string;
  tags?: string;
}

export interface StepValidation {
  configure: {
    required: ['category_id', 'app_type', 'supported_platforms'];
    optional: ['subcategory_id', 'tags'];
  };
  generate: {
    required: ['generation_prompt'];
    optional: [];
  };
  preview: {
    required: ['generatedApp'];
    optional: [];
  };
  deploy: {
    required: ['isValidated'];
    optional: ['deploymentProvider'];
  };
}

// ===========================================
// HOOK STATE TYPES
// ===========================================

export interface UseAppGenerationState extends CreateAppState {
  // Additional hook-specific state
  lastSaved?: Date;
  hasUnsavedChanges: boolean;
  isDirty: boolean;
}

export interface UseAppGenerationActions {
  // State management
  updateState: (updates: Partial<CreateAppState>) => void;
  resetState: () => void;
  
  // Step navigation
  nextStep: () => void;
  previousStep: () => void;
  goToStep: (step: DeploymentStep) => void;
  
  // Category & tags
  setCategory: (category: Category | null) => void;
  setSubcategory: (subcategory: Subcategory | null) => void;
  addTag: (tag: Tag) => void;
  removeTag: (tagId: string) => void;
  setTags: (tags: Tag[]) => void;
  
  // Validation
  validateCurrentState: () => boolean;
  validateStep: (step: DeploymentStep) => ValidationResult;
  
  // Generation
  startGeneration: () => Promise<boolean>;
  cancelGeneration: () => void;
  retryGeneration: () => Promise<boolean>;
  
  // Draft management
  saveDraft: () => void;
  loadDraft: () => boolean;
  clearDraft: () => void;
  autoSave: () => void;
  
  // Computed properties
  isValid: boolean;
  canProceed: boolean;
  hasErrors: boolean;
  hasWarnings: boolean;
  completionPercentage: number;
}

// ===========================================
// ERROR HANDLING
// ===========================================

export class AppCreationError extends Error {
  constructor(
    message: string,
    public code: string,
    public step: DeploymentStep,
    public field?: string
  ) {
    super(message);
    this.name = 'AppCreationError';
  }
}

export class ValidationError extends Error {
  constructor(
    message: string,
    public field: string,
    public value: any
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class GenerationError extends Error {
  constructor(
    message: string,
    public chatId?: string,
    public appId?: string
  ) {
    super(message);
    this.name = 'GenerationError';
  }
}

// ===========================================
// LEGACY SUPPORT (for backward compatibility)
// ===========================================

// Simple category type for components that haven't been updated yet
export type CategoryString = 'games' | 'social' | 'finance' | 'utilities' | 'productivity' | 'health' | 'news' | 'music' | 'shopping' | 'education' | 'entertainment' | 'art';

// For UI display purposes only (legacy)
export interface CategoryDisplay {
  value: CategoryString;
  name: string;
  description: string;
  icon: string;
  color: string;
  featured?: boolean;
}

// ===========================================
// UTILITY TYPES
// ===========================================

export type PartialBy<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export type RequiredBy<T, K extends keyof T> = T & Required<Pick<T, K>>;
export type PlatformMap<T> = Record<Platform, T>;
export type AppTypeMap<T> = Record<AppType, T>;

// ===========================================
// CONSTANTS & ENUMS
// ===========================================

export const DEPLOYMENT_STEPS: DeploymentStep[] = ['configure', 'generate', 'preview', 'deploy'];

export const GENERATION_STATUSES: GenerationStatus[] = ['idle', 'generating', 'completed', 'failed'];

export const PLATFORM_PRIORITY: Record<Platform, number> = {
  'base-app': 1,
  'farcaster': 2,
  'telegram': 3,
  'pwa': 4,
};

export const APP_TYPE_PLATFORMS: Record<AppType, Platform[]> = {
  'web3-dapp': ['base-app', 'telegram', 'pwa'],
  'social-app': ['farcaster', 'telegram', 'pwa'],
  'utility-app': ['base-app', 'farcaster', 'telegram', 'pwa'],
  'game': ['farcaster', 'telegram', 'pwa'],
  'defi': ['base-app', 'pwa'],
  'nft': ['base-app', 'farcaster'],
  'dao': ['base-app', 'pwa'],
};

// ===========================================
// STATE PERSISTENCE
// ===========================================

export interface PersistedAppState {
  categorySelection: CategorySelection;
  appType: AppType;
  selectedPlatforms: Platform[];
  userPrompt: string;
  currentStep: DeploymentStep;
  timestamp: number;
  version: string; // For migration purposes
}

export const STORAGE_KEYS = {
  DRAFT: 'app-generation-draft',
  PREFERENCES: 'app-generation-preferences',
  RECENT_CATEGORIES: 'app-generation-recent-categories',
  RECENT_TAGS: 'app-generation-recent-tags',
} as const;

// ===========================================
// PREFERENCES & SETTINGS
// ===========================================

export interface UserPreferences {
  defaultPlatforms: Platform[];
  preferredAppTypes: AppType[];
  autoSave: boolean;
  autoSaveInterval: number; // milliseconds
  showAdvancedOptions: boolean;
  enableNotifications: boolean;
  theme: 'light' | 'dark' | 'auto';
}

export interface RecentItem {
  id: string;
  name: string;
  timestamp: number;
  usage_count: number;
}
