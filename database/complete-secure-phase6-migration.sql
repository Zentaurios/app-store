-- ===========================================
-- COMPLETE SECURE PHASE 6 MIGRATION
-- Enterprise-grade OAuth Security Implementation
-- ===========================================
-- This migration implements the missing critical security infrastructure
-- with proper encryption, audit logging, and access controls

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ===========================================
-- 1. SECURITY AUDIT LOGGING
-- ===========================================

CREATE TABLE IF NOT EXISTS security_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL CHECK (action IN (
        'token_stored', 'token_accessed', 'token_rotated', 'token_revoked',
        'oauth_connect', 'oauth_disconnect', 'suspicious_activity',
        'encryption_key_rotated', 'data_export', 'admin_access',
        'direct_token_access_blocked', 'policy_violation'
    )),
    resource_type TEXT NOT NULL,
    resource_id UUID,
    
    -- Security context
    ip_address INET,
    user_agent TEXT,
    session_id TEXT,
    request_id TEXT,
    
    -- Audit details
    details JSONB DEFAULT '{}',
    risk_level TEXT DEFAULT 'low' CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
    
    -- Immutable timestamp
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Data retention (7 years for compliance)
    retention_until TIMESTAMPTZ DEFAULT NOW() + INTERVAL '7 years'
);

-- Audit log security (immutable)
ALTER TABLE security_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "audit_log_read_own" ON security_audit_log
    FOR SELECT USING (
        user_id = auth.uid() OR 
        auth.jwt() ->> 'role' = 'admin' OR
        auth.jwt() ->> 'role' = 'security_auditor'
    );

-- No update/delete policies (immutable audit log)
CREATE POLICY "audit_log_insert_system" ON security_audit_log
    FOR INSERT WITH CHECK (true); -- System can always insert

-- Immutable audit log triggers
CREATE OR REPLACE FUNCTION prevent_audit_log_modifications()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Audit log records are immutable';
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER prevent_audit_log_updates
    BEFORE UPDATE OR DELETE ON security_audit_log
    FOR EACH ROW
    EXECUTE FUNCTION prevent_audit_log_modifications();

-- ===========================================
-- 2. ENCRYPTED OAUTH TOKEN STORAGE
-- ===========================================

CREATE TABLE IF NOT EXISTS oauth_tokens_secure (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK (provider IN ('github', 'vercel')),
    
    -- Encrypted token data (AES-256-CBC)
    encrypted_access_token BYTEA NOT NULL,
    encrypted_refresh_token BYTEA,
    token_type TEXT DEFAULT 'bearer',
    scope TEXT,
    
    -- Encryption metadata
    encryption_key_id TEXT NOT NULL DEFAULT 'default',
    encryption_iv BYTEA NOT NULL,
    encryption_algorithm TEXT DEFAULT 'aes-256-cbc',
    
    -- Token metadata
    expires_at TIMESTAMPTZ,
    issued_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Security tracking
    access_count INTEGER DEFAULT 0,
    last_accessed TIMESTAMPTZ,
    max_access_count INTEGER DEFAULT 1000,
    
    -- Rotation policy
    rotation_required_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '30 days',
    last_rotated TIMESTAMPTZ DEFAULT NOW(),
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Unique constraint per user per provider
    UNIQUE(user_id, provider)
);

-- Enable RLS on oauth tokens
ALTER TABLE oauth_tokens_secure ENABLE ROW LEVEL SECURITY;

-- NO direct access policy (must use secure functions)
CREATE POLICY "oauth_tokens_no_direct_access" ON oauth_tokens_secure
    FOR ALL USING (false);

-- ===========================================
-- 3. OAUTH STATE MANAGEMENT
-- ===========================================

CREATE TABLE IF NOT EXISTS oauth_states (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK (provider IN ('github', 'vercel')),
    state TEXT NOT NULL UNIQUE,
    
    -- CSRF protection
    created_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '10 minutes',
    used_at TIMESTAMPTZ,
    
    -- Security context
    ip_address INET,
    user_agent TEXT,
    
    -- Cleanup tracking
    cleanup_after TIMESTAMPTZ DEFAULT NOW() + INTERVAL '1 hour'
);

