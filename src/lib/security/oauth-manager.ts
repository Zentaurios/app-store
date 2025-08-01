/**
 * Secure OAuth Token Manager
 * 
 * This module provides secure OAuth token storage and retrieval
 * with proper encryption and audit logging.
 */

import { createClient } from '@/utils/supabase/server';
import crypto from 'crypto';

interface OAuthTokenData {
  access_token: string;
  refresh_token?: string;
  expires_at?: string;
}

interface TokenStorageOptions {
  provider: 'github' | 'vercel';
  scope?: string;
  expires_in?: number;
}

export class SecureOAuthManager {
  private static readonly REQUIRED_ENV_VARS = [
    'OAUTH_MASTER_KEY'
  ];

  /**
   * Validate environment configuration
   */
  private static validateEnvironment(): void {
    const missing = this.REQUIRED_ENV_VARS.filter(
      key => !process.env[key]
    );

    if (missing.length > 0) {
      throw new Error(
        `Missing required environment variables: ${missing.join(', ')}\n` +
        'Please set OAUTH_MASTER_KEY to a 256-bit random key'
      );
    }

    // Validate master key length
    const masterKey = process.env.OAUTH_MASTER_KEY!;
    if (masterKey.length < 64) {
      throw new Error(
        'OAUTH_MASTER_KEY must be at least 64 characters (256 bits)\n' +
        'Generate with: node -e "console.log(crypto.randomBytes(32).toString(\'hex\'))"'
      );
    }
  }

  /**
   * Securely store OAuth tokens in the database
   */
  static async storeOAuthToken(
    userId: string,
    tokens: OAuthTokenData,
    options: TokenStorageOptions
  ): Promise<string> {
    this.validateEnvironment();

    const supabase = await createClient();

    try {
      // Call the secure storage function
      const { data, error } = await supabase.rpc('store_oauth_token_secure', {
        p_user_id: userId,
        p_provider: options.provider,
        p_access_token: tokens.access_token,
        p_refresh_token: tokens.refresh_token || null,
        p_scope: options.scope || null,
        p_expires_in: options.expires_in || null
      });

      if (error) {
        console.error('Failed to store OAuth token:', error);
        throw new Error(`Token storage failed: ${error.message}`);
      }

      if (!data) {
        throw new Error('Token storage returned no token ID');
      }

      console.log(`✅ OAuth token stored securely for ${options.provider}`);
      return data; // Returns the token_id
    } catch (error) {
      console.error('OAuth token storage error:', error);
      throw error;
    }
  }

  /**
   * Securely retrieve OAuth tokens from the database
   */
  static async getOAuthToken(
    tokenId: string,
    userId?: string
  ): Promise<OAuthTokenData | null> {
    this.validateEnvironment();

    const supabase = await createClient();

    try {
      // Call the secure retrieval function
      const { data, error } = await supabase.rpc('get_oauth_token_secure', {
        p_token_id: tokenId,
        p_user_id: userId || undefined
      });

      if (error) {
        if (error.message.includes('not found') || error.message.includes('access denied')) {
          return null;
        }
        console.error('Failed to retrieve OAuth token:', error);
        throw new Error(`Token retrieval failed: ${error.message}`);
      }

      if (!data || data.length === 0) {
        return null;
      }

      const tokenData = data[0];
      return {
        access_token: tokenData.access_token,
        refresh_token: tokenData.refresh_token || undefined,
        expires_at: tokenData.expires_at || undefined
      };
    } catch (error) {
      console.error('OAuth token retrieval error:', error);
      throw error;
    }
  }

  /**
   * Revoke OAuth token
   */
  static async revokeOAuthToken(
    tokenId: string,
    userId?: string
  ): Promise<boolean> {
    const supabase = await createClient();

    try {
      const { data, error } = await supabase.rpc('revoke_oauth_token_secure', {
        p_token_id: tokenId,
        p_user_id: userId || undefined
      });

      if (error) {
        console.error('Failed to revoke OAuth token:', error);
        return false;
      }

      return data === true;
    } catch (error) {
      console.error('OAuth token revocation error:', error);
      return false;
    }
  }

  /**
   * Get OAuth connection info (non-sensitive data)
   */
  static async getOAuthConnection(
    userId: string,
    provider: 'github' | 'vercel'
  ): Promise<any | null> {
    const supabase = await createClient();

    try {
      const tableName = provider === 'github' ? 'github_connections' : 'vercel_connections';
      
      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') { // Not found
          return null;
        }
        throw error;
      }

