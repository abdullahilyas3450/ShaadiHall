-- Run once on existing databases, before deploying the new API.
-- Existing overlaps must be resolved by the operator. Never discard a reservation.
DO $migration$
BEGIN
    CREATE EXTENSION IF NOT EXISTS btree_gist;
    IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid = 'bookings'::regclass
                   AND conname = 'booking_positive_duration') THEN
        ALTER TABLE bookings ADD CONSTRAINT booking_positive_duration CHECK (end_time > start_time);
    END IF;
    IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid = 'bookings'::regclass
                   AND conname = 'booking_no_overlap') THEN
        ALTER TABLE bookings ADD CONSTRAINT booking_no_overlap
        EXCLUDE USING gist (hall_id WITH =, tstzrange(start_time, end_time, '[)') WITH &&)
        WHERE (status <> 'cancelled');
    END IF;
    CREATE INDEX IF NOT EXISTS bookings_customer_start ON bookings(user_id, start_time DESC);
    CREATE TABLE IF NOT EXISTS chat_memory (
        user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        turns jsonb NOT NULL DEFAULT '[]'::jsonb
    );
    ALTER TABLE chat_memory ENABLE ROW LEVEL SECURITY;
END
$migration$;
