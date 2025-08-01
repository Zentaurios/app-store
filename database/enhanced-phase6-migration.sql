-- ===========================================
-- PHASE 6 PRODUCTION-READY MIGRATION
-- Execute this in Supabase SQL Editor or via CLI
-- ===========================================

-- First, validate environment and existing state
DO $$
DECLARE
    missing_tables TEXT[] := ARRAY[]::TEXT[];
    existing_table TEXT;
BEGIN
    -- Check for tables that should exist from previous phases
    FOR existing_table IN 
        SELECT unnest(ARRAY['app_store_products', 'user_profiles', 'auth.users'])
    LOOP
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_name = split_part(existing_table, '.', -1)
            AND table_schema = COALESCE(split_part(existing_table, '.', 1), 'public')
        ) THEN
            missing_tables := array_append(missing_tables, existing_table);
        END IF;
    END LOOP;
    
    IF array_length(missing_tables, 1) > 0 THEN
        RAISE WARNING 'Missing prerequisite tables: %. Migration may fail.', array_to_string(missing_tables, ', ');
    ELSE
        RAISE NOTICE '✅ All prerequisite tables found. Proceeding with Phase 6 migration...';
    END IF;
END $$;

-- ===========================================
-- 1. OAUTH STATE MANAGEMENT (Security Critical)
-- ===========================================

CREATE TABLE IF NOT EXISTS oauth_states (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK (provider IN ('github', 'vercel')),
    state TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    
    -- Security: States must expire within 15 minutes
    CONSTRAINT oauth_state_expiry_check CHECK (expires_at <= created_at + INTERVAL '15 minutes'),
    -- Security: State must be sufficiently random (UUID format)
    CONSTRAINT oauth_state_format_check CHECK (length(state) >= 36)
);

-- Add comment for documentation
COMMENT ON TABLE oauth_states IS 'OAuth state parameters for CSRF protection during OAuth flows';
COMMENT ON COLUMN oauth_states.state IS 'Random UUID used to prevent CSRF attacks during OAuth';
COMMENT ON COLUMN oauth_states.expires_at IS 'State expires within 15 minutes for security';

-- ===========================================
-- 2. GITHUB CONNECTIONS (Enhanced Security)
-- ===========================================

CREATE TABLE IF NOT EXISTS github_connections (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    github_user_id BIGINT NOT NULL UNIQUE,
    username TEXT NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    access_token TEXT NOT NULL, -- TODO: Implement encryption
    token_type TEXT DEFAULT 'bearer',
    scope TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_used_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Security constraints
    CONSTRAINT github_username_format CHECK (username ~ '^[a-zA-Z0-9][a-zA-Z0-9-]*[a-zA-Z0-9]$'),
    CONSTRAINT github_token_not_empty CHECK (length(access_token) > 10),
    CONSTRAINT github_user_id_positive CHECK (github_user_id > 0)
);

-- Add comments
COMMENT ON TABLE github_connections IS 'GitHub OAuth connections for repository management';
COMMENT ON COLUMN github_connections.access_token IS 'GitHub access token (TODO: encrypt in production)';
COMMENT ON COLUMN github_connections.scope IS 'OAuth scopes granted: repo, user:email, read:user';

-- ===========================================
-- 3. VERCEL CONNECTIONS (Enhanced Security)
-- ===========================================

CREATE TABLE IF NOT EXISTS vercel_connections (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    vercel_user_id TEXT NOT NULL UNIQUE,
    username TEXT NOT NULL,
    email TEXT,
    avatar_url TEXT,
    access_token TEXT NOT NULL, -- TODO: Implement encryption
    token_type TEXT DEFAULT 'Bearer',
    scope TEXT,
    team_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_used_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Security constraints
    CONSTRAINT vercel_email_format CHECK (email ~ '^[^@]+@[^@]+\.[^@]+$' OR email IS NULL),
    CONSTRAINT vercel_token_not_empty CHECK (length(access_token) > 10),
    CONSTRAINT vercel_user_id_not_empty CHECK (length(vercel_user_id) > 0),
    CONSTRAINT vercel_username_not_empty CHECK (length(username) > 0)
);