-- Enable RLS on oauth states
ALTER TABLE oauth_states ENABLE ROW LEVEL SECURITY;

CREATE POLICY "oauth_states_user_access" ON oauth_states
    FOR ALL USING (user_id = auth.uid());

-- Auto-cleanup expired states
CREATE OR REPLACE FUNCTION cleanup_expired_oauth_states()
RETURNS VOID AS $$
BEGIN
    DELETE FROM oauth_states 
    WHERE cleanup_after < NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===========================================
-- 4. OAUTH CONNECTION METADATA
-- ===========================================

CREATE TABLE IF NOT EXISTS github_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- GitHub user info (public metadata only)
    github_user_id INTEGER NOT NULL,
    username TEXT NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    
    -- Connection status
    connected_at TIMESTAMPTZ DEFAULT NOW(),
    last_sync TIMESTAMPTZ DEFAULT NOW(),
    connection_status TEXT DEFAULT 'active' CHECK (connection_status IN ('active', 'expired', 'revoked')),
    
    -- Metadata only (NO TOKENS HERE)
    scopes TEXT[] DEFAULT ARRAY['repo', 'user:email', 'read:user'],
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_id),
    UNIQUE(github_user_id)
);

CREATE TABLE IF NOT EXISTS vercel_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Vercel user info (public metadata only)
    vercel_user_id TEXT NOT NULL,
    username TEXT NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    
    -- Team/organization info
    team_id TEXT,
    team_name TEXT,
    
    -- Connection status
    connected_at TIMESTAMPTZ DEFAULT NOW(),
    last_sync TIMESTAMPTZ DEFAULT NOW(),
    connection_status TEXT DEFAULT 'active' CHECK (connection_status IN ('active', 'expired', 'revoked')),
    
    -- Metadata only (NO TOKENS HERE)
    scopes TEXT[] DEFAULT ARRAY['user:read', 'project:read', 'project:write', 'deployment:read', 'deployment:write'],
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_id),
    UNIQUE(vercel_user_id)
);

-- Enable RLS on connection tables
ALTER TABLE github_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE vercel_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "github_connections_user_access" ON github_connections
    FOR ALL USING (user_id = auth.uid());

CREATE POLICY "vercel_connections_user_access" ON vercel_connections
    FOR ALL USING (user_id = auth.uid());

-- ===========================================
-- 5. DEPLOYMENT TRACKING
-- ===========================================

CREATE TABLE IF NOT EXISTS app_deployments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- App identification
    app_name TEXT NOT NULL,
    app_description TEXT,
    platform_type TEXT NOT NULL CHECK (platform_type IN (
        'web_app', 'telegram_mini_app', 'farcaster_frame', 'pwa'
    )),
    
    -- Repository info
    github_repo_url TEXT,
    github_repo_name TEXT,
    
    -- Vercel deployment info
    vercel_project_id TEXT,
    vercel_deployment_url TEXT,
    vercel_deployment_id TEXT,
    
    -- Deployment status
    deployment_status TEXT DEFAULT 'pending' CHECK (deployment_status IN (
        'pending', 'building', 'ready', 'error', 'cancelled'
    )),
    
    -- Build information
    build_command TEXT,
    output_directory TEXT,
    environment_variables JSONB DEFAULT '{}',
    
    -- AI generation tracking
    generation_session_id UUID,
    ai_model TEXT,
    generation_prompt TEXT,
    
    -- Performance metrics
    build_time_seconds INTEGER,
    bundle_size_mb NUMERIC(10,2),
    
    -- Timestamps
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on deployments
ALTER TABLE app_deployments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "app_deployments_user_access" ON app_deployments
    FOR ALL USING (user_id = auth.uid());

-- ===========================================
-- 6. AI GENERATION SESSION TRACKING
-- ===========================================

