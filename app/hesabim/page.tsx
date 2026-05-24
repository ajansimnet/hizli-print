'use client'
import { useState, useEffect } from 'react'
import { supabase, type Musteri } from '@/lib/supabase'
import { Star, Gift, Truck, Tag, Crown, ArrowLeft, Award } from 'lucide-react'
import Link from 'next/link'

const SEVIYE_ESIK = { bronz: 0, gumus: 1000, altin: 5000, vip: 15000 }
const SEVIYE_RENKLER: Record<string, string> = {
  bronz: 'from-amber-500 to-amber-700',
  gumus: 'from-gray-400 to-gray-600',
  altin: 'from-yellow-400 to-yellow-600',
  vip: 'from-blue-500 to-blue-800',
}

const ODULLER = [
  { id: 'indirim10', ad: '%10 İndirim', puan: 500, icon: Tag, renk: 'bg-blue-100 text-blue-700' },
  { id: 'ucretsiz-kurye', ad: 'Ücretsiz Kurye', puan: 1000, icon: Truck, renk: 'bg-green-100 text-green-700' },
  { id: 'ucretsiz-baski', ad: 'Ücretsiz Baskı', puan: 1200, icon: Gift, renk: 'bg-purple-100 text-purple-700' },
  { id: 'vip-oncelik', ad: 'VIP Öncelik', puan: 2000, icon: Crown, renk: 'bg-amber-100 text-amber-700' },
]