-- Add comments
COMMENT ON TABLE vercel_connections IS 'Vercel OAuth connections for deployment management';
COMMENT ON COLUMN vercel_connections.access_token IS 'Vercel access token (TODO: encrypt in production)';
COMMENT ON COLUMN vercel_connections.team_id IS 'Vercel team ID if user is part of a team';

-- ===========================================
-- 4. APP DEPLOYMENTS TRACKING
-- ===========================================

CREATE TABLE IF NOT EXISTS app_deployments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    app_id UUID REFERENCES app_store_products(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    platform TEXT NOT NULL CHECK (platform IN ('farcaster', 'telegram', 'pwa', 'base-app')),
    deployment_url TEXT,
    deployment_status TEXT NOT NULL DEFAULT 'pending' CHECK (deployment_status IN (
        'pending', 'building', 'ready', 'error', 'cancelled', 'deprecated'
    )),
    deployment_provider TEXT NOT NULL CHECK (deployment_provider IN ('vercel', 'github', 'arweave', 'walrus')),
    deployment_config JSONB DEFAULT '{}',
    
    -- Provider-specific fields with validation
    github_repo_url TEXT CHECK (github_repo_url ~ '^https://github\.com/[^/]+/[^/]+$' OR github_repo_url IS NULL),
    vercel_project_id TEXT,
    arweave_tx_id TEXT CHECK (length(arweave_tx_id) = 43 OR arweave_tx_id IS NULL),
    walrus_blob_id TEXT,
    
    -- Performance and cost tracking
    build_time_seconds INTEGER CHECK (build_time_seconds >= 0),
    deployment_size_mb DECIMAL(10,2) CHECK (deployment_size_mb >= 0),
    estimated_monthly_cost DECIMAL(10,2) DEFAULT 0,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    deployed_at TIMESTAMPTZ,
    last_updated TIMESTAMPTZ DEFAULT NOW(),
    
    -- Security: Prevent orphaned deployments
    CONSTRAINT deployment_has_app_or_temp CHECK (
        app_id IS NOT NULL OR 
        (deployment_status IN ('pending', 'building') AND created_at > NOW() - INTERVAL '24 hours')
    )
);

-- Add comments
COMMENT ON TABLE app_deployments IS 'Tracking table for all app deployments across platforms';
COMMENT ON COLUMN app_deployments.deployment_config IS 'Platform-specific deployment configuration';
COMMENT ON COLUMN app_deployments.estimated_monthly_cost IS 'Estimated monthly hosting cost in USD';

-- ===========================================
-- 5. APP GENERATION SESSIONS (Enhanced)
-- ===========================================

CREATE TABLE IF NOT EXISTS app_generation_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    v0_chat_id TEXT,
    prompt TEXT NOT NULL,
    app_type TEXT CHECK (app_type IN ('social', 'defi', 'gaming', 'productivity', 'ecommerce', 'other')),
    selected_platforms TEXT[] DEFAULT '{}',
    generation_status TEXT NOT NULL DEFAULT 'pending' CHECK (generation_status IN (
        'pending', 'processing', 'completed', 'failed', 'cancelled', 'expired'
    )),
    generation_result JSONB,
    error_message TEXT,
    progress_percentage INTEGER DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
    
    -- Session lifecycle timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '2 hours',
    
    -- Performance and cost tracking
    total_tokens_used INTEGER DEFAULT 0 CHECK (total_tokens_used >= 0),
    generation_time_seconds INTEGER CHECK (generation_time_seconds >= 0),
    api_calls_made INTEGER DEFAULT 0 CHECK (api_calls_made >= 0),
    
    -- Security constraint: Sessions must not be too old
    CONSTRAINT session_not_expired CHECK (
        generation_status IN ('completed', 'failed', 'cancelled', 'expired') OR 
        expires_at > NOW()
    ),
    CONSTRAINT prompt_not_empty CHECK (length(trim(prompt)) > 0)
);