CREATE TABLE IF NOT EXISTS app_generation_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Generation request
    prompt TEXT NOT NULL,
    enhanced_prompt TEXT,
    platform_targets TEXT[] NOT NULL,
    
    -- AI model info
    ai_model TEXT DEFAULT 'v0',
    model_version TEXT,
    
    -- Generation status
    status TEXT DEFAULT 'pending' CHECK (status IN (
        'pending', 'generating', 'completed', 'failed', 'cancelled'
    )),
    
    -- Results
    generated_code JSONB,
    file_structure JSONB,
    dependencies JSONB,
    
    -- Performance tracking
    generation_time_seconds INTEGER,
    tokens_used INTEGER,
    
    -- Error handling
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    
    -- Timestamps
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on generation sessions
ALTER TABLE app_generation_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "generation_sessions_user_access" ON app_generation_sessions
    FOR ALL USING (user_id = auth.uid());

-- ===========================================
-- 7. DEPLOYMENT AUDIT LOGS
-- ===========================================

CREATE TABLE IF NOT EXISTS deployment_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deployment_id UUID REFERENCES app_deployments(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    
    -- Log entry
    log_level TEXT NOT NULL CHECK (log_level IN ('debug', 'info', 'warn', 'error')),
    message TEXT NOT NULL,
    details JSONB DEFAULT '{}',
    
    -- Context
    step TEXT, -- e.g., 'github_repo_creation', 'vercel_deployment', 'domain_setup'
    provider TEXT, -- e.g., 'github', 'vercel', 'system'
    
    -- Timestamp
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on deployment logs
ALTER TABLE deployment_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "deployment_logs_user_access" ON deployment_logs
    FOR SELECT USING (user_id = auth.uid());

-- ===========================================
-- 8. SECURE TOKEN ACCESS FUNCTIONS
-- ===========================================

-- Function to safely store OAuth tokens
CREATE OR REPLACE FUNCTION store_oauth_token_secure(
    p_user_id UUID,
    p_provider TEXT,
    p_access_token TEXT,
    p_refresh_token TEXT DEFAULT NULL,
    p_token_type TEXT DEFAULT 'bearer',
    p_scope TEXT DEFAULT NULL,
    p_expires_at TIMESTAMPTZ DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    v_encryption_key BYTEA;
    v_iv BYTEA;
    v_encrypted_access_token BYTEA;
    v_encrypted_refresh_token BYTEA;
    v_token_id UUID;
BEGIN
    -- Get encryption key from environment
    v_encryption_key := decode(current_setting('app.oauth_master_key', true), 'hex');
    
    -- Generate random IV for each encryption
    v_iv := gen_random_bytes(16);
    
    -- Encrypt access token
    v_encrypted_access_token := encrypt_iv(
        convert_to(p_access_token, 'UTF8'),
        v_encryption_key,
        v_iv,
        'aes-cbc'
    );
    
    -- Encrypt refresh token if provided
    IF p_refresh_token IS NOT NULL THEN
        v_encrypted_refresh_token := encrypt_iv(
            convert_to(p_refresh_token, 'UTF8'),
            v_encryption_key,
            v_iv,
            'aes-cbc'
        );
    END IF;
    
    -- Insert or update token
    INSERT INTO oauth_tokens_secure (
        user_id, provider, encrypted_access_token, encrypted_refresh_token,
        token_type, scope, expires_at, encryption_iv
    ) VALUES (
        p_user_id, p_provider, v_encrypted_access_token, v_encrypted_refresh_token,
        p_token_type, p_scope, p_expires_at, v_iv
    )
    ON CONFLICT (user_id, provider) DO UPDATE SET
        encrypted_access_token = EXCLUDED.encrypted_access_token,
        encrypted_refresh_token = EXCLUDED.encrypted_refresh_token,
        token_type = EXCLUDED.token_type,
        scope = EXCLUDED.scope,
        expires_at = EXCLUDED.expires_at,
        encryption_iv = EXCLUDED.encryption_iv,
        access_count = 0,
        last_rotated = NOW(),
        updated_at = NOW()
    RETURNING id INTO v_token_id;
    
    -- Log the token storage
    INSERT INTO security_audit_log (
        user_id, action, resource_type, resource_id, details, risk_level
    ) VALUES (
        p_user_id, 'token_stored', 'oauth_token', v_token_id,
        jsonb_build_object('provider', p_provider, 'scope', p_scope),
        'medium'
    );
    
    RETURN v_token_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to safely retrieve OAuth tokens
CREATE OR REPLACE FUNCTION get_oauth_token_secure(
    p_user_id UUID,
    p_provider TEXT
)
RETURNS TABLE(
    access_token TEXT,
    refresh_token TEXT,
    token_type TEXT,
    scope TEXT,
    expires_at TIMESTAMPTZ,
    access_count INTEGER
) AS $$
DECLARE
    v_encryption_key BYTEA;
    v_record RECORD;
BEGIN
    -- Get encryption key from environment
    v_encryption_key := decode(current_setting('app.oauth_master_key', true), 'hex');
    
    -- Get encrypted token data
    SELECT * INTO v_record
    FROM oauth_tokens_secure
    WHERE oauth_tokens_secure.user_id = p_user_id 
    AND oauth_tokens_secure.provider = p_provider;
    
    IF NOT FOUND THEN
        RETURN;
    END IF;
    
    -- Check access limits
    IF v_record.access_count >= v_record.max_access_count THEN
        -- Log policy violation
        INSERT INTO security_audit_log (
            user_id, action, resource_type, resource_id, details, risk_level
        ) VALUES (
            p_user_id, 'policy_violation', 'oauth_token', v_record.id,
            jsonb_build_object('reason', 'access_limit_exceeded', 'provider', p_provider),
            'high'
        );
        
        RAISE EXCEPTION 'Token access limit exceeded';
    END IF;
    
    -- Check if token needs rotation
    IF v_record.rotation_required_at < NOW() THEN
        -- Log rotation requirement
        INSERT INTO security_audit_log (
            user_id, action, resource_type, resource_id, details, risk_level
        ) VALUES (
            p_user_id, 'token_rotated', 'oauth_token', v_record.id,
            jsonb_build_object('reason', 'scheduled_rotation', 'provider', p_provider),
            'medium'
        );
        
        RAISE NOTICE 'Token rotation required for provider %', p_provider;
    END IF;
    
    -- Update access tracking
    UPDATE oauth_tokens_secure
    SET 
        access_count = access_count + 1,
        last_accessed = NOW()
    WHERE oauth_tokens_secure.user_id = p_user_id 
    AND oauth_tokens_secure.provider = p_provider;
    
    -- Log token access
    INSERT INTO security_audit_log (
        user_id, action, resource_type, resource_id, details, risk_level
    ) VALUES (
        p_user_id, 'token_accessed', 'oauth_token', v_record.id,
        jsonb_build_object('provider', p_provider),
        'low'
    );
    
    -- Decrypt and return tokens
    RETURN QUERY SELECT
        convert_from(decrypt_iv(
            v_record.encrypted_access_token,
            v_encryption_key,
            v_record.encryption_iv,
            'aes-cbc'
        ), 'UTF8') as access_token,
        CASE 
            WHEN v_record.encrypted_refresh_token IS NOT NULL THEN
                convert_from(decrypt_iv(
                    v_record.encrypted_refresh_token,
                    v_encryption_key,
                    v_record.encryption_iv,
                    'aes-cbc'
                ), 'UTF8')
            ELSE NULL
        END as refresh_token,
        v_record.token_type,
        v_record.scope,
        v_record.expires_at,
        v_record.access_count + 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to revoke OAuth tokens
CREATE OR REPLACE FUNCTION revoke_oauth_token_secure(
    p_user_id UUID,
    p_provider TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
    v_token_id UUID;
BEGIN
    -- Get token ID for logging
    SELECT id INTO v_token_id
    FROM oauth_tokens_secure
    WHERE user_id = p_user_id AND provider = p_provider;
    
    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;
    
    -- Delete the token
    DELETE FROM oauth_tokens_secure
    WHERE user_id = p_user_id AND provider = p_provider;
    
    -- Log the revocation
    INSERT INTO security_audit_log (
        user_id, action, resource_type, resource_id, details, risk_level
    ) VALUES (
        p_user_id, 'token_revoked', 'oauth_token', v_token_id,
        jsonb_build_object('provider', p_provider),
        'medium'
    );
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===========================================
-- 9. COMPLETE DATA CLASSIFICATION UPDATES
-- ===========================================

-- Update data classification for all new tables
INSERT INTO data_classification (table_name, classification, data_types, encryption_required, direct_access_allowed, access_function_required, updated_at) VALUES
('oauth_tokens_secure', 'restricted', ARRAY['oauth', 'credentials'], true, false, 'get_oauth_token_secure', NOW()),
('oauth_states', 'confidential', ARRAY['csrf', 'session'], false, true, null, NOW()),
('github_connections', 'confidential', ARRAY['profile', 'oauth_metadata'], false, true, null, NOW()),
('vercel_connections', 'confidential', ARRAY['profile', 'oauth_metadata'], false, true, null, NOW()),
('app_deployments', 'internal', ARRAY['deployment', 'metadata'], false, true, null, NOW()),
('app_generation_sessions', 'internal', ARRAY['ai', 'generation'], false, true, null, NOW()),
('deployment_logs', 'internal', ARRAY['audit', 'deployment'], false, true, null, NOW()),
('security_audit_log', 'restricted', ARRAY['audit', 'security'], false, false, null, NOW())
ON CONFLICT (table_name) DO UPDATE SET
    classification = EXCLUDED.classification,
    data_types = EXCLUDED.data_types,
    encryption_required = EXCLUDED.encryption_required,
    direct_access_allowed = EXCLUDED.direct_access_allowed,
    access_function_required = EXCLUDED.access_function_required,
    updated_at = NOW();

-- ===========================================
-- 10. AUTOMATIC CLEANUP JOBS
-- ===========================================

-- Create function to run security maintenance
CREATE OR REPLACE FUNCTION run_security_maintenance()
RETURNS VOID AS $$
BEGIN
    -- Clean up expired OAuth states
    PERFORM cleanup_expired_oauth_states();
    
    -- Clean up old audit logs (older than retention period)
    DELETE FROM security_audit_log 
    WHERE retention_until < NOW();
    
    -- Update access counts for old tokens
    UPDATE oauth_tokens_secure 
    SET rotation_required_at = NOW() + INTERVAL '30 days'
    WHERE last_rotated < NOW() - INTERVAL '30 days';
    
    RAISE NOTICE 'Security maintenance completed at %', NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===========================================
-- 11. GRANT PERMISSIONS
-- ===========================================

-- Grant necessary permissions for the application
GRANT SELECT, INSERT, UPDATE, DELETE ON oauth_states TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON github_connections TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON vercel_connections TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON app_deployments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON app_generation_sessions TO authenticated;
GRANT SELECT ON deployment_logs TO authenticated;
GRANT SELECT ON security_audit_log TO authenticated;

-- Grant execute permissions on secure functions
GRANT EXECUTE ON FUNCTION store_oauth_token_secure TO authenticated;
GRANT EXECUTE ON FUNCTION get_oauth_token_secure TO authenticated;
GRANT EXECUTE ON FUNCTION revoke_oauth_token_secure TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_expired_oauth_states TO authenticated;

-- ===========================================
-- MIGRATION COMPLETE
-- ===========================================

-- Log the migration completion
INSERT INTO security_audit_log (
    action, resource_type, details, risk_level
) VALUES (
    'admin_access', 'database_migration',
    jsonb_build_object(
        'migration', 'secure_phase6_complete',
        'tables_created', ARRAY[
            'security_audit_log', 'oauth_tokens_secure', 'oauth_states',
            'github_connections', 'vercel_connections', 'app_deployments',
            'app_generation_sessions', 'deployment_logs'
        ],
        'functions_created', ARRAY[
            'store_oauth_token_secure', 'get_oauth_token_secure', 
            'revoke_oauth_token_secure', 'cleanup_expired_oauth_states',
            'run_security_maintenance'
        ]
    ),
    'medium'
);

SELECT 'Phase 6 Secure Migration Complete! ✅' as status;
SELECT 'Created ' || count(*) || ' security tables' as tables_created 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
    'security_audit_log', 'oauth_tokens_secure', 'oauth_states',
    'github_connections', 'vercel_connections', 'app_deployments',
    'app_generation_sessions', 'deployment_logs'
);
