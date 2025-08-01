// Enhanced types for cookie management and security settings
export interface CookiePreferences {
  necessary: boolean;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
  personalization: boolean;
}

export interface CookieConsentData {
  id: string;
  user_id: string;
  preferences: CookiePreferences;
  consent_version: string;
  consent_date: string;
  last_updated: string;
  ip_address?: string;
  user_agent?: string;
  consent_method: 'banner' | 'settings' | 'api' | 'import';
  created_at: string;
  updated_at: string;
}

export interface SecuritySettings {
  id: string;
  user_id: string;
  
  // Two-Factor Authentication
  two_fa_enabled: boolean;
  two_fa_secret?: string;
  two_fa_backup_codes?: string[];
  two_fa_last_used?: string;
  
  // Session Management
  session_timeout_minutes: number;
  max_concurrent_sessions: number;
  remember_me_enabled: boolean;
  auto_logout_enabled: boolean;
  
  // Privacy Controls
  data_retention_days: number;
  data_sharing_enabled: boolean;
  analytics_opt_in: boolean;
  marketing_opt_in: boolean;
  
  // Security Notifications
  security_notifications: boolean;
  login_notifications: boolean;
  suspicious_activity_notifications: boolean;
  
  // Wallet Security
  wallet_connection_timeout_minutes: number;
  require_wallet_confirmation: boolean;
  wallet_transaction_notifications: boolean;
  
  // Privacy Level
  privacy_level: 'strict' | 'balanced' | 'convenience';
  
  // Security Metadata
  security_score: number;
  last_security_review: string;
  
  // Timestamps
  created_at: string;
  updated_at: string;
}

export interface UserActivityLog {
  id: string;
  user_id?: string;
  activity_type: 
    | 'cookie_preferences_updated'
    | 'security_settings_updated'
    | 'login_success'
    | 'login_failed'
    | 'logout'
    | 'password_changed'
    | 'two_fa_enabled'
    | 'two_fa_disabled'
    | 'wallet_connected'
    | 'wallet_disconnected'
    | 'suspicious_activity'
    | 'data_export_requested'
    | 'data_deletion_requested'
    | 'consent_given'
    | 'consent_withdrawn';
  details?: Record<string, any>;
  resource_type?: string;
  resource_id?: string;
  ip_address: string;
  user_agent?: string;
  session_id?: string;
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  country_code?: string;
  city?: string;
  created_at: string;
}

export interface SecurityConflict {
  id: string;
  user_id: string;
  conflict_type: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  resolution_status: 'pending' | 'resolved' | 'ignored' | 'auto_resolved';
  resolution_action?: string;
  resolved_at?: string;
  detected_at: string;
  last_notified?: string;
  created_at: string;
}

export interface DataExportRequest {
  id: string;
  user_id: string;
  export_type: 'full_profile' | 'cookie_preferences' | 'security_settings' | 'activity_log' | 'app_data';
  format: 'json' | 'csv' | 'xml';
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'expired';
  file_path?: string;
  file_size?: number;
  expires_at: string;
  ip_address: string;
  user_agent?: string;
  requested_at: string;
  processed_at?: string;
  downloaded_at?: string;
}

export interface ComplianceAudit {
  id: string;
  audit_type: 'gdpr_compliance' | 'ccpa_compliance' | 'cookie_audit' | 'security_audit' | 'data_retention_audit';
  user_id?: string;
  table_name?: string;
  compliance_status: 'compliant' | 'non_compliant' | 'warning' | 'under_review';
  findings?: Record<string, any>;
  recommendations?: Record<string, any>;
  auditor_id?: string;
  audit_date: string;
  created_at: string;
}

// Cookie category information
export interface CookieInfo {
  name: string;
  purpose: string;
  duration: string;
  provider: string;
  category: keyof CookiePreferences;
}

export interface CookieCategory {
  name: string;
  description: string;
  required: boolean;
  cookies: CookieInfo[];
}

// Form types for settings updates
export interface CookiePreferencesUpdateRequest {
  preferences: CookiePreferences;
  consent_method?: 'banner' | 'settings' | 'api' | 'import';
}