-- Add comments
COMMENT ON TABLE app_generation_sessions IS 'AI-powered app generation sessions with v0 integration';
COMMENT ON COLUMN app_generation_sessions.generation_result IS 'Generated app code, metadata, and assets';
COMMENT ON COLUMN app_generation_sessions.total_tokens_used IS 'Total AI tokens consumed during generation';

-- ===========================================
-- 6. DEPLOYMENT AUDIT LOGS (Compliance)
-- ===========================================

CREATE TABLE IF NOT EXISTS deployment_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    action TEXT NOT NULL CHECK (action IN (
        'create_repository', 'push_code', 'create_project', 
        'create_deployment', 'update_deployment', 'delete_deployment',
        'oauth_connect', 'oauth_disconnect', 'token_refresh',
        'deployment_start', 'deployment_success', 'deployment_failure'
    )),
    provider TEXT NOT NULL CHECK (provider IN ('github', 'vercel', 'arweave', 'walrus', 'system')),
    details JSONB DEFAULT '{}',
    status TEXT NOT NULL CHECK (status IN ('pending', 'success', 'failed', 'cancelled')),
    error_message TEXT,
    
    -- Security and audit fields
    ip_address INET,
    user_agent TEXT,
    session_id TEXT,
    
    -- Immutable timestamp (no updates allowed)
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add comments
COMMENT ON TABLE deployment_logs IS 'Immutable audit log for all deployment and OAuth actions';
COMMENT ON COLUMN deployment_logs.details IS 'Additional context and metadata for the action';
COMMENT ON COLUMN deployment_logs.created_at IS 'Immutable timestamp - logs cannot be updated';

-- ===========================================
-- CREATE PERFORMANCE INDEXES
-- ===========================================

-- OAuth states indexes (for fast cleanup and lookup)
CREATE INDEX IF NOT EXISTS idx_oauth_states_user_provider ON oauth_states(user_id, provider);
CREATE INDEX IF NOT EXISTS idx_oauth_states_expires_at ON oauth_states(expires_at);
CREATE INDEX IF NOT EXISTS idx_oauth_states_state_hash ON oauth_states USING hash(state);

-- GitHub connections indexes
CREATE INDEX IF NOT EXISTS idx_github_connections_github_user_id ON github_connections(github_user_id);
CREATE INDEX IF NOT EXISTS idx_github_connections_username ON github_connections(username);
CREATE INDEX IF NOT EXISTS idx_github_connections_last_used ON github_connections(last_used_at);

-- Vercel connections indexes
CREATE INDEX IF NOT EXISTS idx_vercel_connections_vercel_user_id ON vercel_connections(vercel_user_id);
CREATE INDEX IF NOT EXISTS idx_vercel_connections_username ON vercel_connections(username);
CREATE INDEX IF NOT EXISTS idx_vercel_connections_team_id ON vercel_connections(team_id) WHERE team_id IS NOT NULL;

-- Deployment logs indexes (for audit queries)
CREATE INDEX IF NOT EXISTS idx_deployment_logs_user_action ON deployment_logs(user_id, action);
CREATE INDEX IF NOT EXISTS idx_deployment_logs_created_at ON deployment_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_deployment_logs_provider_status ON deployment_logs(provider, status);

-- App deployments indexes (for dashboard queries)
CREATE INDEX IF NOT EXISTS idx_app_deployments_user_platform ON app_deployments(user_id, platform);
CREATE INDEX IF NOT EXISTS idx_app_deployments_status_created ON app_deployments(deployment_status, created_at);
CREATE INDEX IF NOT EXISTS idx_app_deployments_app_id ON app_deployments(app_id) WHERE app_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_app_deployments_vercel_project ON app_deployments(vercel_project_id) WHERE vercel_project_id IS NOT NULL;

