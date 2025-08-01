-- ===========================================
-- SIWE AUTHENTICATION SCHEMA MIGRATION
-- Base App Store - OnchainKit + SIWE Support
-- ===========================================
-- This migration adds the required tables and columns 
-- for SIWE authentication with OnchainKit
-- ===========================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ===========================================
-- UPDATE PROFILES TABLE FOR SIWE
-- ===========================================

-- Add auth_type column for SIWE authentication
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS auth_type TEXT DEFAULT 'siwe' 
  CHECK (auth_type IN ('siwe', 'oauth', 'legacy'));

-- Add security_level column for enhanced security features
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS security_level TEXT DEFAULT 'standard'
  CHECK (security_level IN ('basic', 'standard', 'enhanced', 'maximum'));

-- Add index for auth queries
CREATE INDEX IF NOT EXISTS idx_profiles_auth_type ON public.profiles(auth_type);
CREATE INDEX IF NOT EXISTS idx_profiles_security_level ON public.profiles(security_level);

-- ===========================================
-- AUTH NONCES TABLE (SIWE Replay Protection)
-- ===========================================

CREATE TABLE IF NOT EXISTS public.auth_nonces (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  nonce TEXT NOT NULL UNIQUE,
  wallet_address TEXT NOT NULL,
  used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  
  -- Metadata for debugging
  domain TEXT,
  chain_id INTEGER DEFAULT 8453, -- Base mainnet
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_auth_nonces_wallet_address ON public.auth_nonces(wallet_address);
CREATE INDEX IF NOT EXISTS idx_auth_nonces_expires_at ON public.auth_nonces(expires_at);
CREATE INDEX IF NOT EXISTS idx_auth_nonces_nonce ON public.auth_nonces(nonce);

-- Enable RLS
ALTER TABLE public.auth_nonces ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Only system can manage nonces
CREATE POLICY "System only nonce access" ON public.auth_nonces
  FOR ALL USING (false); -- Only service role can access

-- ===========================================
-- SECURITY EVENTS TABLE (Audit Trail)
-- ===========================================

CREATE TABLE IF NOT EXISTS public.security_events (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  event_type TEXT NOT NULL,
  severity TEXT DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'error', 'critical')),
  
  -- User identification
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  wallet_address TEXT,
  
  -- Request metadata
  ip_address INET,
  user_agent TEXT,
  device_fingerprint TEXT,
  
  -- Event details
  event_details JSONB DEFAULT '{}',
  session_id TEXT,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for security monitoring and queries
CREATE INDEX IF NOT EXISTS idx_security_events_event_type ON public.security_events(event_type);
CREATE INDEX IF NOT EXISTS idx_security_events_severity ON public.security_events(severity);
CREATE INDEX IF NOT EXISTS idx_security_events_user_id ON public.security_events(user_id);
CREATE INDEX IF NOT EXISTS idx_security_events_wallet_address ON public.security_events(wallet_address);
CREATE INDEX IF NOT EXISTS idx_security_events_created_at ON public.security_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_events_ip_address ON public.security_events(ip_address);

-- Enable RLS
ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;

-- RLS Policies for security events
CREATE POLICY "Admins can view all security events" ON public.security_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role IN ('admin', 'moderator')
    )
  );

CREATE POLICY "Users can view their own security events" ON public.security_events
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert security events" ON public.security_events
  FOR INSERT WITH CHECK (true); -- Handled by service role

-- ===========================================
-- USER SESSIONS TABLE (Optional - Enhanced Tracking)
-- ===========================================

