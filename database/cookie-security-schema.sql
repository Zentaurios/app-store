-- ===========================================
-- COOKIE MANAGEMENT & SECURITY SETTINGS SCHEMA
-- ===========================================
-- Secure implementation with RLS and audit trails
-- Execute after main schema.sql
-- ===========================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ===========================================
-- COOKIE PREFERENCES TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS public.cookie_preferences (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Cookie category preferences (JSONB for flexibility and security)
  preferences JSONB NOT NULL DEFAULT '{
    "necessary": true,
    "functional": false,
    "analytics": false,
    "marketing": false,
    "personalization": false
  }'::JSONB,
  
  -- Consent tracking
  consent_version VARCHAR(20) NOT NULL DEFAULT '1.0',
  consent_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Legal compliance
  ip_address INET,
  user_agent TEXT,
  consent_method VARCHAR(50) DEFAULT 'banner' CHECK (consent_method IN ('banner', 'settings', 'api', 'import')),
  
  -- Security
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraint: One preference record per user
  UNIQUE(user_id)
);

-- Security: Enable RLS
ALTER TABLE public.cookie_preferences ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own cookie preferences" ON public.cookie_preferences
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own cookie preferences" ON public.cookie_preferences
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    preferences IS NOT NULL AND
    jsonb_typeof(preferences) = 'object'
  );

CREATE POLICY "Users can update their own cookie preferences" ON public.cookie_preferences
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id AND
    preferences IS NOT NULL AND
    jsonb_typeof(preferences) = 'object' AND
    (preferences->>'necessary')::boolean = true -- Necessary cookies cannot be disabled
  );

CREATE POLICY "Users can delete their own cookie preferences" ON public.cookie_preferences
  FOR DELETE USING (auth.uid() = user_id);

-- ===========================================
-- SECURITY SETTINGS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS public.security_settings (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Two-Factor Authentication
  two_fa_enabled BOOLEAN DEFAULT FALSE,
  two_fa_secret TEXT, -- Encrypted TOTP secret
  two_fa_backup_codes TEXT[], -- Encrypted backup codes
  two_fa_last_used TIMESTAMP WITH TIME ZONE,
  
  -- Session Management
  session_timeout_minutes INTEGER DEFAULT 480 CHECK (session_timeout_minutes BETWEEN 5 AND 43200), -- 5 min to 30 days
  max_concurrent_sessions INTEGER DEFAULT 5 CHECK (max_concurrent_sessions BETWEEN 1 AND 20),
  remember_me_enabled BOOLEAN DEFAULT TRUE,
  auto_logout_enabled BOOLEAN DEFAULT FALSE,
  
  -- Privacy Controls
  data_retention_days INTEGER DEFAULT 365 CHECK (data_retention_days BETWEEN 30 AND 2555), -- 30 days to 7 years
  data_sharing_enabled BOOLEAN DEFAULT FALSE,
  analytics_opt_in BOOLEAN DEFAULT FALSE,
  marketing_opt_in BOOLEAN DEFAULT FALSE,
  
  -- Security Notifications
  security_notifications BOOLEAN DEFAULT TRUE,
  login_notifications BOOLEAN DEFAULT TRUE,
  suspicious_activity_notifications BOOLEAN DEFAULT TRUE,
  
  -- Wallet Security
  wallet_connection_timeout_minutes INTEGER DEFAULT 60 CHECK (wallet_connection_timeout_minutes BETWEEN 5 AND 1440),
  require_wallet_confirmation BOOLEAN DEFAULT TRUE,
  wallet_transaction_notifications BOOLEAN DEFAULT TRUE,
  
  -- Privacy Level (affects multiple settings)
  privacy_level VARCHAR(20) DEFAULT 'balanced' CHECK (privacy_level IN ('strict', 'balanced', 'convenience')),
  
  -- Security metadata
  security_score INTEGER DEFAULT 50 CHECK (security_score BETWEEN 0 AND 100),
  last_security_review TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraint: One settings record per user
  UNIQUE(user_id)
);