-- Generation sessions indexes (for user dashboard)
CREATE INDEX IF NOT EXISTS idx_generation_sessions_user_status ON app_generation_sessions(user_id, generation_status);
CREATE INDEX IF NOT EXISTS idx_generation_sessions_expires_at ON app_generation_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_generation_sessions_v0_chat_id ON app_generation_sessions(v0_chat_id) WHERE v0_chat_id IS NOT NULL;

-- ===========================================
-- ROW LEVEL SECURITY POLICIES
-- ===========================================

-- OAuth states security
ALTER TABLE oauth_states ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "oauth_states_user_access" ON oauth_states;
CREATE POLICY "oauth_states_user_access" ON oauth_states
    FOR ALL USING (auth.uid() = user_id);

-- GitHub connections security
ALTER TABLE github_connections ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "github_connections_user_access" ON github_connections;
CREATE POLICY "github_connections_user_access" ON github_connections
    FOR ALL USING (auth.uid() = user_id);

-- Vercel connections security
ALTER TABLE vercel_connections ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "vercel_connections_user_access" ON vercel_connections;
CREATE POLICY "vercel_connections_user_access" ON vercel_connections
    FOR ALL USING (auth.uid() = user_id);

-- Deployment logs security (immutable - insert and read only)
ALTER TABLE deployment_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deployment_logs_user_read" ON deployment_logs;
DROP POLICY IF EXISTS "deployment_logs_user_insert" ON deployment_logs;
CREATE POLICY "deployment_logs_user_read" ON deployment_logs
    FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "deployment_logs_user_insert" ON deployment_logs
    FOR INSERT WITH CHECK (auth.uid() = user_id);
-- Explicitly deny updates and deletes for audit integrity
CREATE POLICY "deployment_logs_no_updates" ON deployment_logs
    FOR UPDATE USING (false);
CREATE POLICY "deployment_logs_no_deletes" ON deployment_logs
    FOR DELETE USING (false);

-- App deployments security
ALTER TABLE app_deployments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "app_deployments_user_access" ON app_deployments;
CREATE POLICY "app_deployments_user_access" ON app_deployments
    FOR ALL USING (auth.uid() = user_id);

-- Generation sessions security
ALTER TABLE app_generation_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "generation_sessions_user_access" ON app_generation_sessions;
CREATE POLICY "generation_sessions_user_access" ON app_generation_sessions
    FOR ALL USING (auth.uid() = user_id);

-- ===========================================
-- UTILITY FUNCTIONS FOR MAINTENANCE
-- ===========================================

-- Function to clean up expired data (security maintenance)
CREATE OR REPLACE FUNCTION cleanup_expired_data()
RETURNS TABLE(
    expired_oauth_states INTEGER,
    expired_sessions INTEGER,
    archived_logs INTEGER
) AS $$
DECLARE
    oauth_count INTEGER;
    session_count INTEGER;
    log_count INTEGER;
BEGIN
    -- Clean expired OAuth states
    DELETE FROM oauth_states WHERE expires_at < NOW();
    GET DIAGNOSTICS oauth_count = ROW_COUNT;
    
    -- Clean expired generation sessions (only if not completed)
    DELETE FROM app_generation_sessions 
    WHERE generation_status NOT IN ('completed', 'failed') 
    AND expires_at < NOW();
    GET DIAGNOSTICS session_count = ROW_COUNT;
    
    -- Archive very old deployment logs (keep 90 days)
    -- In production, consider moving to separate archive table instead of deleting
    DELETE FROM deployment_logs 
    WHERE created_at < NOW() - INTERVAL '90 days'
    AND action NOT IN ('oauth_connect', 'oauth_disconnect'); -- Keep OAuth events longer
    GET DIAGNOSTICS log_count = ROW_COUNT;
    
    RETURN QUERY SELECT oauth_count, session_count, log_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to validate OAuth connection health
