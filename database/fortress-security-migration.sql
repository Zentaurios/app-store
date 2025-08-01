-- Fortress Security Migration Script
-- Creates comprehensive security infrastructure for Base App Store
-- Run this after the main schema.sql

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =====================================================
-- SECURITY EVENTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS security_events (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    event_type VARCHAR(50) NOT NULL CHECK (event_type IN (
        'intrusion_attempt',
        'rate_limit_exceeded', 
        'authentication_failure',
        'suspicious_activity',
        'validation_error'
    )),
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    client_fingerprint VARCHAR(32) NOT NULL,
    ip_address INET NOT NULL,
    user_agent TEXT,
    details JSONB DEFAULT '{}',
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    
    -- Indexes for performance
    CONSTRAINT valid_fingerprint CHECK (length(client_fingerprint) >= 16)
);

-- Create indexes for security_events
CREATE INDEX IF NOT EXISTS idx_security_events_timestamp ON security_events(timestamp);
CREATE INDEX IF NOT EXISTS idx_security_events_type_severity ON security_events(event_type, severity);
CREATE INDEX IF NOT EXISTS idx_security_events_ip ON security_events(ip_address);
CREATE INDEX IF NOT EXISTS idx_security_events_fingerprint ON security_events(client_fingerprint);
CREATE INDEX IF NOT EXISTS idx_security_events_severity_timestamp ON security_events(severity, timestamp);

-- Composite index for common queries
CREATE INDEX IF NOT EXISTS idx_security_events_composite ON security_events(
    event_type, severity, timestamp DESC
);

-- =====================================================
-- PERFORMANCE EVENTS TABLE  
-- =====================================================
CREATE TABLE IF NOT EXISTS performance_events (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    endpoint VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL CHECK (method IN ('GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS')),
    response_time_ms INTEGER NOT NULL CHECK (response_time_ms >= 0),
    status_code INTEGER NOT NULL CHECK (status_code >= 100 AND status_code < 600),
    client_fingerprint VARCHAR(32) NOT NULL,
    ip_address INET NOT NULL,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT valid_fingerprint_perf CHECK (length(client_fingerprint) >= 16)
);

-- Create indexes for performance_events
CREATE INDEX IF NOT EXISTS idx_performance_events_timestamp ON performance_events(timestamp);
CREATE INDEX IF NOT EXISTS idx_performance_events_endpoint ON performance_events(endpoint);
CREATE INDEX IF NOT EXISTS idx_performance_events_response_time ON performance_events(response_time_ms);
CREATE INDEX IF NOT EXISTS idx_performance_events_status ON performance_events(status_code);
CREATE INDEX IF NOT EXISTS idx_performance_events_fingerprint ON performance_events(client_fingerprint);

-- =====================================================
-- BLOCKED CLIENTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS blocked_clients (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    client_fingerprint VARCHAR(32) NOT NULL UNIQUE,
    ip_address INET NOT NULL,
    reason TEXT NOT NULL,
    blocked_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    blocked_by VARCHAR(50) DEFAULT 'system',
    
    CONSTRAINT valid_fingerprint_blocked CHECK (length(client_fingerprint) >= 16),
    CONSTRAINT valid_expiry CHECK (expires_at > blocked_at)
);

-- Create indexes for blocked_clients
CREATE INDEX IF NOT EXISTS idx_blocked_clients_fingerprint ON blocked_clients(client_fingerprint);
CREATE INDEX IF NOT EXISTS idx_blocked_clients_ip ON blocked_clients(ip_address);
CREATE INDEX IF NOT EXISTS idx_blocked_clients_expires ON blocked_clients(expires_at);

-- =====================================================
-- SECURITY AUDIT VIEWS
-- =====================================================

-- Security dashboard view
CREATE OR REPLACE VIEW security_dashboard AS
SELECT 
    DATE_TRUNC('hour', timestamp) as hour,
    event_type,
    severity,
    COUNT(*) as event_count,
    COUNT(DISTINCT ip_address) as unique_ips,
    COUNT(DISTINCT client_fingerprint) as unique_clients
FROM security_events 
WHERE timestamp >= NOW() - INTERVAL '24 hours'
GROUP BY hour, event_type, severity
ORDER BY hour DESC, event_count DESC;

-- Top threat sources view
CREATE OR REPLACE VIEW top_threat_sources AS
SELECT 
    ip_address,
    client_fingerprint,
    COUNT(*) as threat_count,
    MAX(timestamp) as last_threat,
    ARRAY_AGG(DISTINCT event_type) as threat_types,
    MAX(severity) as max_severity