export interface SecuritySettingsUpdateRequest {
  two_fa_enabled?: boolean;
  session_timeout_minutes?: number;
  max_concurrent_sessions?: number;
  remember_me_enabled?: boolean;
  auto_logout_enabled?: boolean;
  data_retention_days?: number;
  data_sharing_enabled?: boolean;
  analytics_opt_in?: boolean;
  marketing_opt_in?: boolean;
  security_notifications?: boolean;
  login_notifications?: boolean;
  suspicious_activity_notifications?: boolean;
  wallet_connection_timeout_minutes?: number;
  require_wallet_confirmation?: boolean;
  wallet_transaction_notifications?: boolean;
  privacy_level?: 'strict' | 'balanced' | 'convenience';
}

// Conflict detection result
export interface ConflictDetectionResult {
  conflict_type: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  suggested_action?: string;
}

// Settings dashboard state
export interface SettingsState {
  cookiePreferences: CookieConsentData | null;
  securitySettings: SecuritySettings | null;
  conflicts: SecurityConflict[];
  activityLog: UserActivityLog[];
  exportRequests: DataExportRequest[];
  isLoading: boolean;
  error: string | null;
}

// API response types
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

export interface CookieManagementResponse {
  preferences: CookieConsentData;
  conflicts: ConflictDetectionResult[];
  securityScore: number;
}

// Enhanced Database types update
import { Database } from './database';

export interface EnhancedDatabase extends Database {
  public: Database['public'] & {
    Tables: Database['public']['Tables'] & {
      cookie_preferences: {
        Row: CookieConsentData;
        Insert: Omit<CookieConsentData, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<CookieConsentData, 'id' | 'user_id' | 'created_at'>>;
      };
      security_settings: {
        Row: SecuritySettings;
        Insert: Omit<SecuritySettings, 'id' | 'created_at' | 'updated_at' | 'security_score'>;
        Update: Partial<Omit<SecuritySettings, 'id' | 'user_id' | 'created_at'>>;
      };
      user_activity_log: {
        Row: UserActivityLog;
        Insert: Omit<UserActivityLog, 'id' | 'created_at'>;
        Update: never; // Activity logs should not be updated
      };
      security_conflicts: {
        Row: SecurityConflict;
        Insert: Omit<SecurityConflict, 'id' | 'created_at'>;
        Update: Partial<Pick<SecurityConflict, 'resolution_status' | 'resolution_action' | 'resolved_at'>>;
      };
      data_export_requests: {
        Row: DataExportRequest;
        Insert: Omit<DataExportRequest, 'id' | 'requested_at'>;
        Update: Partial<Pick<DataExportRequest, 'status' | 'file_path' | 'file_size' | 'processed_at' | 'downloaded_at'>>;
      };
      compliance_audit: {
        Row: ComplianceAudit;
        Insert: Omit<ComplianceAudit, 'id' | 'created_at'>;
        Update: Partial<Pick<ComplianceAudit, 'compliance_status' | 'findings' | 'recommendations'>>;
      };
    };
  };
}

// Utility type guards
export const isCookiePreferences = (obj: any): obj is CookiePreferences => {
  return obj && 
    typeof obj.necessary === 'boolean' &&
    typeof obj.functional === 'boolean' &&
    typeof obj.analytics === 'boolean' &&
    typeof obj.marketing === 'boolean' &&
    typeof obj.personalization === 'boolean';
};

export const isSecuritySettings = (obj: any): obj is SecuritySettings => {
  return obj && 
    typeof obj.two_fa_enabled === 'boolean' &&
    typeof obj.session_timeout_minutes === 'number' &&
    typeof obj.privacy_level === 'string' &&
    ['strict', 'balanced', 'convenience'].includes(obj.privacy_level);
};

// Validation schemas
export const validateCookiePreferences = (preferences: any): CookiePreferences => {
  if (!isCookiePreferences(preferences)) {
    throw new Error('Invalid cookie preferences format');
  }
  
  // Necessary cookies must always be true
  if (!preferences.necessary) {
    throw new Error('Necessary cookies cannot be disabled');
  }
  
  return preferences;
};

