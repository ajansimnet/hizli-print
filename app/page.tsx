'use client'
import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { URUN_FIYATLARI, TESLIMAT_UCRETI, ILK_SIPARIS_INDIRIMI, shopierOdemeLinki } from '@/lib/shopier'
import { Upload, Zap, Shield, Package, ChevronRight, Printer } from 'lucide-react'

const URUNLER = [
  { grup: 'Poster', items: [
    { id: 'a4-poster', ad: 'A4 Poster ×10', fiyat: 149, sure: '45 dk' },
    { id: 'a3-poster', ad: 'A3 Poster ×10', fiyat: 249, sure: '45 dk', populer: true },
    { id: 'a2-poster', ad: 'A2 Poster ×5', fiyat: 389, sure: '60 dk' },
  ]},
  { grup: 'Kartvizit', items: [
    { id: 'kartvizit-std', ad: 'Standart ×100', fiyat: 199, sure: '45 dk' },
    { id: 'kartvizit-lux', ad: 'Lüks ×100', fiyat: 379, sure: '60 dk', populer: true },
  ]},
  { grup: 'Katalog', items: [
    { id: 'katalog-8', ad: '8 Sayfa ×25', fiyat: 890, sure: '90 dk' },
    { id: 'katalog-16', ad: '16 Sayfa ×25', fiyat: 1490, sure: '90 dk', populer: true },
  ]},
  { grup: 'Broşür', items: [
    { id: 'brosur-a5', ad: 'A5 Katlı ×50', fiyat: 329, sure: '60 dk', populer: true },
    { id: 'brosur-dl', ad: 'DL Zarf ×50', fiyat: 489, sure: '60 dk' },
  ]},
]

