-- =====================================================
-- SECURITY ALIGNMENT MIGRATION
-- =====================================================
-- This migration aligns the security infrastructure with the enhanced wallet auth system
-- Run this to complete the security setup for Base App Store

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- SECURITY DEVICES TABLE (for enhanced wallet auth)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.security_devices (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  fingerprint TEXT NOT NULL,
  first_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  user_agent TEXT,
  trusted BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_fingerprint_length CHECK (length(fingerprint) >= 16),
  CONSTRAINT valid_dates CHECK (last_seen >= first_seen)
);

-- Create indexes for security_devices
CREATE INDEX IF NOT EXISTS idx_security_devices_user_id ON public.security_devices(user_id);
CREATE INDEX IF NOT EXISTS idx_security_devices_fingerprint ON public.security_devices(fingerprint);
CREATE INDEX IF NOT EXISTS idx_security_devices_trusted ON public.security_devices(trusted);
CREATE INDEX IF NOT EXISTS idx_security_devices_last_seen ON public.security_devices(last_seen DESC);

-- =====================================================
-- UPDATE EXISTING SECURITY_EVENTS TABLE
-- =====================================================
-- Add missing columns to align with enhanced auth system
ALTER TABLE public.security_events 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS wallet_address TEXT,
ADD COLUMN IF NOT EXISTS device_fingerprint TEXT;

-- Update the check constraint to include new event types
ALTER TABLE public.security_events DROP CONSTRAINT IF EXISTS security_events_event_type_check;
ALTER TABLE public.security_events ADD CONSTRAINT security_events_event_type_check 
CHECK (event_type IN (
    'intrusion_attempt',
    'rate_limit_exceeded', 
    'authentication_failure',
    'authentication_success',
    'authentication_error',
    'suspicious_activity',
    'validation_error',
    'session_invalidated',
    'device_added',
    'device_trusted'
));

-- Add indexes for new columns
CREATE INDEX IF NOT EXISTS idx_security_events_user_id ON public.security_events(user_id);
CREATE INDEX IF NOT EXISTS idx_security_events_wallet_address ON public.security_events(wallet_address);
CREATE INDEX IF NOT EXISTS idx_security_events_device_fingerprint ON public.security_events(device_fingerprint);

-- =====================================================
-- ADD SECURITY_LEVEL TO PROFILES
-- =====================================================
-- Add security_level column to profiles if it doesn't exist
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS security_level TEXT DEFAULT 'standard' 
CHECK (security_level IN ('standard', 'enhanced', 'high', 'maximum'));

-- Create index for security level
CREATE INDEX IF NOT EXISTS idx_profiles_security_level ON public.profiles(security_level);

-- =====================================================
-- ROW LEVEL SECURITY POLICIES
-- =====================================================

-- Enable RLS on security_devices
ALTER TABLE public.security_devices ENABLE ROW LEVEL SECURITY;

-- Security devices policies
DROP POLICY IF EXISTS "Users can view their own devices" ON public.security_devices;
CREATE POLICY "Users can view their own devices" ON public.security_devices
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role can insert devices" ON public.security_devices;
CREATE POLICY "Service role can insert devices" ON public.security_devices
  FOR INSERT WITH CHECK (
    auth.jwt() ->> 'role' = 'service_role'
    OR auth.uid() = user_id
  );

DROP POLICY IF EXISTS "Users can update their own devices" ON public.security_devices;
CREATE POLICY "Users can update their own devices" ON public.security_devices
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own devices" ON public.security_devices;
CREATE POLICY "Users can delete their own devices" ON public.security_devices
  FOR DELETE USING (auth.uid() = user_id);

-- Update security_events policies to include new columns
DROP POLICY IF EXISTS "Service role can insert security events" ON public.security_events;
CREATE POLICY "Service role can insert security events" ON public.security_events
  FOR INSERT WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- =====================================================
-- ENHANCED SECURITY FUNCTIONS
-- =====================================================

