'use client'
import { useState, useEffect } from 'react'
import { supabase, type Siparis, type Kurye } from '@/lib/supabase'
import { MapPin, Phone, Package, CheckCircle, Navigation, Bike, Clock } from 'lucide-react'

export default function KureyePanel() {
  const [telefon, setTelefon] = useState('')
  const [kurye, setKurye] = useState<Kurye | null>(null)
  const [gorevler, setGorevler] = useState<Siparis[]>([])
  const [cevrimici, setCevrimici] = useState(false)

  async function girisYap() {
    const { data } = await supabase.from('kuryeler')
      .select('*').eq('telefon', telefon.trim()).single()
    if (data) {
      setKurye(data)
      gorevleriGetir(data.id)
    } else {
      alert('Kurye bulunamadı. Yöneticinizle iletişime geçin.')
    }
  }

  async function gorevleriGetir(kuryeId?: string) {
    const id = kuryeId || kurye?.id
    if (!id) return
    const { data } = await supabase.from('siparisler')
      .select('*')
      .in('durum', ['onayli', 'yolda'])
      .or(`kurye_id.eq.${id},kurye_id.is.null`)
      .order('created_at', { ascending: true })
    setGorevler(data || [])
  }

  async function cevrimiciToggle() {
    if (!kurye) return
    const yeniDurum = !cevrimici
    await supabase.from('kuryeler').update({ cevrimici: yeniDurum }).eq('id', kurye.id)
    setCevrimici(yeniDurum)
  }

  async function gorevKabul(siparis: Siparis) {
    if (!kurye) return
    await supabase.from('siparisler').update({
      durum: 'yolda', kurye_id: kurye.id
    }).eq('id', siparis.id)
    await supabase.from('siparis_gecmis').insert({
      siparis_id: siparis.id, durum: 'yolda',
      aciklama: `Kurye: ${kurye.ad}`
    })
    gorevleriGetir()
  }

  async function teslimatTamamla(siparis: Siparis) {
    if (!kurye) return
    await supabase.from('siparisler').update({ durum: 'teslim' }).eq('id', siparis.id)
    await supabase.from('siparis_gecmis').insert({
      siparis_id: siparis.id, durum: 'teslim'
    })
    await supabase.from('kuryeler').update({
      bugun_teslimat: (kurye.bugun_teslimat || 0) + 1
    }).eq('id', kurye.id)
    setKurye(prev => prev ? { ...prev, bugun_teslimat: prev.bugun_teslimat + 1 } : prev)
    gorevleriGetir()
  }

  useEffect(() => {
    if (!kurye) return
    const channel = supabase.channel('kurye-gorevler')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'siparisler' }, () => gorevleriGetir())
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [kurye])

  if (!kurye) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl p-8 w-full max-w-sm">
          <div className="flex items-center gap-2 mb-6">
            <Bike className="text-blue-600" size={24} />
            <h1 className="text-xl font-bold">Kurye Girişi</h1>
          </div>
          <input className="input-field mb-4" placeholder="Telefon numaranı gir"
            value={telefon} onChange={e => setTelefon(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && girisYap()} />
          <button onClick={girisYap} className="btn-primary">Giriş Yap</button>
        </div>
      </div>
    )
  }

  const aktifGorev = gorevler.find(g => g.kurye_id === kurye.id && g.durum === 'yolda')
  const bekleyenGorevler = gorevler.filter(g => !g.kurye_id && g.durum === 'onayli')

  return (
    <div className="min-h-screen bg-gray-50">
      <header className={`${cevrimici ? 'bg-green-600' : 'bg-gray-600'} text-white px-4 py-4`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-white/80">Merhaba,</p>
            <p className="font-bold">{kurye.ad}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm">{cevrimici ? 'Çevrimiçi' : 'Çevrimdışı'}</span>
            <button onClick={cevrimiciToggle}
              className={`w-12 h-6 rounded-full transition-colors relative ${cevrimici ? 'bg-white/30' : 'bg-black/30'}`}>
              <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform ${cevrimici ? 'translate-x-6' : 'translate-x-0.5'}`} />
            </button>
          </div>
        </div>
      </header>

      {/* İstatistikler */}
      <div className="grid grid-cols-3 bg-white border-b">
        {[
          { label: 'Bugün', value: kurye.bugun_teslimat },
          { label: 'Puan', value: kurye.puan?.toFixed(1) || '5.0' },
          { label: 'Bekleyen', value: bekleyenGorevler.length },
        ].map(({ label, value }) => (
          <div key={label} className="text-center py-3">
            <div className="text-xl font-bold text-gray-800">{value}</div>
            <div className="text-xs text-gray-500">{label}</div>
          </div>
        ))}
      </div>

      <div className="max-w-lg mx-auto px-4 py-4 space-y-4">
        {/* Aktif görev */}
        {aktifGorev && (
          <div className="card border-2 border-blue-500">
            <div className="flex items-center gap-2 mb-3">
              <Navigation size={16} className="text-blue-600" />
              <span className="font-semibold text-blue-600">Aktif Teslimat</span>
            </div>
            <p className="font-semibold text-gray-800">{aktifGorev.urun_detay}</p>
            <div className="flex items-start gap-2 mt-2 text-sm text-gray-600">
              <MapPin size={16} className="mt-0.5 flex-shrink-0 text-red-500" />
              <span>{aktifGorev.musteri_adres}, {aktifGorev.musteri_ilce}</span>
            </div>
            <a href={`tel:${aktifGorev.musteri_telefon}`}
              className="flex items-center gap-2 text-sm text-blue-600 mt-1">
              <Phone size={14} />{aktifGorev.musteri_telefon}
            </a>
            <button onClick={() => teslimatTamamla(aktifGorev)}
              className="btn-primary mt-3 bg-green-600 hover:bg-green-700">
              <CheckCircle size={18} /> Teslim Edildi
            </button>
          </div>
        )}

        {/* Bekleyen görevler */}
        {bekleyenGorevler.length > 0 && (
          <div>
            <h3 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
              <Clock size={16} /> Bekleyen Görevler ({bekleyenGorevler.length})
            </h3>
            <div className="space-y-3">
              {bekleyenGorevler.map(gorev => (
                <div key={gorev.id} className="card">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <span className="text-xs text-gray-400">{gorev.siparis_no}</span>
                      <p className="font-semibold text-gray-800 text-sm">{gorev.urun_detay}</p>
                      <div className="flex items-start gap-1 mt-1 text-xs text-gray-500">
                        <MapPin size={12} className="mt-0.5 flex-shrink-0" />
                        <span>{gorev.musteri_ilce}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-blue-600 text-sm">₺{gorev.tutar}</div>
                    </div>
                  </div>
                  {!aktifGorev && (
                    <button onClick={() => gorevKabul(gorev)}
                      className="btn-primary mt-3 py-2 text-sm">
                      <CheckCircle size={16} /> Görevi Kabul Et
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {bekleyenGorevler.length === 0 && !aktifGorev && cevrimici && (
          <div className="card text-center py-8">
            <Package size={32} className="text-gray-200 mx-auto mb-2" />
            <p className="text-gray-400">Şu an yeni görev yok</p>
            <p className="text-xs text-gray-300 mt-1">Yeni sipariş gelince burada görünür</p>
          </div>
        )}

        {!cevrimici && (
          <div className="card text-center py-8 bg-gray-100">
            <Bike size={32} className="text-gray-300 mx-auto mb-2" />
            <p className="text-gray-500">Çevrimdışısın</p>
            <p className="text-xs text-gray-400 mt-1">Görev almak için çevrimiçi ol</p>
          </div>
        )}
      </div>
    </div>
  )
}
