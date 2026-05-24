-- Hızlı Print - Supabase Schema
-- Bu SQL'i Supabase > SQL Editor'a yapıştır ve çalıştır

-- Siparişler tablosu
CREATE TABLE IF NOT EXISTS siparisler (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  siparis_no TEXT UNIQUE NOT NULL,
  musteri_ad TEXT NOT NULL,
  musteri_telefon TEXT NOT NULL,
  musteri_email TEXT,
  musteri_adres TEXT NOT NULL,
  musteri_ilce TEXT NOT NULL,
  urun_turu TEXT NOT NULL,
  urun_detay TEXT NOT NULL,
  adet INTEGER NOT NULL DEFAULT 1,
  tutar DECIMAL(10,2) NOT NULL,
  durum TEXT NOT NULL DEFAULT 'bekliyor',
  -- durum: bekliyor | onayli | baskida | yolda | teslim | iptal
  dosya_url TEXT,
  notlar TEXT,
  kurye_id UUID,
  matbaa TEXT,
  odeme_durumu TEXT DEFAULT 'bekliyor',
  shopier_odeme_id TEXT,
  puan_kazanildi INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Müşteriler tablosu
CREATE TABLE IF NOT EXISTS musteriler (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ad TEXT NOT NULL,
  telefon TEXT UNIQUE NOT NULL,
  email TEXT,
  adres TEXT,
  ilce TEXT,
  toplam_puan INTEGER DEFAULT 0,
  toplam_siparis INTEGER DEFAULT 0,
  toplam_harcama DECIMAL(10,2) DEFAULT 0,
  uyelik_seviyesi TEXT DEFAULT 'bronz',
  -- bronz | gumus | altin | vip
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Kuryeler tablosu
CREATE TABLE IF NOT EXISTS kuryeler (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ad TEXT NOT NULL,
  telefon TEXT UNIQUE NOT NULL,
  aktif BOOLEAN DEFAULT true,
  cevrimici BOOLEAN DEFAULT false,
  bugun_teslimat INTEGER DEFAULT 0,
  puan DECIMAL(3,2) DEFAULT 5.0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Sipariş durum geçmişi
CREATE TABLE IF NOT EXISTS siparis_gecmis (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  siparis_id UUID REFERENCES siparisler(id) ON DELETE CASCADE,
  durum TEXT NOT NULL,
  aciklama TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Puan hareketleri
CREATE TABLE IF NOT EXISTS puan_hareketleri (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  musteri_telefon TEXT NOT NULL,
  siparis_id UUID REFERENCES siparisler(id),
  hareket TEXT NOT NULL,
  -- kazanildi | kullanildi
  puan INTEGER NOT NULL,
  aciklama TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Matbaalar tablosu
CREATE TABLE IF NOT EXISTS matbaalar (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ad TEXT NOT NULL,
  ilce TEXT NOT NULL,
  telefon TEXT,
  aktif BOOLEAN DEFAULT true,
  kapasite INTEGER DEFAULT 20,
  mevcut_is INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Örnek matbaa verisi
INSERT INTO matbaalar (ad, ilce, telefon, kapasite) VALUES
  ('Kadıköy Matbaa', 'Kadıköy', '0216 000 00 01', 20),
  ('Şişli Merkez Matbaa', 'Şişli', '0212 000 00 02', 20),
  ('Beşiktaş Hızlı Print', 'Beşiktaş', '0212 000 00 03', 20);

-- Örnek kurye verisi
INSERT INTO kuryeler (ad, telefon) VALUES
  ('Mehmet Aydın', '0532 000 00 01'),
  ('Selin Kaya', '0533 000 00 02'),
  ('Kerem Demir', '0534 000 00 03');

-- updated_at otomatik güncelleme
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ language 'plpgsql';

CREATE TRIGGER update_siparisler_updated_at
  BEFORE UPDATE ON siparisler
  FOR EACH ROW EXECUTE PROCEDURE update_updated_at();

-- Sipariş no otomatik oluşturma
CREATE OR REPLACE FUNCTION generate_siparis_no()
RETURNS TRIGGER AS $$
BEGIN
  NEW.siparis_no = 'BP-' || TO_CHAR(NOW(), 'YYMM') || '-' || LPAD(NEXTVAL('siparis_seq')::TEXT, 4, '0');
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE SEQUENCE IF NOT EXISTS siparis_seq START 1000;

CREATE TRIGGER set_siparis_no
  BEFORE INSERT ON siparisler
  FOR EACH ROW EXECUTE PROCEDURE generate_siparis_no();

-- Row Level Security (RLS) - herkese okuma izni, yazma API üzerinden
ALTER TABLE siparisler ENABLE ROW LEVEL SECURITY;
ALTER TABLE musteriler ENABLE ROW LEVEL SECURITY;
ALTER TABLE kuryeler ENABLE ROW LEVEL SECURITY;
ALTER TABLE matbaalar ENABLE ROW LEVEL SECURITY;

-- Politikalar
CREATE POLICY "Herkes okuyabilir" ON matbaalar FOR SELECT USING (true);
CREATE POLICY "Herkes okuyabilir" ON kuryeler FOR SELECT USING (true);
CREATE POLICY "Herkes ekleyebilir" ON siparisler FOR INSERT WITH CHECK (true);
CREATE POLICY "Herkes okuyabilir" ON siparisler FOR SELECT USING (true);
CREATE POLICY "Herkes güncelleyebilir" ON siparisler FOR UPDATE USING (true);
CREATE POLICY "Herkes ekleyebilir" ON musteriler FOR INSERT WITH CHECK (true);
CREATE POLICY "Herkes okuyabilir" ON musteriler FOR SELECT USING (true);
CREATE POLICY "Herkes güncelleyebilir" ON musteriler FOR UPDATE USING (true);
CREATE POLICY "Herkes ekleyebilir" ON siparis_gecmis FOR INSERT WITH CHECK (true);
CREATE POLICY "Herkes okuyabilir" ON siparis_gecmis FOR SELECT USING (true);
CREATE POLICY "Herkes ekleyebilir" ON puan_hareketleri FOR INSERT WITH CHECK (true);
CREATE POLICY "Herkes okuyabilir" ON puan_hareketleri FOR SELECT USING (true);

-- Storage bucket (dosya yükleme için)
INSERT INTO storage.buckets (id, name, public) VALUES ('tasarimlar', 'tasarimlar', true);
CREATE POLICY "Herkes yükleyebilir" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'tasarimlar');
CREATE POLICY "Herkes görebilir" ON storage.objects FOR SELECT USING (bucket_id = 'tasarimlar');
