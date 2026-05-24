# Hızlı Print — Kurulum Rehberi

## 1. Supabase Kurulumu

### Veritabanı tablolarını oluştur:
1. supabase.com > projen > Sol menü "SQL Editor"
2. `supabase/schema.sql` dosyasının içeriğini kopyala
3. SQL Editor'a yapıştır ve "Run" butonuna bas
4. "Success" mesajı gelirse tamamdır

### API anahtarlarını al:
1. Sol menü > Settings > API
2. **Project URL** kopyala
3. **anon public** key kopyala

---

## 2. .env.local Dosyasını Doldur

`.env.local` dosyasını aç ve şunları doldur:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co   ← Supabase URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxx...               ← anon public key
SHOPIER_API_KEY=xxxx                                  ← Shopier API key
SHOPIER_API_SECRET=xxxx                               ← Shopier API secret
ADMIN_PASSWORD=istediğin_şifre                        ← Admin panel şifresi
NEXT_PUBLIC_SITE_URL=https://siteadın.vercel.app      ← Vercel URL (deploy sonrası)
```

---

## 3. Shopier Webhook Ayarı

1. shopier.com > Hesap Ayarları > API
2. Callback URL: `https://siteadın.vercel.app/api/shopier-webhook`
3. API Key ve Secret'ı .env.local'a yaz

---

## 4. Vercel'e Deploy Et

### GitHub üzerinden (önerilen):
1. github.com'da yeni repo oluştur
2. Bu klasörü GitHub'a yükle
3. vercel.com > New Project > GitHub repoyu seç
4. Environment Variables bölümüne .env.local içeriğini gir
5. Deploy butonuna bas — 2-3 dakika sonra site hazır!

### Vercel CLI ile:
```bash
npm install -g vercel
vercel login
vercel --prod
```

---

## 5. Sayfalar

| Sayfa | URL | Açıklama |
|-------|-----|----------|
| Ana Sayfa | / | Sipariş formu |
| Sipariş Takibi | /takip | Müşteri takip sayfası |
| Admin Panel | /admin | Sipariş yönetimi (şifreli) |
| Kurye Paneli | /kurye | Kurye görev paneli |
| Hesabım | /hesabim | Puan ve sadakat sistemi |

---

## 6. İlk Test

1. Siteye git
2. Test ürün seç, test dosyası yükle
3. Sahte bilgiler gir
4. Shopier test modunda ödeme yap
5. /admin'den siparişin geldiğini doğrula
6. Durumu "Yolda" yap
7. /takip'te gerçek zamanlı güncellendiğini gör

---

## Yardım

Bir sorun olursa ekran görüntüsü ile Claude'a sor!
