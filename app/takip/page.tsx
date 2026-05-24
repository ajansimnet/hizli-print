'use client'
import { useState, useEffect } from 'react'
import { supabase, DURUM_LABELS, DURUM_COLORS, type Siparis } from '@/lib/supabase'
import { Search, Package, Printer, Truck, CheckCircle, Clock, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

const ADIMLAR = [
  { key: 'bekliyor', label: 'Sipariş Alındı', icon: Package },
  { key: 'onayli', label: 'Onaylandı', icon: CheckCircle },
  { key: 'baskida', label: 'Baskıda', icon: Printer },
  { key: 'yolda', label: 'Yolda', icon: Truck },
  { key: 'teslim', label: 'Teslim Edildi', icon: CheckCircle },
]

const DURUM_SIRALAMA: Record<string, number> = {
  bekliyor: 0, onayli: 1, baskida: 2, yolda: 3, teslim: 4
}

export default function TakipSayfasi() {
  const [telefon, setTelefon] = useState('')
  const [siparisler, setSiparisler] = useState<Siparis[]>([])
  const [yukleniyor, setYukleniyor] = useState(false)
  const [aranди, setArandi] = useState(false)

  async function siparisleriGetir() {
    if (!telefon.trim()) return
    setYukleniyor(true)
    setArandi(true)
    const { data } = await supabase.from('siparisler')
      .select('*')
      .eq('musteri_telefon', telefon.trim())
      .order('created_at', { ascending: false })
    setSiparisler(data || [])
    setYukleniyor(false)
  }

  // Realtime güncelleme
  useEffect(() => {
    if (!arandi) return
    const channel = supabase.channel('siparis-takip')
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'siparisler',
        filter: `musteri_telefon=eq.${telefon}`
      }, payload => {
        setSiparisler(prev => prev.map(s =>
          s.id === payload.new.id ? { ...s, ...payload.new } : s
        ))
      }).subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [arandi, telefon])

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-blue-600 text-white px-4 py-4 flex items-center gap-3">
        <Link href="/"><ArrowLeft size={20} /></Link>
        <span className="font-bold">Sipariş Takibi</span>
      </header>

      <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
        <div className="card">
          <h2 className="font-semibold text-gray-800 mb-3">Siparişini Takip Et</h2>
          <div className="flex gap-2">
            <input className="input-field" placeholder="Telefon numaranı gir"
              value={telefon} onChange={e => setTelefon(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && siparisleriGetir()} />
            <button onClick={siparisleriGetir}
              className="bg-blue-600 text-white px-4 rounded-xl hover:bg-blue-700 transition-colors">
              <Search size={18} />
            </button>
          </div>
        </div>

        {yukleniyor && (
          <div className="text-center py-8 text-gray-400">Yükleniyor...</div>
        )}

        {arandi && !yukleniyor && siparisler.length === 0 && (
          <div className="card text-center py-6">
            <Package size={32} className="text-gray-300 mx-auto mb-2" />
            <p className="text-gray-500">Bu numaraya ait sipariş bulunamadı.</p>
          </div>
        )}

        {siparisler.map(siparis => {
          const mevcutAdim = DURUM_SIRALAMA[siparis.durum] || 0
          return (
            <div key={siparis.id} className="card space-y-4">
              {/* Sipariş başlık */}
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-xs text-gray-400">{siparis.siparis_no}</span>
                  <h3 className="font-semibold text-gray-800">{siparis.urun_detay}</h3>
                  <p className="text-sm text-gray-500">
                    {new Date(siparis.created_at).toLocaleDateString('tr-TR', {
                      day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'
                    })}
                  </p>
                </div>
                <span className={`badge ${DURUM_COLORS[siparis.durum]}`}>
                  {DURUM_LABELS[siparis.durum]}
                </span>
              </div>

              {/* Zaman çizelgesi */}
              <div className="space-y-3">
                {ADIMLAR.map((adim, i) => {
                  const tamamlandi = i <= mevcutAdim
                  const aktif = i === mevcutAdim
                  const Icon = adim.icon
                  return (
                    <div key={adim.key} className="flex gap-3 items-start">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                        tamamlandi ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-400'
                      } ${aktif ? 'ring-2 ring-blue-300' : ''}`}>
                        <Icon size={16} />
                      </div>
                      <div className="flex-1 pt-1">
                        <p className={`text-sm font-medium ${tamamlandi ? 'text-gray-800' : 'text-gray-400'}`}>
                          {adim.label}
                        </p>
                        {aktif && siparis.durum === 'yolda' && (
                          <p className="text-xs text-blue-600 flex items-center gap-1 mt-0.5">
                            <Clock size={12} /> Tahmini 20-30 dakika
                          </p>
                        )}
                      </div>
                      {i < ADIMLAR.length - 1 && (
                        <div className={`absolute ml-4 mt-8 w-0.5 h-6 ${tamamlandi ? 'bg-blue-600' : 'bg-gray-200'}`} />
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Fiyat */}
              <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                <span className="text-sm text-gray-500">Toplam tutar</span>
                <span className="font-bold text-blue-600">₺{siparis.tutar}</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
