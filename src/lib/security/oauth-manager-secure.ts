/**
 * Enhanced OAuth Manager for Phase 6 Security
 * Manages encrypted OAuth tokens with enterprise security controls
 */

import { createServiceClient } from '@/lib/supabase/service'
import { createClient } from '@/utils/supabase/server'

export interface OAuthTokenData {
  access_token: string
  refresh_token?: string
  token_type: string
  scope?: string
  expires_at?: Date
}

export interface OAuthConnectionStatus {
  connected: boolean
  provider: 'github' | 'vercel'
  username?: string
  scopes?: string[]
  last_sync?: Date
  connection_status?: 'active' | 'expired' | 'revoked'
}

export class SecureOAuthManager {
  private serviceClient: any

  constructor() {
    this.serviceClient = createServiceClient()
  }

  /**
   * Store OAuth tokens securely with AES-256 encryption
   */
  async storeTokens(
    userId: string,
    provider: 'github' | 'vercel',
    tokenData: OAuthTokenData,
    connectionMetadata?: any
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Store encrypted tokens using secure function
      const { data: tokenId, error: tokenError } = await this.serviceClient.rpc('store_oauth_token_secure', {
        p_user_id: userId,
        p_provider: provider,
        p_access_token: tokenData.access_token,
        p_refresh_token: tokenData.refresh_token || null,
        p_token_type: tokenData.token_type,
        p_scope: tokenData.scope || null,
        p_expires_at: tokenData.expires_at?.toISOString() || null
      })

      if (tokenError) {
        console.error('Failed to store OAuth tokens:', tokenError)
        return { success: false, error: tokenError.message }
      }

      // Store connection metadata
      if (connectionMetadata) {
        await this.storeConnectionMetadata(userId, provider, connectionMetadata)
      }

      return { success: true }
    } catch (error) {
      console.error('OAuth token storage error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Retrieve OAuth tokens securely with access tracking
   */
  async getTokens(
    userId: string,
    provider: 'github' | 'vercel'
  ): Promise<{ tokens?: OAuthTokenData; error?: string }> {
    try {
      const { data, error } = await this.serviceClient.rpc('get_oauth_token_secure', {
        p_user_id: userId,
        p_provider: provider
      })

      if (error) {
        console.error('Failed to retrieve OAuth tokens:', error)
        return { error: error.message }
      }

      if (!data || data.length === 0) {
        return { error: 'No tokens found' }
      }

      const tokenRow = data[0]
      return {
        tokens: {
          access_token: tokenRow.access_token,
          refresh_token: tokenRow.refresh_token,
          token_type: tokenRow.token_type,
          scope: tokenRow.scope,
          expires_at: tokenRow.expires_at ? new Date(tokenRow.expires_at) : undefined
        }
      }
    } catch (error) {
      console.error('OAuth token retrieval error:', error)
      return { error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Revoke OAuth tokens and connection
   */
  async revokeTokens(
    userId: string,
    provider: 'github' | 'vercel'
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Revoke encrypted tokens
      const { data: revoked, error: revokeError } = await this.serviceClient.rpc('revoke_oauth_token_secure', {
        p_user_id: userId,
        p_provider: provider
      })

      if (revokeError) {
        return { success: false, error: revokeError.message }
      }

      // Update connection status
      const connectionTable = provider === 'github' ? 'github_connections' : 'vercel_connections'
      await this.serviceClient
        .from(connectionTable)
        .update({ 
          connection_status: 'revoked',
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId)

      return { success: true }
    } catch (error) {
      console.error('OAuth token revocation error:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Store OAuth connection metadata (non-sensitive data)
   */
  private async storeConnectionMetadata(
    userId: string,
    provider: 'github' | 'vercel',
    metadata: any
  ): Promise<void> {
    try {
      if (provider === 'github') {
        await this.serviceClient
          .from('github_connections')
          .upsert({
            user_id: userId,
            github_user_id: metadata.id,
            username: metadata.login,
            display_name: metadata.name,
            avatar_url: metadata.avatar_url,
            scopes: metadata.scopes || ['repo', 'user:email', 'read:user'],
            connection_status: 'active',
            connected_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
      } else if (provider === 'vercel') {
        await this.serviceClient
          .from('vercel_connections')
          .upsert({
            user_id: userId,
            vercel_user_id: metadata.user.id,
            username: metadata.user.username,
            display_name: metadata.user.name,
            avatar_url: metadata.user.avatar,
            team_id: metadata.team?.id,
            team_name: metadata.team?.name,
            scopes: metadata.scopes || ['user:read', 'project:read', 'project:write', 'deployment:read', 'deployment:write'],
            connection_status: 'active',
            connected_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
      }
    } catch (error) {
      console.warn('Failed to store connection metadata:', error)
      // Don't throw - token storage succeeded
    }
  }

  /**
   * Get OAuth connection status
   */
  async getConnectionStatus(
    userId: string,
    provider: 'github' | 'vercel'
  ): Promise<OAuthConnectionStatus> {
    try {
      const supabase = await createClient()
      const connectionTable = provider === 'github' ? 'github_connections' : 'vercel_connections'

      const { data, error } = await supabase
        .from(connectionTable)
        .select('*')
        .eq('user_id', userId)
        .single()

      if (error || !data) {
        return { connected: false, provider }
      }

      return {
        connected: data.connection_status === 'active',
        provider,
        username: data.username,
        scopes: data.scopes,
        last_sync: data.last_sync ? new Date(data.last_sync) : undefined,
        connection_status: data.connection_status
      }
    } catch (error) {
      console.error('Failed to get connection status:', error)
      return { connected: false, provider }
    }
  }

  /**
   * List all OAuth connections for a user
   */
  async getUserConnections(userId: string): Promise<OAuthConnectionStatus[]> {
    const connections = await Promise.all([
      this.getConnectionStatus(userId, 'github'),
      this.getConnectionStatus(userId, 'vercel')
    ])

    return connections
  }

  /**
   * Check if tokens need rotation
   */
  async checkTokenRotationStatus(
    userId: string,
    provider: 'github' | 'vercel'
  ): Promise<{ needsRotation: boolean; rotationRequiredAt?: Date; accessCount?: number }> {
    try {
      const { data, error } = await this.serviceClient
        .from('oauth_tokens_secure')
        .select('rotation_required_at, access_count, max_access_count')
        .eq('user_id', userId)
        .eq('provider', provider)
        .single()

      if (error || !data) {
        return { needsRotation: false }
      }

      const needsRotation = 
        new Date(data.rotation_required_at) < new Date() ||
        data.access_count >= data.max_access_count

      return {
        needsRotation,
        rotationRequiredAt: new Date(data.rotation_required_at),
        accessCount: data.access_count
      }
    } catch (error) {
      console.error('Failed to check token rotation status:', error)
      return { needsRotation: false }
    }
  }

  /**
   * Run security maintenance (cleanup expired states, etc.)
   */
  async runSecurityMaintenance(): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await this.serviceClient.rpc('run_security_maintenance')
      
      if (error) {
        return { success: false, error: error.message }
      }

      return { success: true }
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Maintenance failed' 
      }
    }
  }
}

// Singleton instance
let oauthManager: SecureOAuthManager | null = null

export function getOAuthManager(): SecureOAuthManager {
  if (!oauthManager) {
    oauthManager = new SecureOAuthManager()
  }
  return oauthManager
}

// Helper functions for server actions
export async function storeOAuthTokens(
  userId: string,
  provider: 'github' | 'vercel',
  tokenData: OAuthTokenData,
  connectionMetadata?: any
) {
  const manager = getOAuthManager()
  return manager.storeTokens(userId, provider, tokenData, connectionMetadata)
}

export async function getOAuthTokens(
  userId: string,
  provider: 'github' | 'vercel'
) {
  const manager = getOAuthManager()
  return manager.getTokens(userId, provider)
}

export async function revokeOAuthTokens(
  userId: string,
  provider: 'github' | 'vercel'
) {
  const manager = getOAuthManager()
  return manager.revokeTokens(userId, provider)
}

export async function getOAuthConnectionStatus(
  userId: string,
  provider: 'github' | 'vercel'
) {
  const manager = getOAuthManager()
  return manager.getConnectionStatus(userId, provider)
}