-- Security: Enable RLS
ALTER TABLE public.security_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies with enhanced security
CREATE POLICY "Users can view their own security settings" ON public.security_settings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own security settings" ON public.security_settings
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    session_timeout_minutes BETWEEN 5 AND 43200 AND
    max_concurrent_sessions BETWEEN 1 AND 20
  );

CREATE POLICY "Users can update their own security settings" ON public.security_settings
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id AND
    session_timeout_minutes BETWEEN 5 AND 43200 AND
    max_concurrent_sessions BETWEEN 1 AND 20 AND
    data_retention_days BETWEEN 30 AND 2555
  );

-- ===========================================
-- USER ACTIVITY LOG TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS public.user_activity_log (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- Activity Classification
  activity_type VARCHAR(50) NOT NULL CHECK (activity_type IN (
    'cookie_preferences_updated',
    'security_settings_updated',
    'login_success',
    'login_failed',
    'logout',
    'password_changed',
    'two_fa_enabled',
    'two_fa_disabled',
    'wallet_connected',
    'wallet_disconnected',
    'suspicious_activity',
    'data_export_requested',
    'data_deletion_requested',
    'consent_given',
    'consent_withdrawn'
  )),
  
  -- Activity Details
  details JSONB,
  resource_type VARCHAR(50),
  resource_id UUID,
  
  -- Security Context
  ip_address INET NOT NULL,
  user_agent TEXT,
  session_id UUID,
  
  -- Risk Assessment
  risk_level VARCHAR(20) DEFAULT 'low' CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
  
  -- Geolocation (optional)
  country_code VARCHAR(2),
  city VARCHAR(100),
  
  -- Timestamp
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Security: Enable RLS
ALTER TABLE public.user_activity_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Users can only view their own activity
CREATE POLICY "Users can view their own activity log" ON public.user_activity_log
  FOR SELECT USING (auth.uid() = user_id);

-- Only system can insert activity logs
CREATE POLICY "System can insert activity logs" ON public.user_activity_log
  FOR INSERT WITH CHECK (true); -- Handled by secure server functions

-- ===========================================
-- SECURITY CONFLICTS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS public.security_conflicts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Conflict Details
  conflict_type VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  severity VARCHAR(20) DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  
  -- Resolution
  resolution_status VARCHAR(20) DEFAULT 'pending' CHECK (resolution_status IN ('pending', 'resolved', 'ignored', 'auto_resolved')),
  resolution_action TEXT,
  resolved_at TIMESTAMP WITH TIME ZONE,
  
  -- Auto-detection metadata
  detected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_notified TIMESTAMP WITH TIME ZONE,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Security: Enable RLS
ALTER TABLE public.security_conflicts ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own security conflicts" ON public.security_conflicts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can manage security conflicts" ON public.security_conflicts
  FOR ALL USING (true); -- Handled by secure server functions

-- ===========================================
-- DATA EXPORT REQUESTS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS public.data_export_requests (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Request Details
  export_type VARCHAR(50) NOT NULL CHECK (export_type IN (
    'full_profile',
    'cookie_preferences',
    'security_settings',
    'activity_log',
    'app_data'
  )),
  
  -- Export Format
  format VARCHAR(20) DEFAULT 'json' CHECK (format IN ('json', 'csv', 'xml')),
  
  -- Processing Status
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'expired')),
  
  -- File Information
  file_path TEXT,
  file_size BIGINT,
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '7 days'),
  
  -- Metadata
  ip_address INET NOT NULL,
  user_agent TEXT,
  
  -- Timestamps
  requested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  processed_at TIMESTAMP WITH TIME ZONE,
  downloaded_at TIMESTAMP WITH TIME ZONE
);

