'use client'
import { useState, useEffect } from 'react'
import { supabase, DURUM_LABELS, DURUM_COLORS, type Siparis } from '@/lib/supabase'
import { Package, TrendingUp, Truck, Users, Printer, ExternalLink, RefreshCw } from 'lucide-react'

const DURUMLAR = ['bekliyor', 'onayli', 'baskida', 'yolda', 'teslim', 'iptal']

export default function AdminPanel() {
  const [sifre, setSifre] = useState('')
  const [girisYapildi, setGirisYapildi] = useState(false)
  const [siparisler, setSiparisler] = useState<Siparis[]>([])
  const [filtre, setFiltre] = useState('hepsi')
  const [yukleniyor, setYukleniyor] = useState(false)
  const [guncellenenId, setGuncellenenId] = useState<string | null>(null)

  function girisYap() {
    if (sifre === (process.env.NEXT_PUBLIC_ADMIN_SIFRE || 'hizliprint2024')) {
      setGirisYapildi(true)
      siparisleriGetir()
    } else {
      alert('Hatalı şifre!')
    }
  }

  async function siparisleriGetir() {
    setYukleniyor(true)
    let query = supabase.from('siparisler').select('*').order('created_at', { ascending: false })
    if (filtre !== 'hepsi') query = query.eq('durum', filtre)
    const { data } = await query
    setSiparisler(data || [])
    setYukleniyor(false)
  }

  async function durumGuncelle(id: string, yeniDurum: string) {
    setGuncellenenId(id)
    await supabase.from('siparisler').update({ durum: yeniDurum }).eq('id', id)
    await supabase.from('siparis_gecmis').insert({ siparis_id: id, durum: yeniDurum })
    setSiparisler(prev => prev.map(s => s.id === id ? { ...s, durum: yeniDurum as any } : s))
    setGuncellenenId(null)
  }

  useEffect(() => {
    if (!girisYapildi) return
    siparisleriGetir()
    const channel = supabase.channel('admin-siparisler')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'siparisler' }, () => siparisleriGetir())
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [girisYapildi, filtre])

  const istatistikler = {
    toplam: siparisler.length,
    bugunCiro: siparisler.filter(s => new Date(s.created_at).toDateString() === new Date().toDateString())
      .reduce((acc, s) => acc + Number(s.tutar), 0),
    bekleyen: siparisler.filter(s => s.durum === 'bekliyor').length,
    teslim: siparisler.filter(s => s.durum === 'teslim').length,
  }

  if (!girisYapildi) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl p-8 w-full max-w-sm">
          <div className="flex items-center gap-2 mb-6">
            <Printer className="text-blue-600" size={24} />
            <h1 className="text-xl font-bold">Admin Girişi</h1>
          </div>
          <input type="password" className="input-field mb-4" placeholder="Şifre"
            value={sifre} onChange={e => setSifre(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && girisYap()} />
          <button onClick={girisYap} className="btn-primary">Giriş Yap</button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-gray-900 text-white px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Printer size={20} />
          <span className="font-bold">Admin Panel</span>
        </div>
        <div className="flex items-center gap-3">
          <a href="/kurye" className="text-xs text-gray-300 hover:text-white">Kurye Paneli</a>
          <button onClick={siparisleriGetir} className="text-gray-300 hover:text-white">
            <RefreshCw size={18} className={yukleniyor ? 'animate-spin' : ''} />
          </button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        {/* İstatistikler */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Toplam Sipariş', value: istatistikler.toplam, icon: Package, color: 'text-blue-600' },
            { label: 'Bugün Ciro', value: `₺${istatistikler.bugunCiro.toLocaleString('tr-TR')}`, icon: TrendingUp, color: 'text-green-600' },
            { label: 'Bekleyen', value: istatistikler.bekleyen, icon: Truck, color: 'text-amber-600' },
            { label: 'Teslim Edildi', value: istatistikler.teslim, icon: Users, color: 'text-purple-600' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card">
              <div className="flex items-center gap-2 mb-1">
                <Icon size={16} className={color} />
                <span className="text-xs text-gray-500">{label}</span>
              </div>
              <div className="text-2xl font-bold text-gray-800">{value}</div>
            </div>
          ))}
        </div>

        {/* Filtreler */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {['hepsi', ...DURUMLAR].map(d => (
            <button key={d} onClick={() => setFiltre(d)}
              className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                filtre === d ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}>
              {d === 'hepsi' ? 'Tümü' : DURUM_LABELS[d]}
            </button>
          ))}
        </div>

        {/* Sipariş listesi */}
        <div className="space-y-3">
          {siparisler.map(siparis => (
            <div key={siparis.id} className="card space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-gray-800">{siparis.siparis_no}</span>
                    <span className={`badge ${DURUM_COLORS[siparis.durum]}`}>{DURUM_LABELS[siparis.durum]}</span>
                  </div>
                  <p className="text-sm text-gray-600 mt-0.5">{siparis.urun_detay}</p>
                  <p className="text-xs text-gray-400">{siparis.musteri_ad} • {siparis.musteri_telefon}</p>
                  <p className="text-xs text-gray-400">{siparis.musteri_ilce} — {siparis.musteri_adres}</p>
                </div>
                <div className="text-right">
                  <div className="font-bold text-blue-600">₺{siparis.tutar}</div>
                  <div className="text-xs text-gray-400">
                    {new Date(siparis.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                  {siparis.dosya_url && (
                    <a href={siparis.dosya_url} target="_blank" rel="noopener noreferrer"
                      className="text-xs text-blue-600 flex items-center gap-1 mt-1 justify-end">
                      Dosya <ExternalLink size={10} />
                    </a>
                  )}
                </div>
              </div>

              {/* Durum güncelleme */}
              <div className="flex gap-2 flex-wrap">
                {DURUMLAR.filter(d => d !== siparis.durum && d !== 'iptal').map(d => (
                  <button key={d} onClick={() => durumGuncelle(siparis.id, d)}
                    disabled={guncellenenId === siparis.id}
                    className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors disabled:opacity-50">
                    → {DURUM_LABELS[d]}
                  </button>
                ))}
                <button onClick={() => durumGuncelle(siparis.id, 'iptal')}
                  className="text-xs px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors">
                  İptal Et
                </button>
              </div>

              {siparis.notlar && (
                <p className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2">
                  Not: {siparis.notlar}
                </p>
              )}
            </div>
          ))}

          {siparisler.length === 0 && !yukleniyor && (
            <div className="card text-center py-8 text-gray-400">
              <Package size={32} className="mx-auto mb-2 opacity-30" />
              <p>Sipariş bulunamadı</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
