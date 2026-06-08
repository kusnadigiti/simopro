-- 1. Buat tipe data ENUM agar data konsisten (Hapus jika sudah ada)
DROP TYPE IF EXISTS program_type CASCADE;
DROP TYPE IF EXISTS program_status CASCADE;

CREATE TYPE program_type AS ENUM ('Pendek', 'Menengah', 'Panjang');
CREATE TYPE program_status AS ENUM ('On Track', 'Selesai', 'Terlambat');

-- Hapus trigger dan function jika sudah ada
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

-- 4. Buat tabel `app_settings` untuk pengaturan aplikasi
CREATE TABLE app_settings (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS program_categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Hapus tabel jika sudah ada (hati-hati untuk produksi, tapi aman di tahap development)
DROP TABLE IF EXISTS targets CASCADE;
DROP TABLE IF EXISTS programs CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- 2. Buat tabel profiles untuk menyimpan Role Admin
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Trigger & Function untuk Otomatisasi (User Pertama = Admin, sisanya = User)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  user_count INT;
BEGIN
  -- Cek berapa jumlah user saat ini
  SELECT COUNT(*) INTO user_count FROM public.profiles;

  -- Jika user pertama yang daftar (user_count = 0), beri role 'admin', else 'user'
  INSERT INTO public.profiles (id, email, role)
  VALUES (
    new.id,
    new.email,
    CASE WHEN user_count = 0 THEN 'admin' ELSE 'user' END
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Insert Default Settings
INSERT INTO app_settings (id, data) VALUES ('general', '{"years": ["2026", "2027", "2028", "2029"]}'::jsonb) ON CONFLICT (id) DO NOTHING;

-- 4. Buat tabel `programs` (RKJM)
CREATE TABLE programs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  no INTEGER,
  komponen TEXT NOT NULL,
  program TEXT NOT NULL,
  kegiatan TEXT NOT NULL,
  indikator TEXT NOT NULL,
  targets_data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Buat tabel `targets`
CREATE TABLE targets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  program_id UUID REFERENCES programs(id) ON DELETE CASCADE,
  metric TEXT NOT NULL,
  progress INTEGER NOT NULL DEFAULT 0,
  expected INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. Insert Data Mockup RKJM
INSERT INTO programs (no, komponen, program, kegiatan, indikator, targets_data) VALUES 
  (1, 'Standar Kompetensi Lulusan', 'Pengembangan SKL', 'Penyusunan SKL', 'Dokumen SKL', '{"2026":"1 Dokumen", "2027":"1 Dokumen", "2028":"1 Dokumen", "2029":"1 Dokumen"}'::jsonb),
  (2, 'Standar Isi', 'Pengembangan Kurikulum', 'Penyusunan KTSP', 'Dokumen KTSP', '{"2026":"1 Dokumen", "2027":"1 Dokumen", "2028":"1 Dokumen", "2029":"1 Dokumen"}'::jsonb);

-- 7. Setup Security (Bypass RLS untuk pengembangan awal web admin)
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE program_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE targets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated full access app_settings" ON app_settings FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated full access program_categories" ON program_categories FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated full access programs" ON programs FOR ALL TO authenticated USING (true);
CREATE POLICY "Allow authenticated full access targets" ON targets FOR ALL TO authenticated USING (true);

-- Allow public read access to programs and targets for landing page
CREATE POLICY "Allow public read access programs" ON programs FOR SELECT TO anon USING (true);
CREATE POLICY "Allow public read access targets" ON targets FOR SELECT TO anon USING (true);

-- Refresh schema cache automatically
NOTIFY pgrst, 'reload schema';