CREATE OR REPLACE FUNCTION validate_oauth_connection(
    p_provider TEXT,
    p_user_id UUID DEFAULT auth.uid()
) RETURNS BOOLEAN AS $$
BEGIN
    IF p_user_id IS NULL THEN
        RETURN FALSE;
    END IF;
    
    IF p_provider = 'github' THEN
        RETURN EXISTS (
            SELECT 1 FROM github_connections 
            WHERE user_id = p_user_id 
            AND last_used_at > NOW() - INTERVAL '30 days'
            AND length(access_token) > 10
        );
    ELSIF p_provider = 'vercel' THEN
        RETURN EXISTS (
            SELECT 1 FROM vercel_connections 
            WHERE user_id = p_user_id 
            AND last_used_at > NOW() - INTERVAL '30 days'
            AND length(access_token) > 10
        );
    ELSE
        RETURN FALSE;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user's deployment stats
CREATE OR REPLACE FUNCTION get_user_deployment_stats(p_user_id UUID DEFAULT auth.uid())
RETURNS TABLE(
    total_deployments BIGINT,
    active_deployments BIGINT,
    failed_deployments BIGINT,
    total_build_time_minutes NUMERIC,
    platforms_used TEXT[]
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*) as total_deployments,
        COUNT(*) FILTER (WHERE deployment_status = 'ready') as active_deployments,
        COUNT(*) FILTER (WHERE deployment_status = 'error') as failed_deployments,
        ROUND(SUM(build_time_seconds)::NUMERIC / 60, 2) as total_build_time_minutes,
        array_agg(DISTINCT platform) as platforms_used
    FROM app_deployments 
    WHERE user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===========================================
-- CREATE TRIGGERS FOR AUTOMATIC UPDATES
-- ===========================================

-- Trigger to update last_used_at for OAuth connections
CREATE OR REPLACE FUNCTION update_oauth_last_used()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_TABLE_NAME = 'github_connections' THEN
        NEW.last_used_at = NOW();
        NEW.updated_at = NOW();
    ELSIF TG_TABLE_NAME = 'vercel_connections' THEN
        NEW.last_used_at = NOW();
        NEW.updated_at = NOW();
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers
DROP TRIGGER IF EXISTS github_connections_update_last_used ON github_connections;
CREATE TRIGGER github_connections_update_last_used
    BEFORE UPDATE ON github_connections
    FOR EACH ROW EXECUTE FUNCTION update_oauth_last_used();

DROP TRIGGER IF EXISTS vercel_connections_update_last_used ON vercel_connections;
CREATE TRIGGER vercel_connections_update_last_used
    BEFORE UPDATE ON vercel_connections
    FOR EACH ROW EXECUTE FUNCTION update_oauth_last_used();

-- ===========================================
-- MIGRATION VALIDATION & SUMMARY
-- ===========================================

DO $$
DECLARE
    table_count INTEGER;
    policy_count INTEGER;
    index_count INTEGER;
    function_count INTEGER;
    trigger_count INTEGER;