export default function AnaSayfa() {
  const [adim, setAdim] = useState(1)
  const [seciliUrun, setSeciliUrun] = useState('')
  const [dosya, setDosya] = useState<File | null>(null)
  const [yukleniyor, setYukleniyor] = useState(false)
  const [form, setForm] = useState({
    ad: '', telefon: '', email: '', adres: '', ilce: '', notlar: ''
  })

  const seciliUrunBilgi = URUN_FIYATLARI[seciliUrun]
  const toplamTutar = seciliUrunBilgi
    ? seciliUrunBilgi.fiyat + TESLIMAT_UCRETI - ILK_SIPARIS_INDIRIMI
    : 0

  async function siparisVer() {
    if (!seciliUrun || !dosya || !form.ad || !form.telefon || !form.adres) return
    setYukleniyor(true)
    try {
      // 1. Dosya yükle
      const dosyaAdi = `${Date.now()}-${dosya.name}`
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('tasarimlar').upload(dosyaAdi, dosya)
      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('tasarimlar').getPublicUrl(dosyaAdi)

      // 2. Sipariş kaydet
      const { data: siparis, error: siparisError } = await supabase
        .from('siparisler').insert({
          musteri_ad: form.ad,
          musteri_telefon: form.telefon,
          musteri_email: form.email,
          musteri_adres: form.adres,
          musteri_ilce: form.ilce,
          urun_turu: seciliUrun,
          urun_detay: seciliUrunBilgi.ad,
          adet: 1,
          tutar: toplamTutar,
          dosya_url: publicUrl,
          notlar: form.notlar,
          odeme_durumu: 'bekliyor'
        }).select().single()
      if (siparisError) throw siparisError

      // 3. Shopier ödeme linkine yönlendir
      const odemeLinki = shopierOdemeLinki({
        siparis_no: siparis.siparis_no,
        tutar: toplamTutar,
        musteri_ad: form.ad,
        musteri_email: form.email || 'musteri@hizliprint.com',
        musteri_telefon: form.telefon,
        urun_adi: seciliUrunBilgi.ad,
        callback_url: `${window.location.origin}/api/shopier-webhook`
      })

      window.location.href = odemeLinki
    } catch (err) {
      console.error(err)
      alert('Bir hata oluştu, lütfen tekrar deneyin.')
    } finally {
      setYukleniyor(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-blue-600 text-white px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Printer size={22} />
          <span className="font-bold text-lg">Hızlı Print</span>
        </div>
        <a href="/takip" className="text-sm text-blue-100 hover:text-white">Siparişimi Takip Et</a>
      </header>

      {/* Hero */}
      <div className="bg-blue-600 text-white px-4 pb-8 pt-2 text-center">
        <h1 className="text-2xl font-bold mb-2">1 Saatte Kapında</h1>
        <p className="text-blue-100 text-sm">Dosyanı yükle, baskını al. İstanbul geneli ekspres teslimat.</p>
        <div className="flex justify-center gap-4 mt-4">
          {[{icon: Zap, text: '1 saat teslimat'}, {icon: Shield, text: 'Baskı garantisi'}, {icon: Package, text: 'Her format'}].map(({icon: Icon, text}) => (
            <div key={text} className="flex items-center gap-1 text-xs text-blue-100">
              <Icon size={14} />{text}
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
        {/* Adım 1: Ürün Seç */}
        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center">1</span>
            Ürün Seç
          </h2>
          {URUNLER.map(grup => (
            <div key={grup.grup} className="mb-3">
              <p className="text-xs text-gray-400 font-medium mb-2 uppercase tracking-wide">{grup.grup}</p>
              <div className="grid grid-cols-2 gap-2">
                {grup.items.map(urun => (
                  <button key={urun.id}
                    onClick={() => setSeciliUrun(urun.id)}
                    className={`border rounded-xl p-3 text-left transition-all ${
                      seciliUrun === urun.id
                        ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500'
                        : 'border-gray-200 hover:border-blue-300'
                    }`}>
                    {urun.populer && (
                      <span className="text-xs bg-blue-100 text-blue-700 font-semibold px-2 py-0.5 rounded-full">Popüler</span>
                    )}
                    <div className="font-semibold text-sm text-gray-800 mt-1">{urun.ad}</div>
                    <div className="text-blue-600 font-bold">₺{urun.fiyat}</div>
                    <div className="text-xs text-gray-400">{urun.sure}</div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Adım 2: Dosya Yükle */}
        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center">2</span>
            Tasarım Dosyasını Yükle
          </h2>
          <label className="border-2 border-dashed border-gray-200 rounded-xl p-6 flex flex-col items-center cursor-pointer hover:border-blue-400 transition-colors">
            <Upload size={28} className="text-blue-500 mb-2" />
            {dosya ? (
              <span className="text-sm font-medium text-green-600">{dosya.name}</span>
            ) : (
              <>
                <span className="text-sm font-medium text-gray-700">Dosya seç veya sürükle</span>
                <span className="text-xs text-gray-400 mt-1">PDF, PNG, JPG, AI — maks 50 MB</span>
              </>
            )}
            <input type="file" className="hidden" accept=".pdf,.png,.jpg,.jpeg,.ai,.psd"
              onChange={e => setDosya(e.target.files?.[0] || null)} />
          </label>
        </div>

        {/* Adım 3: Bilgiler */}
        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center">3</span>
            Teslimat Bilgileri
          </h2>
          <div className="space-y-3">
            <input className="input-field" placeholder="Ad Soyad *"
              value={form.ad} onChange={e => setForm({...form, ad: e.target.value})} />
            <input className="input-field" placeholder="Telefon * (0532 000 00 00)"
              value={form.telefon} onChange={e => setForm({...form, telefon: e.target.value})} />
            <input className="input-field" placeholder="E-posta (fatura için)"
              value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
            <input className="input-field" placeholder="Açık Adres *"
              value={form.adres} onChange={e => setForm({...form, adres: e.target.value})} />
            <input className="input-field" placeholder="İlçe * (Kadıköy, Beşiktaş...)"
              value={form.ilce} onChange={e => setForm({...form, ilce: e.target.value})} />
            <textarea className="input-field resize-none" rows={2} placeholder="Notlar (kağıt kalitesi, özel istek...)"
              value={form.notlar} onChange={e => setForm({...form, notlar: e.target.value})} />
          </div>
        </div>

        {/* Fiyat özeti + Ödeme */}
        {seciliUrun && (
          <div className="card">
            <h2 className="font-semibold text-gray-800 mb-3">Sipariş Özeti</h2>
            <div className="space-y-2 text-sm mb-4">
              <div className="flex justify-between"><span className="text-gray-500">{seciliUrunBilgi?.ad}</span><span>₺{seciliUrunBilgi?.fiyat}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Ekspres teslimat</span><span>₺{TESLIMAT_UCRETI}</span></div>
              <div className="flex justify-between text-green-600"><span>İlk sipariş indirimi</span><span>-₺{ILK_SIPARIS_INDIRIMI}</span></div>
              <div className="flex justify-between font-bold text-base pt-2 border-t"><span>Toplam</span><span className="text-blue-600">₺{toplamTutar}</span></div>
            </div>
            <button onClick={siparisVer} disabled={yukleniyor || !dosya || !form.ad || !form.telefon || !form.adres}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed">
              {yukleniyor ? 'İşleniyor...' : <>Shopier ile Güvenli Öde <ChevronRight size={18} /></>}
            </button>
            <p className="text-xs text-gray-400 text-center mt-2">256-bit SSL şifreleme • Shopier güvencesi</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="text-center py-6 text-xs text-gray-400">
        © 2024 Hızlı Print • İstanbul geneli 1 saatte teslimat
      </footer>
    </div>
  )
}
