-- Table for SNAP applications
CREATE TABLE IF NOT EXISTS public.applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    phone TEXT,
    zip_code TEXT NOT NULL,
    address TEXT,
    household_size INTEGER NOT NULL,
    monthly_income NUMERIC,
    is_likely_eligible BOOLEAN DEFAULT FALSE,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

-- Policy: Allow anonymous insertions (for the MVP/wizard flow)
CREATE POLICY "Allow anonymous insertions" ON public.applications
    FOR INSERT WITH CHECK (true);

-- Policy: Allow service role to manage all (for background jobs/admin)
CREATE POLICY "Allow service role full access" ON public.applications
    USING (true);
