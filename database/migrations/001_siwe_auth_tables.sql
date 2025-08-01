-- SIWE Authentication Migration
-- This adds the required tables for SIWE authentication and security

-- Auth nonces table for replay attack prevention
CREATE TABLE IF NOT EXISTS auth_nonces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nonce TEXT NOT NULL,
  wallet_address TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  
  -- Indexes for performance
  CONSTRAINT unique_nonce_address UNIQUE (nonce, wallet_address)
);

CREATE INDEX IF NOT EXISTS idx_auth_nonces_expires_at ON auth_nonces (expires_at);
CREATE INDEX IF NOT EXISTS idx_auth_nonces_wallet_address ON auth_nonces (wallet_address);

-- Security events table for audit logging
CREATE TABLE IF NOT EXISTS security_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  user_id UUID REFERENCES profiles(id),
  wallet_address TEXT,
  ip_address TEXT,
  user_agent TEXT,
  device_fingerprint TEXT,
  event_details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_security_events_user_id ON security_events (user_id);
CREATE INDEX IF NOT EXISTS idx_security_events_wallet_address ON security_events (wallet_address);
CREATE INDEX IF NOT EXISTS idx_security_events_event_type ON security_events (event_type);
CREATE INDEX IF NOT EXISTS idx_security_events_created_at ON security_events (created_at DESC);

-- Security devices table for device tracking
CREATE TABLE IF NOT EXISTS security_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id),
  fingerprint TEXT NOT NULL,
  first_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_agent TEXT,
  trusted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  CONSTRAINT unique_user_fingerprint UNIQUE (user_id, fingerprint)
);

CREATE INDEX IF NOT EXISTS idx_security_devices_user_id ON security_devices (user_id);
CREATE INDEX IF NOT EXISTS idx_security_devices_fingerprint ON security_devices (fingerprint);

-- Update profiles table to include SIWE-specific fields
ALTER TABLE profiles 
  ADD COLUMN IF NOT EXISTS auth_type TEXT DEFAULT 'siwe',
  ADD COLUMN IF NOT EXISTS security_level TEXT DEFAULT 'standard',
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Create or replace function to automatically update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for profiles updated_at
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create trigger for security_devices updated_at  
DROP TRIGGER IF EXISTS update_security_devices_updated_at ON security_devices;
CREATE TRIGGER update_security_devices_updated_at
  BEFORE UPDATE ON security_devices
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security policies for new tables

-- Auth nonces - only accessible by service role
ALTER TABLE auth_nonces ENABLE ROW LEVEL SECURITY;
-- No policies needed - only service role should access this

-- Security events - users can only see their own events
ALTER TABLE security_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own security events" ON security_events
  FOR SELECT
  USING (user_id = (SELECT auth.uid()));

-- Security devices - users can only see their own devices
ALTER TABLE security_devices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own devices" ON security_devices
  FOR SELECT
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Users can update their own devices" ON security_devices
  FOR UPDATE
  USING (user_id = (SELECT auth.uid()));

-- Function to clean up expired nonces (should be called periodically)
CREATE OR REPLACE FUNCTION cleanup_expired_nonces()
RETURNS void AS $$
BEGIN
  DELETE FROM auth_nonces 
  WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant necessary permissions
GRANT SELECT, INSERT, DELETE ON auth_nonces TO service_role;
GRANT SELECT, INSERT ON security_events TO service_role;
GRANT SELECT, INSERT, UPDATE ON security_devices TO service_role;
GRANT EXECUTE ON FUNCTION cleanup_expired_nonces() TO service_role;

-- Comment on tables for documentation
COMMENT ON TABLE auth_nonces IS 'Stores SIWE authentication nonces to prevent replay attacks';
COMMENT ON TABLE security_events IS 'Audit log for security-related events';
COMMENT ON TABLE security_devices IS 'Tracks user devices for enhanced security';

COMMENT ON COLUMN auth_nonces.nonce IS 'Unique nonce used in SIWE message';
COMMENT ON COLUMN auth_nonces.expires_at IS 'When this nonce expires (typically 15 minutes)';
COMMENT ON COLUMN security_events.event_type IS 'Type of security event (siwe_auth_success, siwe_auth_error, etc.)';
COMMENT ON COLUMN security_devices.fingerprint IS 'Device fingerprint for identification';
COMMENT ON COLUMN security_devices.trusted IS 'Whether this device is trusted by the user';
