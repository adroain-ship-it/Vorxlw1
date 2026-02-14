-- Zaproszenia: tylko dołączenie z linkiem/kodem, 5 zaproszeń na użytkownika.
-- Uruchom w Supabase SQL Editor.

-- Kolumny w profiles
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS referral_code text,
  ADD COLUMN IF NOT EXISTS invited_by uuid REFERENCES profiles(id),
  ADD COLUMN IF NOT EXISTS invite_uses int NOT NULL DEFAULT 0;

-- Unikalny kod zaproszenia (po backfill)
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_referral_code ON profiles(referral_code) WHERE referral_code IS NOT NULL;

-- Backfill: istniejące profile dostają losowy referral_code (8 znaków alphanum)
DO $$
DECLARE
  r record;
  new_code text;
  done int := 0;
BEGIN
  FOR r IN SELECT id FROM profiles WHERE referral_code IS NULL
  LOOP
    LOOP
      new_code := upper(substring(md5(gen_random_uuid()::text || r.id::text) from 1 for 8));
      IF NOT EXISTS (SELECT 1 FROM profiles WHERE referral_code = new_code) THEN
        UPDATE profiles SET referral_code = new_code WHERE id = r.id;
        done := done + 1;
        EXIT;
      END IF;
    END LOOP;
  END LOOP;
  RAISE NOTICE 'Backfill referral_code for % rows', done;
END $$;

COMMENT ON COLUMN profiles.referral_code IS 'Unikalny kod zaproszenia (1 link + 1 kod = 5 użyć)';
COMMENT ON COLUMN profiles.invited_by IS 'Kto zaprosił tego użytkownika';
COMMENT ON COLUMN profiles.invite_uses IS 'Ile razy ten użytkownik już wykorzystał swoje zaproszenia (max 5)';