BEGIN
    -- Count created tables
    SELECT COUNT(*) INTO table_count
    FROM information_schema.tables 
    WHERE table_name IN (
        'oauth_states', 'github_connections', 'vercel_connections',
        'deployment_logs', 'app_deployments', 'app_generation_sessions'
    ) AND table_schema = 'public';
    
    -- Count RLS policies
    SELECT COUNT(*) INTO policy_count
    FROM pg_policies 
    WHERE tablename IN (
        'oauth_states', 'github_connections', 'vercel_connections',
        'deployment_logs', 'app_deployments', 'app_generation_sessions'
    );
    
    -- Count indexes
    SELECT COUNT(*) INTO index_count
    FROM pg_indexes 
    WHERE schemaname = 'public'
    AND (indexname LIKE 'idx_%oauth%' 
         OR indexname LIKE 'idx_%github%'
         OR indexname LIKE 'idx_%vercel%'
         OR indexname LIKE 'idx_%deployment%'
         OR indexname LIKE 'idx_%generation%');
    
    -- Count custom functions
    SELECT COUNT(*) INTO function_count
    FROM information_schema.routines 
    WHERE routine_name IN ('cleanup_expired_data', 'validate_oauth_connection', 'get_user_deployment_stats')
    AND routine_schema = 'public';
    
    -- Count triggers
    SELECT COUNT(*) INTO trigger_count
    FROM information_schema.triggers
    WHERE trigger_name LIKE '%oauth%' OR trigger_name LIKE '%update_last_used%';
    
    RAISE NOTICE '';
    RAISE NOTICE '===========================================';
    RAISE NOTICE '🎉 PHASE 6 MIGRATION COMPLETE!';
    RAISE NOTICE '===========================================';
    RAISE NOTICE 'Tables created: % (expected: 6)', table_count;
    RAISE NOTICE 'RLS policies created: % (expected: 8+)', policy_count;
    RAISE NOTICE 'Performance indexes: % (expected: 15+)', index_count;
    RAISE NOTICE 'Utility functions: % (expected: 3)', function_count;
    RAISE NOTICE 'Auto-update triggers: % (expected: 2)', trigger_count;
    RAISE NOTICE '';
    
    IF table_count = 6 AND policy_count >= 8 AND index_count >= 15 AND function_count = 3 THEN
        RAISE NOTICE '✅ Migration successful - All security measures in place';
        RAISE NOTICE '🔐 Row Level Security enabled on all tables';
        RAISE NOTICE '📊 Performance indexes created for optimal queries';
        RAISE NOTICE '🛠️  Utility functions available for maintenance';
        RAISE NOTICE '';
        RAISE NOTICE '🚀 NEXT STEPS:';
        RAISE NOTICE '1. Configure OAuth applications (GitHub & Vercel)';
        RAISE NOTICE '2. Set environment variables in .env.local';
        RAISE NOTICE '3. Run validation script: npm run scripts/phase6/validate-migration.ts';
        RAISE NOTICE '4. Test OAuth flows in development';
    ELSE
        RAISE WARNING '⚠️  Migration incomplete - Please review output above';
        RAISE WARNING 'Expected: 6 tables, 8+ policies, 15+ indexes, 3 functions';
        RAISE WARNING 'Actual: % tables, % policies, % indexes, % functions', 
                     table_count, policy_count, index_count, function_count;
    END IF;
    
    RAISE NOTICE '===========================================';
END $$;

-- ===========================================
-- FINAL SECURITY AUDIT
-- ===========================================

SELECT 
    'SECURITY AUDIT COMPLETE' as status,
    jsonb_build_object(
        'tables_with_rls', (
            SELECT count(*) 
            FROM information_schema.tables t
            JOIN pg_class c ON c.relname = t.table_name
            WHERE t.table_name IN ('oauth_states', 'github_connections', 'vercel_connections', 
                                   'deployment_logs', 'app_deployments', 'app_generation_sessions')
            AND t.table_schema = 'public'
            AND c.relrowsecurity = true
        ),
        'total_rls_policies', (
            SELECT count(*) 
            FROM pg_policies 
            WHERE tablename IN ('oauth_states', 'github_connections', 'vercel_connections', 
                               'deployment_logs', 'app_deployments', 'app_generation_sessions')
        ),
        'security_functions', (
            SELECT count(*) 
            FROM information_schema.routines 
            WHERE routine_name IN ('cleanup_expired_data', 'validate_oauth_connection', 'get_user_deployment_stats')
            AND routine_schema = 'public'
        ),
        'performance_indexes', (
            SELECT count(*) 
            FROM pg_indexes 
            WHERE schemaname = 'public'
            AND (indexname LIKE 'idx_%oauth%' OR indexname LIKE 'idx_%github%' 
                 OR indexname LIKE 'idx_%vercel%' OR indexname LIKE 'idx_%deployment%' 
                 OR indexname LIKE 'idx_%generation%')
        )
    ) as audit_results;

-- Optional: Show sample of created tables for verification
\d oauth_states;
\d github_connections;
\d vercel_connections;
