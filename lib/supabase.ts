import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Siparis = {
  id: string
  siparis_no: string
  musteri_ad: string
  musteri_telefon: string
  musteri_email?: string
  musteri_adres: string
  musteri_ilce: string
  urun_turu: string
  urun_detay: string
  adet: number
  tutar: number
  durum: 'bekliyor' | 'onayli' | 'baskida' | 'yolda' | 'teslim' | 'iptal'
  dosya_url?: string
  notlar?: string
  kurye_id?: string
  matbaa?: string
  odeme_durumu: string
  puan_kazanildi: number
  created_at: string
  updated_at: string
}

export type Musteri = {
  id: string
  ad: string
  telefon: string
  email?: string
  adres?: string
  ilce?: string
  toplam_puan: number
  toplam_siparis: number
  toplam_harcama: number
  uyelik_seviyesi: 'bronz' | 'gumus' | 'altin' | 'vip'
}

export type Kurye = {
  id: string
  ad: string
  telefon: string
  aktif: boolean
  cevrimici: boolean
  bugun_teslimat: number
  puan: number
}

export const DURUM_LABELS: Record<string, string> = {
  bekliyor: 'Bekliyor',
  onayli: 'Onaylandı',
  baskida: 'Baskıda',
  yolda: 'Yolda',
  teslim: 'Teslim Edildi',
  iptal: 'İptal'
}

export const DURUM_COLORS: Record<string, string> = {
  bekliyor: 'bg-gray-100 text-gray-700',
  onayli: 'bg-blue-100 text-blue-700',
  baskida: 'bg-amber-100 text-amber-700',
  yolda: 'bg-purple-100 text-purple-700',
  teslim: 'bg-green-100 text-green-700',
  iptal: 'bg-red-100 text-red-700'
}
