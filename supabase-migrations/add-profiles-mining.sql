-- Wszystkie kolumny potrzebne do kopania na dashboardzie i statusu node'a.
-- Uruchom w Supabase SQL Editor (jeden plik = wszystkie kolumny).

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS points int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_ping timestamptz,
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_ip text,
  ADD COLUMN IF NOT EXISTS country_code text;

COMMENT ON COLUMN profiles.points IS 'Suma punktów użytkownika (naliczane przy ping/claim-ping)';
COMMENT ON COLUMN profiles.last_ping IS 'Ostatni ping (claim-ping lub rozszerzenie) – do throttlingu i statusu online';
COMMENT ON COLUMN profiles.is_active IS 'Czy node jest aktywny (kopanie na dashboardzie lub rozszerzenie włączone)';
COMMENT ON COLUMN profiles.last_ip IS 'Ostatni adres IP przy ping/claim (do wykrywania tej samej sieci)';
COMMENT ON COLUMN profiles.country_code IS 'Kod kraju (ISO 3166-1 alpha-2) z geolokalizacji IP';