CREATE TABLE IF NOT EXISTS public.user_sessions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  session_token TEXT NOT NULL UNIQUE,
  
  -- Session metadata
  wallet_address TEXT NOT NULL,
  device_fingerprint TEXT,
  ip_address INET,
  user_agent TEXT,
  
  -- SIWE specific data
  siwe_message TEXT,
  siwe_signature TEXT,
  siwe_nonce TEXT,
  
  -- Session lifecycle
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_active BOOLEAN DEFAULT true,
  
  -- Security flags
  is_suspicious BOOLEAN DEFAULT false,
  login_method TEXT DEFAULT 'siwe',
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for session management
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON public.user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_session_token ON public.user_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_user_sessions_wallet_address ON public.user_sessions(wallet_address);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON public.user_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_user_sessions_is_active ON public.user_sessions(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_user_sessions_last_activity ON public.user_sessions(last_activity_at DESC);

-- Enable RLS
ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for sessions
CREATE POLICY "Users can view their own sessions" ON public.user_sessions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can manage sessions" ON public.user_sessions
  FOR ALL USING (false); -- Only service role can access

-- ===========================================
-- SECURITY FUNCTIONS
-- ===========================================

-- Function to clean up expired nonces
CREATE OR REPLACE FUNCTION cleanup_expired_nonces()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  -- Delete nonces older than their expiration time
  DELETE FROM public.auth_nonces 
  WHERE expires_at < NOW();
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  -- Log cleanup event
  INSERT INTO public.security_events (
    event_type, 
    severity, 
    event_details
  ) VALUES (
    'nonce_cleanup',
    'info',
    jsonb_build_object('deleted_count', deleted_count)
  );
  
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to clean up expired sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  -- Mark expired sessions as inactive
  UPDATE public.user_sessions 
  SET is_active = false 
  WHERE expires_at < NOW() AND is_active = true;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  -- Delete sessions older than 30 days
  DELETE FROM public.user_sessions 
  WHERE expires_at < NOW() - INTERVAL '30 days';
  
  -- Log cleanup event
  INSERT INTO public.security_events (
    event_type, 
    severity, 
    event_details
  ) VALUES (
    'session_cleanup',
    'info',
    jsonb_build_object('expired_count', deleted_count)
  );
  
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to log SIWE authentication events
CREATE OR REPLACE FUNCTION log_siwe_event(
  p_event_type TEXT,
  p_severity TEXT,
  p_user_id UUID,
  p_wallet_address TEXT,
  p_ip_address INET,
  p_user_agent TEXT,
  p_event_details JSONB DEFAULT '{}'
)
RETURNS UUID AS $$
DECLARE
  event_id UUID;
BEGIN
  INSERT INTO public.security_events (
    event_type,
    severity,
    user_id,
    wallet_address,
    ip_address,
    user_agent,
    event_details
  ) VALUES (
    p_event_type,
    p_severity,
    p_user_id,
    p_wallet_address,
    p_ip_address,
    p_user_agent,
    p_event_details
  ) RETURNING id INTO event_id;
  
  RETURN event_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===========================================
-- UPDATE TRIGGERS
-- ===========================================

-- Update user_sessions updated_at timestamp
CREATE TRIGGER update_user_sessions_updated_at 
  BEFORE UPDATE ON public.user_sessions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ===========================================
-- SECURITY MONITORING VIEWS
-- ===========================================

-- View for recent authentication events
CREATE OR REPLACE VIEW recent_auth_events AS
SELECT 
  se.event_type,
  se.severity,
  se.wallet_address,
  p.username,
  p.display_name,
  se.ip_address,
  se.event_details,
  se.created_at
FROM public.security_events se
LEFT JOIN public.profiles p ON se.user_id = p.id
WHERE se.event_type LIKE '%auth%' OR se.event_type LIKE '%siwe%'
ORDER BY se.created_at DESC
LIMIT 100;

-- View for suspicious activity
CREATE OR REPLACE VIEW suspicious_activity AS
SELECT 
  se.event_type,
  se.wallet_address,
  p.username,
  se.ip_address,
  COUNT(*) as event_count,
  MAX(se.created_at) as last_event,
  se.event_details
FROM public.security_events se
LEFT JOIN public.profiles p ON se.user_id = p.id
WHERE se.severity IN ('error', 'critical')
  OR se.event_type LIKE '%failed%'
  OR se.event_type LIKE '%suspicious%'
GROUP BY se.event_type, se.wallet_address, p.username, se.ip_address, se.event_details
HAVING COUNT(*) > 3 -- Multiple failures
ORDER BY event_count DESC, last_event DESC;

-- View for nonce usage statistics
CREATE OR REPLACE VIEW nonce_usage_stats AS
SELECT 
  DATE_TRUNC('hour', created_at) as hour,
  COUNT(*) as nonces_used,
  COUNT(DISTINCT wallet_address) as unique_wallets,
  AVG(EXTRACT(EPOCH FROM (expires_at - created_at))) as avg_ttl_seconds
FROM public.auth_nonces
WHERE created_at >= NOW() - INTERVAL '24 hours'
GROUP BY DATE_TRUNC('hour', created_at)
ORDER BY hour DESC;

-- ===========================================
-- MAINTENANCE SCHEDULE (For Cron/Scheduled Jobs)
-- ===========================================

-- Schedule these functions to run periodically:
-- cleanup_expired_nonces() - Every 15 minutes
-- cleanup_expired_sessions() - Every hour

-- Example cron setup (if using pg_cron extension):
-- SELECT cron.schedule('cleanup-nonces', '*/15 * * * *', 'SELECT cleanup_expired_nonces();');
-- SELECT cron.schedule('cleanup-sessions', '0 * * * *', 'SELECT cleanup_expired_sessions();');

-- ===========================================
-- INITIAL DATA AND VERIFICATION
-- ===========================================

-- Update existing profiles to have auth_type
UPDATE public.profiles 
SET auth_type = 'siwe', security_level = 'standard' 
WHERE auth_type IS NULL;

-- Insert initial security event
INSERT INTO public.security_events (
  event_type,
  severity,
  event_details
) VALUES (
  'siwe_migration_complete',
  'info',
  jsonb_build_object(
    'migration_timestamp', NOW(),
    'tables_created', ARRAY['auth_nonces', 'security_events', 'user_sessions'],
    'profiles_updated', (SELECT COUNT(*) FROM public.profiles WHERE auth_type = 'siwe')
  )
);

-- ===========================================
-- VERIFICATION QUERIES
-- ===========================================

DO $$
BEGIN
  RAISE NOTICE '=== SIWE MIGRATION VERIFICATION ===';
  RAISE NOTICE 'Profiles with auth_type: %', (SELECT COUNT(*) FROM public.profiles WHERE auth_type IS NOT NULL);
  RAISE NOTICE 'Auth nonces table created: %', (SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'auth_nonces'));
  RAISE NOTICE 'Security events table created: %', (SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'security_events'));
  RAISE NOTICE 'User sessions table created: %', (SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_sessions'));
  RAISE NOTICE 'Security functions created: %', (SELECT COUNT(*) FROM pg_proc WHERE proname IN ('cleanup_expired_nonces', 'cleanup_expired_sessions', 'log_siwe_event'));
  RAISE NOTICE '=== SIWE MIGRATION COMPLETE ===';
END $$;

-- ===========================================
-- END OF SIWE MIGRATION
-- ===========================================