-- Security: Enable RLS
ALTER TABLE public.data_export_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own export requests" ON public.data_export_requests
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create export requests" ON public.data_export_requests
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ===========================================
-- COMPLIANCE AUDIT TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS public.compliance_audit (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  
  -- Audit Details
  audit_type VARCHAR(50) NOT NULL CHECK (audit_type IN (
    'gdpr_compliance',
    'ccpa_compliance',
    'cookie_audit',
    'security_audit',
    'data_retention_audit'
  )),
  
  -- Scope
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  table_name VARCHAR(100),
  
  -- Compliance Status
  compliance_status VARCHAR(20) NOT NULL CHECK (compliance_status IN (
    'compliant',
    'non_compliant',
    'warning',
    'under_review'
  )),
  
  -- Details
  findings JSONB,
  recommendations JSONB,
  
  -- Metadata
  auditor_id UUID,
  audit_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Security: Enable RLS
ALTER TABLE public.compliance_audit ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Admin only access
CREATE POLICY "Admin only compliance audit access" ON public.compliance_audit
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ===========================================
-- SECURITY FUNCTIONS
-- ===========================================

-- Function to calculate security score
CREATE OR REPLACE FUNCTION calculate_security_score(user_uuid UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  score INTEGER := 0;
  settings RECORD;
BEGIN
  -- Get user's security settings
  SELECT * INTO settings
  FROM public.security_settings
  WHERE user_id = user_uuid;
  
  IF NOT FOUND THEN
    RETURN 0;
  END IF;
  
  -- Base score
  score := 20;
  
  -- Two-FA enabled (+30 points)
  IF settings.two_fa_enabled THEN
    score := score + 30;
  END IF;
  
  -- Session timeout reasonable (+10 points)
  IF settings.session_timeout_minutes <= 120 THEN
    score := score + 10;
  END IF;
  
  -- Limited concurrent sessions (+10 points)
  IF settings.max_concurrent_sessions <= 3 THEN
    score := score + 10;
  END IF;
  
  -- Security notifications enabled (+10 points)
  IF settings.security_notifications THEN
    score := score + 10;
  END IF;
  
  -- Privacy-focused settings (+10 points)
  IF NOT settings.data_sharing_enabled AND NOT settings.marketing_opt_in THEN
    score := score + 10;
  END IF;
  
  -- Strict privacy level (+10 points)
  IF settings.privacy_level = 'strict' THEN
    score := score + 10;
  END IF;
  
  RETURN LEAST(score, 100);
END;
$$;

-- Function to detect security conflicts
CREATE OR REPLACE FUNCTION detect_security_conflicts(user_uuid UUID)
RETURNS TABLE(conflict_type TEXT, description TEXT, severity TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  cookie_prefs RECORD;
  security_sets RECORD;
BEGIN
  -- Get user preferences
  SELECT * INTO cookie_prefs
  FROM public.cookie_preferences
  WHERE user_id = user_uuid;
  
  SELECT * INTO security_sets
  FROM public.security_settings
  WHERE user_id = user_uuid;
  
  -- Check for conflicts
  
  -- Conflict: Remember me enabled but functional cookies disabled
  IF security_sets.remember_me_enabled AND NOT (cookie_prefs.preferences->>'functional')::boolean THEN
    RETURN QUERY SELECT 
      'remember_me_functional_conflict'::TEXT,
      'Remember me is enabled but functional cookies are disabled. This may prevent the remember me feature from working properly.'::TEXT,
      'medium'::TEXT;
  END IF;
  
  -- Conflict: Analytics disabled but analytics opt-in enabled
  IF security_sets.analytics_opt_in AND NOT (cookie_prefs.preferences->>'analytics')::boolean THEN
    RETURN QUERY SELECT
      'analytics_conflict'::TEXT,
      'Analytics opt-in is enabled but analytics cookies are disabled. No analytics data will be collected.'::TEXT,
      'low'::TEXT;
  END IF;
  
  -- Conflict: Marketing opt-in but marketing cookies disabled
  IF security_sets.marketing_opt_in AND NOT (cookie_prefs.preferences->>'marketing')::boolean THEN
    RETURN QUERY SELECT
      'marketing_conflict'::TEXT,
      'Marketing opt-in is enabled but marketing cookies are disabled. You may not receive personalized marketing content.'::TEXT,
      'low'::TEXT;
  END IF;
  
  -- Conflict: Strict privacy but convenience features enabled
  IF security_sets.privacy_level = 'strict' AND security_sets.remember_me_enabled THEN
    RETURN QUERY SELECT
      'strict_privacy_convenience_conflict'::TEXT,
      'Privacy level is set to strict but convenience features like remember me are enabled. Consider disabling convenience features for maximum privacy.'::TEXT,
      'medium'::TEXT;
  END IF;
  
  -- Conflict: Long session timeout with high security requirements
  IF security_sets.session_timeout_minutes > 480 AND security_sets.two_fa_enabled THEN
    RETURN QUERY SELECT
      'long_session_security_conflict'::TEXT,
      'Session timeout is longer than 8 hours. Consider reducing for better security, especially with 2FA enabled.'::TEXT,
      'low'::TEXT;
  END IF;
  
END;
$$;

-- Function to encrypt sensitive data
CREATE OR REPLACE FUNCTION encrypt_sensitive_data(data TEXT, user_uuid UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Use pgcrypto to encrypt with user-specific key
  RETURN encode(
    pgp_sym_encrypt(
      data,
      user_uuid::TEXT || ':' || extract(epoch from now())::TEXT
    ),
    'base64'
  );
END;
$$;

-- Function to decrypt sensitive data
CREATE OR REPLACE FUNCTION decrypt_sensitive_data(encrypted_data TEXT, user_uuid UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Decrypt with user-specific key
  RETURN pgp_sym_decrypt(
    decode(encrypted_data, 'base64'),
    user_uuid::TEXT || ':' || extract(epoch from now())::TEXT
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN NULL;
END;
$$;

-- ===========================================
-- TRIGGERS FOR AUTOMATED UPDATES
-- ===========================================

-- Update updated_at timestamp
CREATE TRIGGER update_cookie_preferences_updated_at 
  BEFORE UPDATE ON public.cookie_preferences
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_security_settings_updated_at 
  BEFORE UPDATE ON public.security_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Log security setting changes
CREATE OR REPLACE FUNCTION log_security_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.user_activity_log (
    user_id,
    activity_type,
    details,
    resource_type,
    resource_id,
    ip_address,
    user_agent,
    risk_level
  ) VALUES (
    NEW.user_id,
    TG_TABLE_NAME || '_updated',
    jsonb_build_object(
      'changes', to_jsonb(NEW) - to_jsonb(OLD),
      'previous_values', to_jsonb(OLD)
    ),
    TG_TABLE_NAME,
    NEW.id,
    inet_client_addr(),
    current_setting('application_name', true),
    'low'
  );
  
  RETURN NEW;
END;
$$;

-- Create triggers for logging
CREATE TRIGGER log_cookie_preference_changes
  AFTER UPDATE ON public.cookie_preferences
  FOR EACH ROW EXECUTE FUNCTION log_security_changes();

CREATE TRIGGER log_security_setting_changes
  AFTER UPDATE ON public.security_settings
  FOR EACH ROW EXECUTE FUNCTION log_security_changes();

-- ===========================================
-- INDEXES FOR PERFORMANCE
-- ===========================================

-- Cookie Preferences
CREATE INDEX IF NOT EXISTS idx_cookie_preferences_user_id ON public.cookie_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_cookie_preferences_consent_date ON public.cookie_preferences(consent_date);
CREATE INDEX IF NOT EXISTS idx_cookie_preferences_preferences_gin ON public.cookie_preferences USING GIN(preferences);

-- Security Settings
CREATE INDEX IF NOT EXISTS idx_security_settings_user_id ON public.security_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_security_settings_privacy_level ON public.security_settings(privacy_level);
CREATE INDEX IF NOT EXISTS idx_security_settings_two_fa ON public.security_settings(two_fa_enabled) WHERE two_fa_enabled = true;

-- Activity Log
CREATE INDEX IF NOT EXISTS idx_user_activity_log_user_id ON public.user_activity_log(user_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_log_activity_type ON public.user_activity_log(activity_type);
CREATE INDEX IF NOT EXISTS idx_user_activity_log_created_at ON public.user_activity_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_activity_log_risk_level ON public.user_activity_log(risk_level) WHERE risk_level IN ('high', 'critical');

-- Security Conflicts
CREATE INDEX IF NOT EXISTS idx_security_conflicts_user_id ON public.security_conflicts(user_id);
CREATE INDEX IF NOT EXISTS idx_security_conflicts_status ON public.security_conflicts(resolution_status) WHERE resolution_status = 'pending';

-- Data Export Requests
CREATE INDEX IF NOT EXISTS idx_data_export_requests_user_id ON public.data_export_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_data_export_requests_status ON public.data_export_requests(status);
CREATE INDEX IF NOT EXISTS idx_data_export_requests_expires_at ON public.data_export_requests(expires_at) WHERE status = 'completed';

-- ===========================================
-- INITIAL SECURITY SETTINGS FUNCTION
-- ===========================================

-- Function to create default security settings for new users
CREATE OR REPLACE FUNCTION create_default_security_settings(user_uuid UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Insert default cookie preferences
  INSERT INTO public.cookie_preferences (
    user_id,
    preferences,
    consent_version,
    ip_address,
    user_agent,
    consent_method
  ) VALUES (
    user_uuid,
    '{
      "necessary": true,
      "functional": false,
      "analytics": false,
      "marketing": false,
      "personalization": false
    }'::JSONB,
    '1.0',
    inet_client_addr(),
    current_setting('application_name', true),
    'auto'
  ) ON CONFLICT (user_id) DO NOTHING;
  
  -- Insert default security settings
  INSERT INTO public.security_settings (
    user_id,
    privacy_level,
    security_score
  ) VALUES (
    user_uuid,
    'balanced',
    calculate_security_score(user_uuid)
  ) ON CONFLICT (user_id) DO NOTHING;
  
  -- Log the initial setup
  INSERT INTO public.user_activity_log (
    user_id,
    activity_type,
    details,
    ip_address,
    user_agent,
    risk_level
  ) VALUES (
    user_uuid,
    'security_settings_initialized',
    jsonb_build_object('initial_setup', true),
    inet_client_addr(),
    current_setting('application_name', true),
    'low'
  );
END;
$$;

-- ===========================================
-- CLEANUP AND MAINTENANCE
-- ===========================================

-- Function to clean up expired data export requests
CREATE OR REPLACE FUNCTION cleanup_expired_exports()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM public.data_export_requests
  WHERE status = 'completed' AND expires_at < NOW();
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;

-- Function to purge old activity logs based on user retention settings
CREATE OR REPLACE FUNCTION purge_old_activity_logs()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM public.user_activity_log
  WHERE created_at < NOW() - INTERVAL '1 day' * (
    SELECT COALESCE(
      (SELECT data_retention_days FROM public.security_settings WHERE user_id = user_activity_log.user_id),
      365
    )
  );
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;

-- ===========================================
-- VERIFICATION AND SECURITY CHECKS
-- ===========================================

-- Verify RLS is enabled on all tables
DO $$
DECLARE
  table_record RECORD;
BEGIN
  FOR table_record IN 
    SELECT tablename FROM pg_tables 
    WHERE schemaname = 'public' 
    AND tablename IN ('cookie_preferences', 'security_settings', 'user_activity_log', 'security_conflicts', 'data_export_requests', 'compliance_audit')
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_tables 
      WHERE schemaname = 'public' 
      AND tablename = table_record.tablename 
      AND rowsecurity = true
    ) THEN
      RAISE EXCEPTION 'RLS not enabled on table: %', table_record.tablename;
    END IF;
  END LOOP;
END $$;

-- ===========================================
-- END OF SCHEMA
-- ===========================================