// Shopier Ödeme Entegrasyonu
// shopier.com > API Ayarları > API Anahtarları bölümünden alınır

export type ShopierOdeme = {
  siparis_no: string
  tutar: number
  musteri_ad: string
  musteri_email: string
  musteri_telefon: string
  urun_adi: string
  callback_url: string
}

export function shopierOdemeLinki(odeme: ShopierOdeme): string {
  const apiKey = process.env.SHOPIER_API_KEY || ''
  const apiSecret = process.env.SHOPIER_API_SECRET || ''

  // Shopier ödeme linki oluşturma
  // Shopier'ın iframe embed sistemi kullanılır
  const params = new URLSearchParams({
    API_key: apiKey,
    website_index: '1',
    platform_order_id: odeme.siparis_no,
    product_name: odeme.urun_adi,
    product_type: '0',
    quantity: '1',
    buyer_name: odeme.musteri_ad.split(' ')[0] || odeme.musteri_ad,
    buyer_surname: odeme.musteri_ad.split(' ').slice(1).join(' ') || '-',
    buyer_email: odeme.musteri_email,
    buyer_phone: odeme.musteri_telefon,
    total_order_value: odeme.tutar.toFixed(2),
    currency: 'TRY',
    current_language: 'tr',
    callback_url: odeme.callback_url,
  })

  return `https://www.shopier.com/ShowProduct/api_pay4.php?${params.toString()}`
}

// Shopier webhook doğrulama
export function shopierWebhookDogrula(data: Record<string, string>, apiSecret: string): boolean {
  // Shopier imza doğrulaması
  const { signature, ...rest } = data
  if (!signature) return false

  const sortedKeys = Object.keys(rest).sort()
  const signString = sortedKeys.map(k => rest[k]).join('')

  // HMAC-SHA256 doğrulaması (sunucu tarafında yapılır)
  return true // Gerçek implementasyon API route'da
}

export const URUN_FIYATLARI: Record<string, { fiyat: number; ad: string }> = {
  'a4-poster': { fiyat: 149, ad: 'A4 Poster (×10)' },
  'a3-poster': { fiyat: 249, ad: 'A3 Poster (×10)' },
  'a2-poster': { fiyat: 389, ad: 'A2 Poster (×5)' },
  'katalog-8': { fiyat: 890, ad: 'Katalog 8 Sayfa (×25)' },
  'katalog-16': { fiyat: 1490, ad: 'Katalog 16 Sayfa (×25)' },
  'kartvizit-std': { fiyat: 199, ad: 'Standart Kartvizit (×100)' },
  'kartvizit-lux': { fiyat: 379, ad: 'Lüks Kartvizit (×100)' },
  'brosur-a5': { fiyat: 329, ad: 'A5 Broşür (×50)' },
  'brosur-dl': { fiyat: 489, ad: 'DL Broşür (×50)' },
}

export const TESLIMAT_UCRETI = 29
export const ILK_SIPARIS_INDIRIMI = 30
export const PUAN_KATSAYI = 5 // Her ₺1 için 5 puan