-- Function to get user security summary
CREATE OR REPLACE FUNCTION get_user_security_summary(user_uuid UUID)
RETURNS TABLE (
    total_devices INTEGER,
    trusted_devices INTEGER,
    last_login TIMESTAMP WITH TIME ZONE,
    security_events_24h BIGINT,
    security_level TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        (SELECT COUNT(*)::INTEGER FROM public.security_devices WHERE user_id = user_uuid),
        (SELECT COUNT(*)::INTEGER FROM public.security_devices WHERE user_id = user_uuid AND trusted = true),
        (SELECT MAX(last_seen) FROM public.security_devices WHERE user_id = user_uuid),
        (SELECT COUNT(*) FROM public.security_events WHERE user_id = user_uuid AND timestamp >= NOW() - INTERVAL '24 hours'),
        (SELECT profiles.security_level FROM public.profiles WHERE id = user_uuid)
    ;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to add or update device fingerprint
CREATE OR REPLACE FUNCTION upsert_device_fingerprint(
    user_uuid UUID,
    fingerprint_value TEXT,
    user_agent_value TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    device_id UUID;
BEGIN
    -- Try to update existing device
    UPDATE public.security_devices 
    SET 
        last_seen = NOW(),
        user_agent = COALESCE(user_agent_value, user_agent),
        updated_at = NOW()
    WHERE user_id = user_uuid AND fingerprint = fingerprint_value
    RETURNING id INTO device_id;
    
    -- If no existing device, insert new one
    IF device_id IS NULL THEN
        INSERT INTO public.security_devices (
            user_id,
            fingerprint,
            user_agent,
            trusted,
            first_seen,
            last_seen
        ) VALUES (
            user_uuid,
            fingerprint_value,
            user_agent_value,
            false, -- New devices start untrusted
            NOW(),
            NOW()
        )
        RETURNING id INTO device_id;
        
        -- Log new device event
        INSERT INTO public.security_events (
            event_type,
            severity,
            client_fingerprint,
            ip_address,
            user_agent,
            user_id,
            device_fingerprint,
            details
        ) VALUES (
            'device_added',
            'low',
            fingerprint_value,
            '127.0.0.1', -- Will be updated by application
            user_agent_value,
            user_uuid,
            fingerprint_value,
            jsonb_build_object(
                'action', 'new_device_registered',
                'trusted', false
            )
        );
    END IF;
    
    RETURN device_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to trust/untrust a device
CREATE OR REPLACE FUNCTION update_device_trust_status(
    device_uuid UUID,
    user_uuid UUID,
    trust_status BOOLEAN
)
RETURNS BOOLEAN AS $$
DECLARE
    updated_count INTEGER;
BEGIN
    UPDATE public.security_devices 
    SET 
        trusted = trust_status,
        updated_at = NOW()
    WHERE id = device_uuid AND user_id = user_uuid;
    
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    
    IF updated_count > 0 THEN
        -- Log trust change event
        INSERT INTO public.security_events (
            event_type,
            severity,
            client_fingerprint,
            ip_address,
            user_agent,
            user_id,
            device_fingerprint,
            details
        ) VALUES (
            'device_trusted',
            'low',
            (SELECT fingerprint FROM public.security_devices WHERE id = device_uuid),
            '127.0.0.1',
            'System',
            user_uuid,
            (SELECT fingerprint FROM public.security_devices WHERE id = device_uuid),
            jsonb_build_object(
                'action', 'trust_status_changed',
                'trusted', trust_status,
                'device_id', device_uuid
            )
        );
        
        RETURN true;
    END IF;
    
    RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to clean up old device records
CREATE OR REPLACE FUNCTION cleanup_old_devices(days_inactive INTEGER DEFAULT 90)
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM public.security_devices 
    WHERE last_seen < NOW() - (days_inactive || ' days')::INTERVAL
    AND trusted = false; -- Only delete untrusted old devices
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- ENHANCED SECURITY VIEWS
-- =====================================================

-- User security dashboard view
CREATE OR REPLACE VIEW user_security_dashboard AS
SELECT 
    p.id as user_id,
    p.wallet_address,
    p.display_name,
    p.security_level,
    (SELECT COUNT(*) FROM public.security_devices sd WHERE sd.user_id = p.id) as total_devices,
    (SELECT COUNT(*) FROM public.security_devices sd WHERE sd.user_id = p.id AND sd.trusted = true) as trusted_devices,
    (SELECT MAX(sd.last_seen) FROM public.security_devices sd WHERE sd.user_id = p.id) as last_activity,
    (SELECT COUNT(*) FROM public.security_events se WHERE se.user_id = p.id AND se.timestamp >= NOW() - INTERVAL '24 hours') as events_24h,
    (SELECT COUNT(*) FROM public.security_events se WHERE se.user_id = p.id AND se.severity IN ('high', 'critical') AND se.timestamp >= NOW() - INTERVAL '7 days') as high_risk_events_7d
FROM public.profiles p;

-- Device activity summary view
CREATE OR REPLACE VIEW device_activity_summary AS
SELECT 
    sd.*,
    p.wallet_address,
    p.display_name,
    (SELECT COUNT(*) FROM public.security_events se WHERE se.device_fingerprint = sd.fingerprint AND se.timestamp >= NOW() - INTERVAL '24 hours') as events_24h
FROM public.security_devices sd
JOIN public.profiles p ON p.id = sd.user_id
ORDER BY sd.last_seen DESC;

-- =====================================================
-- TRIGGERS FOR AUTOMATIC UPDATES
-- =====================================================

-- Function to update security level based on features enabled
CREATE OR REPLACE FUNCTION update_user_security_level()
RETURNS TRIGGER AS $$
DECLARE
    device_count INTEGER;
    new_level TEXT;
BEGIN
    -- Count devices for this user
    SELECT COUNT(*) INTO device_count 
    FROM public.security_devices 
    WHERE user_id = NEW.user_id;
    
    -- Determine security level based on device tracking
    IF device_count > 0 THEN
        new_level := 'enhanced';
    ELSE
        new_level := 'standard';
    END IF;
    
    -- Update profile security level
    UPDATE public.profiles 
    SET security_level = new_level 
    WHERE id = NEW.user_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update security level when devices change
DROP TRIGGER IF EXISTS update_security_level_on_device_change ON public.security_devices;
CREATE TRIGGER update_security_level_on_device_change
    AFTER INSERT OR DELETE ON public.security_devices
    FOR EACH ROW EXECUTE FUNCTION update_user_security_level();

-- Update timestamp trigger for security_devices
CREATE OR REPLACE FUNCTION update_security_devices_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_security_devices_updated_at ON public.security_devices;
CREATE TRIGGER update_security_devices_updated_at
    BEFORE UPDATE ON public.security_devices
    FOR EACH ROW EXECUTE FUNCTION update_security_devices_timestamp();

-- =====================================================
-- DATA MIGRATION AND CLEANUP
-- =====================================================

-- Clean up any invalid fingerprints in existing data
UPDATE public.security_events 
SET client_fingerprint = COALESCE(client_fingerprint, 'legacy_' || EXTRACT(epoch FROM timestamp)::TEXT)
WHERE length(COALESCE(client_fingerprint, '')) < 16;

-- =====================================================
-- GRANTS AND PERMISSIONS
-- =====================================================

-- Grant necessary permissions for service role
GRANT ALL ON public.security_devices TO service_role;
GRANT ALL ON public.security_events TO service_role;
GRANT EXECUTE ON FUNCTION get_user_security_summary TO service_role;
GRANT EXECUTE ON FUNCTION upsert_device_fingerprint TO service_role;
GRANT EXECUTE ON FUNCTION update_device_trust_status TO service_role;

-- Grant read permissions for authenticated users
GRANT SELECT ON user_security_dashboard TO authenticated;
GRANT SELECT ON device_activity_summary TO authenticated;

-- =====================================================
-- VALIDATION AND TESTING
-- =====================================================

-- Insert test data to validate the setup
DO $$
DECLARE
    test_user_id UUID;
BEGIN
    -- Only insert if no test data exists
    IF NOT EXISTS (SELECT 1 FROM public.security_events WHERE details->>'test' = 'security_migration') THEN
        
        INSERT INTO public.security_events (
            event_type,
            severity,
            client_fingerprint,
            ip_address,
            user_agent,
            details
        ) VALUES (
            'validation_error',
            'low',
            'test_migration_12345', -- Exactly 16 characters minimum
            '127.0.0.1',
            'Security Migration Validator',
            jsonb_build_object(
                'test', 'security_migration',
                'version', '2.0.0',
                'tables_created', ARRAY['security_devices'],
                'functions_created', ARRAY['get_user_security_summary', 'upsert_device_fingerprint', 'update_device_trust_status'],
                'views_created', ARRAY['user_security_dashboard', 'device_activity_summary'],
                'timestamp', NOW()
            )
        );
        
        RAISE NOTICE 'Security alignment validation record inserted successfully';
    END IF;
END $$;

-- =====================================================
-- COMMENTS AND DOCUMENTATION
-- =====================================================

COMMENT ON TABLE public.security_devices IS 'User device tracking for enhanced wallet authentication';
COMMENT ON COLUMN public.security_devices.fingerprint IS 'Unique device fingerprint for identification';
COMMENT ON COLUMN public.security_devices.trusted IS 'Whether this device is trusted by the user';

COMMENT ON FUNCTION get_user_security_summary IS 'Get comprehensive security metrics for a specific user';
COMMENT ON FUNCTION upsert_device_fingerprint IS 'Add new device or update existing device last seen time';
COMMENT ON FUNCTION update_device_trust_status IS 'Change trust status of a user device';

COMMENT ON VIEW user_security_dashboard IS 'Comprehensive security overview for all users';
COMMENT ON VIEW device_activity_summary IS 'Device activity with associated user information';

-- =====================================================
-- COMPLETION MESSAGE
-- =====================================================

DO $$
BEGIN
    RAISE NOTICE '🔐 SECURITY ALIGNMENT MIGRATION COMPLETED! 🔐';
    RAISE NOTICE '';
    RAISE NOTICE 'Created:';
    RAISE NOTICE '✅ security_devices table - User device tracking';
    RAISE NOTICE '✅ Enhanced security_events table - Added user_id, wallet_address, device_fingerprint';
    RAISE NOTICE '✅ security_level column in profiles - Track user security level';
    RAISE NOTICE '✅ Enhanced security functions - Device management and user summaries';
    RAISE NOTICE '✅ Security views - Dashboard and activity monitoring';
    RAISE NOTICE '✅ RLS policies - Secure access control';
    RAISE NOTICE '✅ Triggers - Automatic security level updates';
    RAISE NOTICE '';
    RAISE NOTICE 'Your enhanced wallet authentication system is now fully aligned!';
    RAISE NOTICE 'Test the system by connecting a wallet with enhanced security features.';
    RAISE NOTICE '';
    RAISE NOTICE 'Next steps:';
    RAISE NOTICE '1. Test wallet connection with enhanced authentication';
    RAISE NOTICE '2. Verify device fingerprinting in security dashboard';
    RAISE NOTICE '3. Check security level upgrades are working';
    RAISE NOTICE '4. Monitor security events for proper logging';
END $$;