export const validateSecuritySettings = (settings: any): Partial<SecuritySettings> => {
  const validated: Partial<SecuritySettings> = {};
  
  if (settings.session_timeout_minutes !== undefined) {
    if (typeof settings.session_timeout_minutes !== 'number' || 
        settings.session_timeout_minutes < 5 || 
        settings.session_timeout_minutes > 43200) {
      throw new Error('Session timeout must be between 5 minutes and 30 days');
    }
    validated.session_timeout_minutes = settings.session_timeout_minutes;
  }
  
  if (settings.max_concurrent_sessions !== undefined) {
    if (typeof settings.max_concurrent_sessions !== 'number' || 
        settings.max_concurrent_sessions < 1 || 
        settings.max_concurrent_sessions > 20) {
      throw new Error('Max concurrent sessions must be between 1 and 20');
    }
    validated.max_concurrent_sessions = settings.max_concurrent_sessions;
  }
  
  if (settings.data_retention_days !== undefined) {
    if (typeof settings.data_retention_days !== 'number' || 
        settings.data_retention_days < 30 || 
        settings.data_retention_days > 2555) {
      throw new Error('Data retention must be between 30 days and 7 years');
    }
    validated.data_retention_days = settings.data_retention_days;
  }
  
  if (settings.privacy_level !== undefined) {
    if (!['strict', 'balanced', 'convenience'].includes(settings.privacy_level)) {
      throw new Error('Privacy level must be strict, balanced, or convenience');
    }
    validated.privacy_level = settings.privacy_level;
  }
  
  // Copy other boolean fields if they exist
  const booleanFields = [
    'two_fa_enabled', 'remember_me_enabled', 'auto_logout_enabled',
    'data_sharing_enabled', 'analytics_opt_in', 'marketing_opt_in',
    'security_notifications', 'login_notifications', 'suspicious_activity_notifications',
    'require_wallet_confirmation', 'wallet_transaction_notifications'
  ];
  
  booleanFields.forEach(field => {
    if (settings[field] !== undefined && typeof settings[field] === 'boolean') {
      (validated as any)[field] = settings[field];
    }
  });
  
  return validated;
};

// Constants for default values
export const DEFAULT_COOKIE_PREFERENCES: CookiePreferences = {
  necessary: true,
  functional: false,
  analytics: false,
  marketing: false,
  personalization: false
};

export const DEFAULT_SECURITY_SETTINGS: Partial<SecuritySettings> = {
  two_fa_enabled: false,
  session_timeout_minutes: 480, // 8 hours
  max_concurrent_sessions: 5,
  remember_me_enabled: true,
  auto_logout_enabled: false,
  data_retention_days: 365,
  data_sharing_enabled: false,
  analytics_opt_in: false,
  marketing_opt_in: false,
  security_notifications: true,
  login_notifications: true,
  suspicious_activity_notifications: true,
  wallet_connection_timeout_minutes: 60,
  require_wallet_confirmation: true,
  wallet_transaction_notifications: true,
  privacy_level: 'balanced' as const
};