export default function HesabimSayfasi() {
  const [telefon, setTelefon] = useState('')
  const [musteri, setMusteri] = useState<Musteri | null>(null)
  const [puanHareketleri, setPuanHareketleri] = useState<any[]>([])
  const [kullanilanOdul, setKullanilanOdul] = useState<string | null>(null)

  async function musteriGetir() {
    const { data } = await supabase.from('musteriler')
      .select('*').eq('telefon', telefon.trim()).single()
    if (data) {
      setMusteri(data)
      const { data: hareketler } = await supabase.from('puan_hareketleri')
        .select('*').eq('musteri_telefon', telefon.trim())
        .order('created_at', { ascending: false }).limit(10)
      setPuanHareketleri(hareketler || [])
    } else {
      alert('Müşteri bulunamadı. Önce bir sipariş vermelisiniz.')
    }
  }

  async function odulKullan(odulId: string, puan: number) {
    if (!musteri || musteri.toplam_puan < puan) {
      alert('Yeterli puanınız yok!')
      return
    }
    const yeniPuan = musteri.toplam_puan - puan
    await supabase.from('musteriler').update({ toplam_puan: yeniPuan }).eq('telefon', musteri.telefon)
    await supabase.from('puan_hareketleri').insert({
      musteri_telefon: musteri.telefon,
      hareket: 'kullanildi',
      puan: -puan,
      aciklama: ODULLER.find(o => o.id === odulId)?.ad
    })
    setMusteri(prev => prev ? { ...prev, toplam_puan: yeniPuan } : prev)
    setKullanilanOdul(odulId)
    setTimeout(() => setKullanilanOdul(null), 3000)
  }

  const sonrakiSeviye = musteri ? (
    musteri.uyelik_seviyesi === 'bronz' ? 'gumus' :
    musteri.uyelik_seviyesi === 'gumus' ? 'altin' :
    musteri.uyelik_seviyesi === 'altin' ? 'vip' : null
  ) : null

  const ilerlemeYuzde = musteri && sonrakiSeviye ? (
    (musteri.toplam_puan / SEVIYE_ESIK[sonrakiSeviye as keyof typeof SEVIYE_ESIK]) * 100
  ) : 100

  if (!musteri) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-blue-600 text-white px-4 py-4 flex items-center gap-3">
          <Link href="/"><ArrowLeft size={20} /></Link>
          <span className="font-bold">Hesabım & Puanlarım</span>
        </header>
        <div className="max-w-lg mx-auto px-4 py-8">
          <div className="card">
            <Award size={32} className="text-blue-500 mb-3" />
            <h2 className="font-semibold text-gray-800 mb-1">Print Puan</h2>
            <p className="text-sm text-gray-500 mb-4">Her ₺1 harcama için 5 puan kazanırsın.</p>
            <input className="input-field mb-3" placeholder="Kayıtlı telefon numaranı gir"
              value={telefon} onChange={e => setTelefon(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && musteriGetir()} />
            <button onClick={musteriGetir} className="btn-primary">Puanlarımı Gör</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-blue-600 text-white px-4 py-4 flex items-center gap-3">
        <Link href="/"><ArrowLeft size={20} /></Link>
        <span className="font-bold">Hesabım</span>
      </header>

      <div className="max-w-lg mx-auto px-4 py-4 space-y-4">
        {/* Puan kartı */}
        <div className={`bg-gradient-to-br ${SEVIYE_RENKLER[musteri.uyelik_seviyesi]} rounded-2xl p-5 text-white`}>
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-white/70 text-sm">Merhaba,</p>
              <p className="font-bold text-lg">{musteri.ad}</p>
            </div>
            <span className="bg-white/20 rounded-full px-3 py-1 text-sm font-semibold capitalize">
              {musteri.uyelik_seviyesi} Üye
            </span>
          </div>
          <div className="text-4xl font-bold mb-1">{musteri.toplam_puan.toLocaleString('tr-TR')}</div>
          <div className="text-white/70 text-sm mb-4">puan</div>
          {sonrakiSeviye && (
            <div>
              <div className="flex justify-between text-xs text-white/70 mb-1">
                <span>{sonrakiSeviye} üyeliğine</span>
                <span>{SEVIYE_ESIK[sonrakiSeviye as keyof typeof SEVIYE_ESIK].toLocaleString('tr-TR')} puan</span>
              </div>
              <div className="h-2 bg-white/20 rounded-full">
                <div className="h-2 bg-white rounded-full transition-all" style={{ width: `${Math.min(ilerlemeYuzde, 100)}%` }} />
              </div>
            </div>
          )}
        </div>

        {/* İstatistikler */}
        <div className="grid grid-cols-2 gap-3">
          <div className="card text-center">
            <div className="text-2xl font-bold text-gray-800">{musteri.toplam_siparis}</div>
            <div className="text-xs text-gray-500">Toplam Sipariş</div>
          </div>
          <div className="card text-center">
            <div className="text-2xl font-bold text-gray-800">₺{Number(musteri.toplam_harcama).toLocaleString('tr-TR')}</div>
            <div className="text-xs text-gray-500">Toplam Harcama</div>
          </div>
        </div>

        {/* Ödüller */}
        <div className="card">
          <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <Gift size={18} className="text-blue-600" /> Ödüllü Kullan
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {ODULLER.map(odul => {
              const Icon = odul.icon
              const kullanilabilir = musteri.toplam_puan >= odul.puan
              const kullanildi = kullanilanOdul === odul.id
              return (
                <div key={odul.id}
                  className={`border rounded-xl p-3 text-center transition-all ${
                    kullanildi ? 'border-green-500 bg-green-50' :
                    kullanilabilir ? 'border-gray-200 hover:border-blue-300' : 'border-gray-100 opacity-50'
                  }`}>
                  <div className={`w-10 h-10 rounded-xl ${odul.renk} flex items-center justify-center mx-auto mb-2`}>
                    <Icon size={20} />
                  </div>
                  <div className="text-xs font-semibold text-gray-800">{odul.ad}</div>
                  <div className="text-xs text-gray-500 mb-2">{odul.puan.toLocaleString('tr-TR')} puan</div>
                  <button onClick={() => odulKullan(odul.id, odul.puan)}
                    disabled={!kullanilabilir}
                    className={`w-full text-xs py-1.5 rounded-lg font-medium transition-colors ${
                      kullanildi ? 'bg-green-600 text-white' :
                      kullanilabilir ? 'bg-blue-600 text-white hover:bg-blue-700' :
                      'bg-gray-100 text-gray-400 cursor-not-allowed'
                    }`}>
                    {kullanildi ? '✓ Uygulandı' : kullanilabilir ? 'Kullan' : 'Yetersiz puan'}
                  </button>
                </div>
              )
            })}
          </div>
        </div>

        {/* Puan geçmişi */}
        {puanHareketleri.length > 0 && (
          <div className="card">
            <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
              <Star size={18} className="text-amber-500" /> Puan Geçmişi
            </h3>
            <div className="space-y-2">
              {puanHareketleri.map(h => (
                <div key={h.id} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                    h.hareket === 'kazanildi' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {h.hareket === 'kazanildi' ? '+' : '-'}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-700">{h.aciklama}</p>
                    <p className="text-xs text-gray-400">
                      {new Date(h.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}
                    </p>
                  </div>
                  <span className={`font-bold text-sm ${h.puan > 0 ? 'text-green-600' : 'text-amber-600'}`}>
                    {h.puan > 0 ? '+' : ''}{h.puan.toLocaleString('tr-TR')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