FROM security_events 
WHERE timestamp >= NOW() - INTERVAL '24 hours'
    AND severity IN ('high', 'critical')
GROUP BY ip_address, client_fingerprint
HAVING COUNT(*) >= 3
ORDER BY threat_count DESC, last_threat DESC;

-- Performance metrics view
CREATE OR REPLACE VIEW performance_metrics AS
SELECT 
    endpoint,
    method,
    COUNT(*) as request_count,
    AVG(response_time_ms) as avg_response_time,
    PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY response_time_ms) as p95_response_time,
    MAX(response_time_ms) as max_response_time,
    COUNT(*) FILTER (WHERE status_code >= 400) as error_count,
    COUNT(*) FILTER (WHERE status_code >= 500) as server_error_count,
    COUNT(DISTINCT client_fingerprint) as unique_clients
FROM performance_events 
WHERE timestamp >= NOW() - INTERVAL '24 hours'
GROUP BY endpoint, method
ORDER BY request_count DESC;

-- =====================================================
-- SECURITY FUNCTIONS
-- =====================================================

-- Function to check if client is currently blocked
CREATE OR REPLACE FUNCTION is_client_blocked(fingerprint VARCHAR(32))
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM blocked_clients 
        WHERE client_fingerprint = fingerprint 
        AND expires_at > NOW()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to block a client
CREATE OR REPLACE FUNCTION block_client(
    fingerprint VARCHAR(32),
    ip INET,
    reason TEXT,
    duration_minutes INTEGER DEFAULT 60
)
RETURNS VOID AS $$
BEGIN
    INSERT INTO blocked_clients (
        client_fingerprint, 
        ip_address, 
        reason, 
        expires_at
    ) VALUES (
        fingerprint,
        ip,
        reason,
        NOW() + (duration_minutes || ' minutes')::INTERVAL
    )
    ON CONFLICT (client_fingerprint) 
    DO UPDATE SET
        expires_at = GREATEST(blocked_clients.expires_at, NOW() + (duration_minutes || ' minutes')::INTERVAL),
        reason = EXCLUDED.reason,
        blocked_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to unblock a client (admin only)
CREATE OR REPLACE FUNCTION unblock_client(fingerprint VARCHAR(32))
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE blocked_clients 
    SET expires_at = NOW() 
    WHERE client_fingerprint = fingerprint;
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to clean up expired blocks
CREATE OR REPLACE FUNCTION cleanup_expired_blocks()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM blocked_clients WHERE expires_at <= NOW();
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get security summary
CREATE OR REPLACE FUNCTION get_security_summary(hours INTEGER DEFAULT 24)
RETURNS TABLE (
    total_events BIGINT,
    critical_events BIGINT,
    blocked_clients BIGINT,
    unique_attackers BIGINT,
    avg_response_time NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        (SELECT COUNT(*) FROM security_events WHERE timestamp >= NOW() - (hours || ' hours')::INTERVAL),
        (SELECT COUNT(*) FROM security_events WHERE timestamp >= NOW() - (hours || ' hours')::INTERVAL AND severity = 'critical'),
        (SELECT COUNT(*) FROM blocked_clients WHERE expires_at > NOW()),
        (SELECT COUNT(DISTINCT ip_address) FROM security_events WHERE timestamp >= NOW() - (hours || ' hours')::INTERVAL AND severity IN ('high', 'critical')),
        (SELECT AVG(response_time_ms) FROM performance_events WHERE timestamp >= NOW() - (hours || ' hours')::INTERVAL);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- AUDIT TRIGGERS
-- =====================================================

-- Create audit function for sensitive tables
CREATE OR REPLACE FUNCTION audit_sensitive_changes()
RETURNS TRIGGER AS $$
BEGIN
    -- Log changes to profiles table
    IF TG_TABLE_NAME = 'profiles' THEN
        INSERT INTO security_events (
            event_type,
            severity,
            client_fingerprint,
            ip_address,
            user_agent,
            details
        ) VALUES (
            'suspicious_activity',
            'low',
            COALESCE(current_setting('app.client_fingerprint', true), 'system'),
            COALESCE(current_setting('app.client_ip', true)::INET, '127.0.0.1'::INET),
            COALESCE(current_setting('app.user_agent', true), 'system'),
            jsonb_build_object(
                'table', TG_TABLE_NAME,
                'operation', TG_OP,
                'user_id', COALESCE(NEW.id, OLD.id),
                'changed_fields', (
                    CASE 
                        WHEN TG_OP = 'UPDATE' THEN 
                            (SELECT jsonb_object_agg(key, value) 
                             FROM jsonb_each(to_jsonb(NEW)) 
                             WHERE to_jsonb(NEW) -> key != to_jsonb(OLD) -> key)
                        ELSE NULL
                    END
                )
            )
        );
    END IF;
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add audit triggers to sensitive tables
DROP TRIGGER IF EXISTS audit_profiles_changes ON profiles;
CREATE TRIGGER audit_profiles_changes
    AFTER INSERT OR UPDATE OR DELETE ON profiles
    FOR EACH ROW EXECUTE FUNCTION audit_sensitive_changes();

-- =====================================================
-- ROW LEVEL SECURITY POLICIES
-- =====================================================

-- Enable RLS on security tables
ALTER TABLE security_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE performance_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocked_clients ENABLE ROW LEVEL SECURITY;

-- Security events policies
DROP POLICY IF EXISTS "Admin access to security events" ON security_events;
CREATE POLICY "Admin access to security events" ON security_events
    FOR ALL USING (
        auth.jwt() ->> 'role' = 'service_role'
        OR EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'admin'
        )
    );

