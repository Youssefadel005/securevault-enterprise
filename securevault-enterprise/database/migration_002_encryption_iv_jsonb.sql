-- Migration: change encryption_iv to JSONB for idiomatic storage
-- Only run if your table already exists and uses TEXT for this column.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'documents' AND column_name = 'encryption_iv' AND data_type = 'text'
    ) THEN
        ALTER TABLE documents ALTER COLUMN encryption_iv TYPE JSONB USING encryption_iv::JSONB;
    END IF;
END
$$;
