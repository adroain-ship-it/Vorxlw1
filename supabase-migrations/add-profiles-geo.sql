-- Flaga kraju i blokada multi-kont (ta sama sieć).
-- Uruchom w Supabase SQL Editor jeśli tabela profiles nie ma jeszcze tych kolumn.

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS last_ip text,
  ADD COLUMN IF NOT EXISTS country_code text;

COMMENT ON COLUMN profiles.last_ip IS 'Ostatni adres IP przy ping/claim (do wykrywania tej samej sieci)';
COMMENT ON COLUMN profiles.country_code IS 'Kod kraju (ISO 3166-1 alpha-2) z geolokalizacji IP';
