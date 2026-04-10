-- Migration: Admin and Truck Claiming
-- Adds is_admin field to profiles, claiming fields to trucks,
-- and creates truck_claim_requests table

-- ===========================================
-- ADD ADMIN FLAG TO PROFILES
-- ===========================================

ALTER TABLE profiles ADD COLUMN is_admin boolean DEFAULT false NOT NULL;

-- ===========================================
-- MODIFY TRUCKS TABLE FOR CLAIMING
-- ===========================================

-- Allow owner_id to be null for seeded trucks
ALTER TABLE trucks ALTER COLUMN owner_id DROP NOT NULL;

-- Add claiming fields
ALTER TABLE trucks ADD COLUMN claimed boolean DEFAULT false NOT NULL;
ALTER TABLE trucks ADD COLUMN seeded_by text;

-- Update existing trucks to be claimed (they already have owners)
UPDATE trucks SET claimed = true WHERE owner_id IS NOT NULL;

-- Update trucks policy to allow reading unclaimed trucks (seeded by admin)
DROP POLICY IF EXISTS "Anyone can read active trucks" ON trucks;
CREATE POLICY "Anyone can read active trucks"
  ON trucks FOR SELECT
  USING (is_active = true OR owner_id IS NULL);

-- ===========================================
-- CREATE TRUCK CLAIM REQUESTS TABLE
-- ===========================================

CREATE TABLE truck_claim_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  truck_id uuid NOT NULL REFERENCES trucks(id) ON DELETE CASCADE,
  claimant_name text NOT NULL,
  claimant_email text NOT NULL,
  claimant_phone text,
  message text,
  status text NOT NULL CHECK (status IN ('pending', 'approved', 'denied')) DEFAULT 'pending',
  admin_note text,
  created_at timestamptz DEFAULT now() NOT NULL,
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES profiles(id) ON DELETE SET NULL
);

-- Enable RLS
ALTER TABLE truck_claim_requests ENABLE ROW LEVEL SECURITY;

-- Anyone can create a claim request (no auth required to submit a claim)
CREATE POLICY "Anyone can create claim requests"
  ON truck_claim_requests FOR INSERT
  WITH CHECK (true);

-- Index for fast lookup of pending claims
CREATE INDEX idx_claim_requests_status ON truck_claim_requests (status);

-- Index for looking up claims by truck
CREATE INDEX idx_claim_requests_truck_id ON truck_claim_requests (truck_id);

-- ===========================================
-- ADD REAL-TIME FOR CLAIM REQUESTS (ADMIN)
-- ===========================================

-- Note: Admin will use service role key to read claims, so no RLS for select.
-- Real-time can be enabled if needed for admin dashboard live updates.
