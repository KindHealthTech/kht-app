-- Migration: Add billing sessions, session analytics, and therapist profile fields
-- Created: 2025-08-03
-- Description: Adds missing tables and columns for therapist admin functionality

-- Add missing columns to therapist_profiles table
ALTER TABLE therapist_profiles 
ADD COLUMN IF NOT EXISTS hourly_rate VARCHAR DEFAULT '75.00';

ALTER TABLE therapist_profiles 
ADD COLUMN IF NOT EXISTS weekly_hours VARCHAR DEFAULT '40';

ALTER TABLE therapist_profiles 
ADD COLUMN IF NOT EXISTS preferred_schedule TEXT;

ALTER TABLE therapist_profiles 
ADD COLUMN IF NOT EXISTS emergency_contact TEXT;

ALTER TABLE therapist_profiles 
ADD COLUMN IF NOT EXISTS banking_info TEXT;

ALTER TABLE therapist_profiles 
ADD COLUMN IF NOT EXISTS tax_id VARCHAR;

ALTER TABLE therapist_profiles 
ADD COLUMN IF NOT EXISTS phone VARCHAR;

ALTER TABLE therapist_profiles 
ADD COLUMN IF NOT EXISTS address TEXT;

-- Create billing_sessions table
CREATE TABLE IF NOT EXISTS billing_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  therapist_user_id VARCHAR NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_time TIMESTAMP DEFAULT NOW(),
  end_time TIMESTAMP,
  duration VARCHAR, -- in minutes
  message_count VARCHAR DEFAULT '0',
  ai_tokens_used VARCHAR DEFAULT '0',
  therapist_rate VARCHAR DEFAULT '75.00', -- per hour rate
  calculated_payout VARCHAR DEFAULT '0.00',
  status VARCHAR CHECK (status IN ('active', 'completed', 'billed')) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create session_analytics table
CREATE TABLE IF NOT EXISTS session_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  user_satisfaction_score VARCHAR, -- 1-5 rating
  ai_response_quality VARCHAR, -- 1-5 rating
  therapist_engagement VARCHAR, -- 1-5 rating
  session_outcome VARCHAR CHECK (session_outcome IN ('resolved', 'ongoing', 'escalated', 'abandoned')),
  emergency_detected BOOLEAN DEFAULT FALSE,
  crisis_interventions VARCHAR DEFAULT '0',
  follow_up_required BOOLEAN DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_billing_sessions_therapist_user_id ON billing_sessions(therapist_user_id);
CREATE INDEX IF NOT EXISTS idx_billing_sessions_session_id ON billing_sessions(session_id);
CREATE INDEX IF NOT EXISTS idx_billing_sessions_status ON billing_sessions(status);
CREATE INDEX IF NOT EXISTS idx_session_analytics_session_id ON session_analytics(session_id);

-- Insert sample data for testing (optional)
-- This can be commented out in production
/*
INSERT INTO billing_sessions (session_id, therapist_user_id, duration, message_count, calculated_payout, status)
SELECT 
  cs.id as session_id,
  '23734111' as therapist_user_id, -- Replace with actual therapist user ID
  '60' as duration,
  '10' as message_count,
  '75.00' as calculated_payout,
  'completed' as status
FROM chat_sessions cs
WHERE cs.therapist_invite_token IS NOT NULL
LIMIT 3;
*/

-- Update any existing therapist profiles with default values
UPDATE therapist_profiles 
SET 
  hourly_rate = COALESCE(hourly_rate, '75.00'),
  weekly_hours = COALESCE(weekly_hours, '40')
WHERE hourly_rate IS NULL OR weekly_hours IS NULL;

COMMIT;