// Cookie categories configuration
export const COOKIE_CATEGORIES: Record<string, CookieCategory> = {
  necessary: {
    name: 'Strictly Necessary',
    description: 'These cookies are essential for the website to function properly and cannot be disabled.',
    required: true,
    cookies: [
      {
        name: 'auth_token',
        purpose: 'Maintains user authentication session with Base Wallet',
        duration: '30 days',
        provider: 'Base App Store',
        category: 'necessary'
      },
      {
        name: 'csrf_token',
        purpose: 'Prevents cross-site request forgery attacks',
        duration: 'Session',
        provider: 'Base App Store',
        category: 'necessary'
      },
      {
        name: 'cookie_consent',
        purpose: 'Stores your cookie preferences',
        duration: '1 year',
        provider: 'Base App Store',
        category: 'necessary'
      },
      {
        name: 'session_id',
        purpose: 'Maintains secure user session state',
        duration: 'Session',
        provider: 'Base App Store',
        category: 'necessary'
      }
    ]
  },
  functional: {
    name: 'Functional',
    description: 'These cookies enable enhanced functionality and personalization features.',
    required: false,
    cookies: [
      {
        name: 'theme_preference',
        purpose: 'Remembers your dark/light mode preference',
        duration: '1 year',
        provider: 'Base App Store',
        category: 'functional'
      },
      {
        name: 'language_preference',
        purpose: 'Stores your preferred language setting',
        duration: '1 year',
        provider: 'Base App Store',
        category: 'functional'
      },
      {
        name: 'wallet_connection',
        purpose: 'Remembers your preferred wallet connection method',
        duration: '7 days',
        provider: 'Base Wallet SDK',
        category: 'functional'
      },
      {
        name: 'dashboard_layout',
        purpose: 'Saves your preferred dashboard layout and settings',
        duration: '90 days',
        provider: 'Base App Store',
        category: 'functional'
      }
    ]
  },
  analytics: {
    name: 'Analytics & Performance',
    description: 'These cookies help us understand how visitors interact with our website.',
    required: false,
    cookies: [
      {
        name: '_ga',
        purpose: 'Tracks user interactions for analytics',
        duration: '2 years',
        provider: 'Google Analytics',
        category: 'analytics'
      },
      {
        name: '_gid',
        purpose: 'Distinguishes users for analytics',
        duration: '24 hours',
        provider: 'Google Analytics',
        category: 'analytics'
      },
      {
        name: 'performance_metrics',
        purpose: 'Measures app performance and load times',
        duration: '30 days',
        provider: 'Base App Store',
        category: 'analytics'
      },
      {
        name: 'usage_analytics',
        purpose: 'Tracks feature usage and user flows',
        duration: '90 days',
        provider: 'Base App Store',
        category: 'analytics'
      }
    ]
  },
  marketing: {
    name: 'Marketing & Advertising',
    description: 'These cookies are used to deliver relevant advertisements and measure campaign effectiveness.',
    required: false,
    cookies: [
      {
        name: '_fbp',
        purpose: 'Tracks conversions from Facebook ads',
        duration: '90 days',
        provider: 'Meta Pixel',
        category: 'marketing'
      },
      {
        name: 'google_ads',
        purpose: 'Enables remarketing and ad personalization',
        duration: '30 days',
        provider: 'Google Ads',
        category: 'marketing'
      },
      {
        name: 'twitter_ads',
        purpose: 'Tracks engagement from Twitter/X campaigns',
        duration: '30 days',
        provider: 'Twitter Ads',
        category: 'marketing'
      }
    ]
  },
  personalization: {
    name: 'Personalization',
    description: 'These cookies help us provide personalized content and recommendations.',
    required: false,
    cookies: [
      {
        name: 'user_preferences',
        purpose: 'Stores personalized app settings and preferences',
        duration: '1 year',
        provider: 'Base App Store',
        category: 'personalization'
      },
      {
        name: 'recommended_apps',
        purpose: 'Powers personalized app recommendations',
        duration: '90 days',
        provider: 'Base Recommendation Engine',
        category: 'personalization'
      },
      {
        name: 'ai_model_preferences',
        purpose: 'Remembers your preferred AI models and settings',
        duration: '180 days',
        provider: 'Base AI Engine',
        category: 'personalization'
      }
    ]
  }
};

// Privacy level configurations
export const PRIVACY_LEVEL_CONFIGS = {
  strict: {
    name: 'Strict Privacy',
    description: 'Maximum privacy protection with minimal data collection',
    defaultSettings: {
      remember_me_enabled: false,
      data_sharing_enabled: false,
      analytics_opt_in: false,
      marketing_opt_in: false,
      session_timeout_minutes: 60,
      max_concurrent_sessions: 1
    },
    defaultCookies: {
      necessary: true,
      functional: false,
      analytics: false,
      marketing: false,
      personalization: false
    }
  },
  balanced: {
    name: 'Balanced',
    description: 'Good balance between privacy and functionality',
    defaultSettings: {
      remember_me_enabled: true,
      data_sharing_enabled: false,
      analytics_opt_in: false,
      marketing_opt_in: false,
      session_timeout_minutes: 480,
      max_concurrent_sessions: 3
    },
    defaultCookies: {
      necessary: true,
      functional: true,
      analytics: false,
      marketing: false,
      personalization: false
    }
  },
  convenience: {
    name: 'Convenience',
    description: 'Enhanced functionality with personalized experience',
    defaultSettings: {
      remember_me_enabled: true,
      data_sharing_enabled: false,
      analytics_opt_in: true,
      marketing_opt_in: false,
      session_timeout_minutes: 1440,
      max_concurrent_sessions: 5
    },
    defaultCookies: {
      necessary: true,
      functional: true,
      analytics: true,
      marketing: false,
      personalization: true
    }
  }
};

export type PrivacyLevel = keyof typeof PRIVACY_LEVEL_CONFIGS;