      return data;
    } catch (error) {
      console.error(`Failed to get ${provider} connection:`, error);
      return null;
    }
  }

  /**
   * Store OAuth connection metadata (non-sensitive)
   */
  static async storeOAuthConnection(
    userId: string,
    provider: 'github' | 'vercel',
    tokenId: string,
    connectionData: any
  ): Promise<void> {
    const supabase = await createClient();

    try {
      const tableName = provider === 'github' ? 'github_connections' : 'vercel_connections';
      
      const { error } = await supabase
        .from(tableName)
        .upsert({
          user_id: userId,
          token_id: tokenId,
          ...connectionData,
          updated_at: new Date().toISOString()
        });

      if (error) {
        throw error;
      }

      console.log(`✅ ${provider} connection metadata stored`);
    } catch (error) {
      console.error(`Failed to store ${provider} connection:`, error);
      throw error;
    }
  }

  /**
   * Get valid OAuth token for API calls
   */
  static async getValidOAuthToken(
    userId: string,
    provider: 'github' | 'vercel'
  ): Promise<string | null> {
    try {
      // Get connection info
      const connection = await this.getOAuthConnection(userId, provider);
      if (!connection || !connection.token_id) {
        return null;
      }

      // Get decrypted token
      const tokenData = await this.getOAuthToken(connection.token_id, userId);
      if (!tokenData) {
        return null;
      }

      // Check if token is expired
      if (tokenData.expires_at) {
        const expiresAt = new Date(tokenData.expires_at);
        if (expiresAt <= new Date()) {
          console.log(`OAuth token for ${provider} has expired`);
          return null;
        }
      }

      return tokenData.access_token;
    } catch (error) {
      console.error(`Failed to get valid ${provider} token:`, error);
      return null;
    }
  }

  /**
   * Generate secure master key for environment setup
   */
  static generateMasterKey(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Validate existing master key
   */
  static validateMasterKey(key?: string): boolean {
    const masterKey = key || process.env.OAUTH_MASTER_KEY;
    if (!masterKey) return false;
    
    // Must be hex string of at least 64 characters (256 bits)
    return /^[a-f0-9]{64,}$/i.test(masterKey);
  }
}

/**
 * Audit logging utilities
 */
export class SecurityAuditor {
  /**
   * Log security event
   */
  static async logSecurityEvent(
    userId: string,
    action: string,
    resourceType: string,
    details: Record<string, any> = {},
    riskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low'
  ): Promise<void> {
    const supabase = await createClient();

    try {
      const { error } = await supabase
        .from('security_audit_log')
        .insert({
          user_id: userId,
          action,
          resource_type: resourceType,
          details,
          risk_level: riskLevel,
          ip_address: null, // Would be populated from request context
          user_agent: null  // Would be populated from request context
        });

      if (error) {
        console.error('Failed to log security event:', error);
      }
    } catch (error) {
      console.error('Security audit logging failed:', error);
    }
  }

  /**
   * Get user's security audit log
   */
  static async getUserAuditLog(
    userId: string,
    limit = 50
  ): Promise<any[]> {
    const supabase = await createClient();

    try {
      const { data, error } = await supabase
        .from('security_audit_log')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        throw error;
      }

      return data || [];
    } catch (error) {
      console.error('Failed to get audit log:', error);
      return [];
    }
  }
}

/**
 * Environment setup helper
 */
export class SecuritySetup {
  /**
   * Check if OAuth security is properly configured
   */
  static checkConfiguration(): {
    isConfigured: boolean;
    issues: string[];
    recommendations: string[];
  } {
    const issues: string[] = [];
    const recommendations: string[] = [];

    // Check master key
    if (!process.env.OAUTH_MASTER_KEY) {
      issues.push('OAUTH_MASTER_KEY environment variable not set');
      recommendations.push('Generate with: node -e "console.log(crypto.randomBytes(32).toString(\'hex\'))"');
    } else if (!SecureOAuthManager.validateMasterKey()) {
      issues.push('OAUTH_MASTER_KEY is not a valid 256-bit hex string');
      recommendations.push('Use a proper 64-character hex string for the master key');
    }

    // Check Supabase configuration
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      issues.push('Supabase environment variables not configured');
    }

    // Production recommendations
    if (process.env.NODE_ENV === 'production') {
      if (process.env.OAUTH_MASTER_KEY === 'INSECURE_DEFAULT_KEY_CHANGE_IN_PRODUCTION') {
        issues.push('Using default master key in production');
        recommendations.push('Set a unique, secure OAUTH_MASTER_KEY for production');
      }

      recommendations.push('Consider using HashiCorp Vault or AWS KMS for key management');
      recommendations.push('Enable database connection encryption');
      recommendations.push('Set up automated key rotation');
    }

    return {
      isConfigured: issues.length === 0,
      issues,
      recommendations
    };
  }

  /**
   * Generate environment configuration template
   */
  static generateEnvTemplate(): string {
    const masterKey = SecureOAuthManager.generateMasterKey();
    
    return `
# OAuth Security Configuration
# ============================

# CRITICAL: Keep this secret! Never commit to version control
OAUTH_MASTER_KEY=${masterKey}

# Optional: Rotation policy (days)
OAUTH_TOKEN_ROTATION_DAYS=30

# Optional: Maximum token access count before rotation
OAUTH_MAX_ACCESS_COUNT=1000

# Production: Use external key management
# VAULT_ADDR=https://vault.yourcompany.com
# VAULT_TOKEN=your_vault_token
`.trim();
  }
}