-- Performance events policies  
DROP POLICY IF EXISTS "Admin access to performance events" ON performance_events;
CREATE POLICY "Admin access to performance events" ON performance_events
    FOR ALL USING (
        auth.jwt() ->> 'role' = 'service_role'
        OR EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'admin'
        )
    );

-- Blocked clients policies
DROP POLICY IF EXISTS "Admin access to blocked clients" ON blocked_clients;
CREATE POLICY "Admin access to blocked clients" ON blocked_clients
    FOR ALL USING (
        auth.jwt() ->> 'role' = 'service_role'
        OR EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'admin'
        )
    );

-- =====================================================
-- MAINTENANCE FUNCTIONS
-- =====================================================

-- Function to clean up old security events
CREATE OR REPLACE FUNCTION cleanup_old_security_events(days_to_keep INTEGER DEFAULT 30)
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM security_events 
    WHERE timestamp < NOW() - (days_to_keep || ' days')::INTERVAL;
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to clean up old performance events
CREATE OR REPLACE FUNCTION cleanup_old_performance_events(days_to_keep INTEGER DEFAULT 7)
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM performance_events 
    WHERE timestamp < NOW() - (days_to_keep || ' days')::INTERVAL;
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- INITIAL DATA & TESTING
-- =====================================================

-- Insert sample security event for testing
INSERT INTO security_events (
    event_type,
    severity,
    client_fingerprint,
    ip_address,
    user_agent,
    details
) VALUES (
    'suspicious_activity',
    'low',
    'system_test_1234', -- Exactly 16 characters
    '127.0.0.1',
    'Security Migration Script',
    jsonb_build_object(
        'message', 'Security tables initialized successfully',
        'version', '1.0.0',
        'timestamp', NOW()
    )
);

-- =====================================================
-- COMMENTS & DOCUMENTATION
-- =====================================================

COMMENT ON TABLE security_events IS 'Comprehensive security event logging for threat detection and monitoring';
COMMENT ON TABLE performance_events IS 'Application performance metrics for monitoring and optimization';
COMMENT ON TABLE blocked_clients IS 'Temporarily blocked clients based on security violations';

COMMENT ON FUNCTION is_client_blocked IS 'Check if a client fingerprint is currently blocked';
COMMENT ON FUNCTION block_client IS 'Block a client for a specified duration with reason';
COMMENT ON FUNCTION unblock_client IS 'Manually unblock a client (admin function)';
COMMENT ON FUNCTION cleanup_expired_blocks IS 'Remove expired client blocks from the database';
COMMENT ON FUNCTION get_security_summary IS 'Get comprehensive security metrics for dashboard';

-- =====================================================
-- COMPLETION MESSAGE
-- =====================================================

DO $$
BEGIN
    RAISE NOTICE 'Fortress Security Migration completed successfully!';
    RAISE NOTICE 'Created tables: security_events, performance_events, blocked_clients';
    RAISE NOTICE 'Created views: security_dashboard, top_threat_sources, performance_metrics';
    RAISE NOTICE 'Created functions: is_client_blocked, block_client, unblock_client, etc.';
    RAISE NOTICE 'Added audit triggers and RLS policies';
    RAISE NOTICE 'Security infrastructure is now ready for fortress-level protection';
END $$;
