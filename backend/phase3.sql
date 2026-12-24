-- A pending review is not a reservation. Only the authenticated API can consume it.
DO $migration$
BEGIN
    CREATE TABLE IF NOT EXISTS chat_reviews (
        user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        review_id uuid NOT NULL DEFAULT gen_random_uuid(),
        expires_at timestamptz NOT NULL DEFAULT now() + interval '10 minutes',
        details jsonb NOT NULL
    );
    ALTER TABLE chat_reviews ENABLE ROW LEVEL SECURITY;
END
$migration$;
