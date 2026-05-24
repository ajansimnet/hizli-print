import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(req: NextRequest) {
  try {
    const body = await req.formData()
    const data: Record<string, string> = {}
    body.forEach((value, key) => { data[key] = value.toString() })

    const { platform_order_id, payment_status, installment } = data

    if (!platform_order_id) {
      return NextResponse.json({ error: 'Sipariş no bulunamadı' }, { status: 400 })
    }

    if (payment_status === 'success' || payment_status === '1') {
      // Ödeme başarılı - sipariş güncelle
      const { data: siparis } = await supabase
        .from('siparisler')
        .update({ odeme_durumu: 'odendi', durum: 'onayli', shopier_odeme_id: installment })
        .eq('siparis_no', platform_order_id)
        .select().single()

      if (siparis) {
        // Puan kazandır (her ₺1 = 5 puan)
        const puan = Math.floor(Number(siparis.tutar) * 5)

        // Müşteri puan güncelle
        const { data: musteri } = await supabase
          .from('musteriler')
          .select('*')
          .eq('telefon', siparis.musteri_telefon)
          .single()

        if (musteri) {
          const yeniPuan = musteri.toplam_puan + puan
          const yeniHarcama = Number(musteri.toplam_harcama) + Number(siparis.tutar)
          const yeniSiparis = musteri.toplam_siparis + 1

          // Seviye hesapla
          let seviye = 'bronz'
          if (yeniPuan >= 15000) seviye = 'vip'
          else if (yeniPuan >= 5000) seviye = 'altin'
          else if (yeniPuan >= 1000) seviye = 'gumus'

          await supabase.from('musteriler').update({
            toplam_puan: yeniPuan,
            toplam_harcama: yeniHarcama,
            toplam_siparis: yeniSiparis,
            uyelik_seviyesi: seviye
          }).eq('telefon', siparis.musteri_telefon)
        } else {
          // Yeni müşteri oluştur
          await supabase.from('musteriler').insert({
            ad: siparis.musteri_ad,
            telefon: siparis.musteri_telefon,
            email: siparis.musteri_email,
            adres: siparis.musteri_adres,
            ilce: siparis.musteri_ilce,
            toplam_puan: puan,
            toplam_siparis: 1,
            toplam_harcama: siparis.tutar
          })
        }

        // Puan hareketi kaydet
        await supabase.from('puan_hareketleri').insert({
          musteri_telefon: siparis.musteri_telefon,
          siparis_id: siparis.id,
          hareket: 'kazanildi',
          puan: puan,
          aciklama: `${siparis.urun_detay} siparişi`
        })

        // Sipariş geçmiş kaydet
        await supabase.from('siparis_gecmis').insert({
          siparis_id: siparis.id,
          durum: 'onayli',
          aciklama: 'Ödeme alındı, sipariş onaylandı'
        })
      }
    } else {
      // Ödeme başarısız
      await supabase.from('siparisler')
        .update({ odeme_durumu: 'basarisiz' })
        .eq('siparis_no', platform_order_id)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Webhook hatası:', error)
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({ status: 'Shopier webhook aktif' })
}
