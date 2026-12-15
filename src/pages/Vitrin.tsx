/**
 * Bileşen vitrini (tasarım v2, Bölüm 6): ortak bileşenler bütün durumlarıyla, üstteki seçiciyle her görünüm,
 * açık/koyu ve Güneş modunda. Yalnız geliştirme ve önizleme ortamında açılır; canlı adreste yoktur.
 */
import { useState } from 'react';
import { Baby, Milk, Pill, Plus, Syringe, Tag, Trash2, WifiOff, Wheat } from 'lucide-react';
import { Badge, Card, EmptyState, Note, Segmented } from '../components/ui';
import { DurumNoktasi, Fis, Grup, Iskelet, ListeOgesi, Rozet, UyariKutusu } from '../components/ui/v2';
import { Anahtar, SayacSatiri, SayiAlani } from '../components/form';
import { gorunumYaz, SECILEBILIR, useGorunum, type GorunumAdi } from '../lib/gorunum';
const AD: Record<GorunumAdi, string> = { sakin: 'Sakin Çiftlik', toprak: 'Toprak ve Işık', net: 'Net Kontrol', klasik: 'Klasik' };

export default function Vitrin() {
  const g = useGorunum();
  const [seg, setSeg] = useState<'a' | 'b' | 'c'>('a');
  const [cip, setCip] = useState('Tümü');
  const [sabah, setSabah] = useState('191');
  const [bos, setBos] = useState('');
  const [anahtar, setAnahtar] = useState(true);
  return (
    <main className="vitrin">
      <header className="vitrin-ust">
        <h1>Bileşen vitrini</h1>
        <Segmented big label="Görünüm" value={g.gorunum} onChange={(v: GorunumAdi) => gorunumYaz({ gorunum: v })} options={SECILEBILIR.map((k) => ({ v: k, l: AD[k] }))} />
        <Segmented big label="Mod" value={g.mod} onChange={(v) => gorunumYaz({ mod: v })} options={[{ v: 'sistem', l: 'Sistem' }, { v: 'acik', l: 'Açık' }, { v: 'koyu', l: 'Koyu' }]} />
        <Anahtar etiket="Güneş modu" acik={g.gunes} onChange={(v) => gorunumYaz({ gunes: v })} />
      </header>

      <Card title="Düğmeler">
        <div className="vitrin-sira">
          <button className="btn primary">Kaydet</button>
          <button className="btn">Vazgeç</button>
          <button className="btn ghost">Ayrıntı</button>
          <button className="btn danger"><Trash2 aria-hidden />Sil</button>
          <button className="btn danger-outline">Kaydı sil</button>
          <button className="btn primary" disabled>Devre dışı</button>
          <button className="btn primary" disabled aria-busy="true">Kaydediliyor…</button>
          <button className="btn sm">Küçük</button>
        </div>
        <button className="btn primary block">Ana eylem (56 px)</button>
      </Card>

      <Card title="Segment, filtre çipi, anahtar">
        <Segmented big label="Örnek segment" value={seg} onChange={setSeg} options={[{ v: 'a', l: 'Sabah + akşam' }, { v: 'b', l: 'Günlük toplam' }, { v: 'c', l: 'Kapalı' }]} />
        <div className="chips" role="group" aria-label="Örnek filtre" style={{ marginTop: 12 }}>
          {['Tümü', 'Sağmal', 'Gebe', 'İlaç bekleme', 'Doğum yakın'].map((c, i) => <button key={c} className="chip" aria-pressed={cip === c} onClick={() => setCip(c)}>{c}<span className="cnt">{[23, 12, 8, 1, 2][i]}</span></button>)}
        </div>
        <Anahtar etiket="Örnek anahtar" alt="Açıklama satırı" acik={anahtar} onChange={setAnahtar} />
      </Card>

      <Card title="Rozet ve durum noktası">
        <div className="vitrin-sira">
          <Rozet ton="vurgu">Gebe</Rozet><Rozet ton="uyari" simge={Baby}>Doğum yakın</Rozet><Rozet ton="tehlike" simge={Pill}>İlaç bekleme</Rozet><Rozet ton="bilgi">Tohumlandı</Rozet><Rozet>Kuru</Rozet>
        </div>
        <div className="vitrin-sira">
          <DurumNoktasi ton="vurgu">Sağmal</DurumNoktasi><DurumNoktasi ton="uyari">Doğum yakın</DurumNoktasi><DurumNoktasi ton="tehlike">İlaç bekleme</DurumNoktasi><DurumNoktasi>Olağan</DurumNoktasi>
        </div>
        <div className="vitrin-sira"><Badge ton="ok">Eski rozet</Badge><Badge ton="warn">Uyarı</Badge><Badge ton="danger">Tehlike</Badge><Badge ton="earth">Toprak</Badge></div>
      </Card>

      <Grup baslik="Bugün" sag={<button className="linkbtn">Tümü (5)</button>} alt="Grup altı açıklaması.">
        <ListeOgesi simge={Milk} baslik="Bugünün sütü girilmedi" alt="Dün 386 L" onClick={() => undefined} />
        <ListeOgesi simge={Pill} ton="tehlike" baslik="Pamuk ilaç bekleme süresinde" alt="16 Aralık'a kadar" sag={<Rozet ton="tehlike">2 gün</Rozet>} onClick={() => undefined} />
        <ListeOgesi simge={Baby} ton="uyari" baslik="Benekli doğuma yakın" alt="5 gün kaldı" onClick={() => undefined} />
        <ListeOgesi simge={Syringe} ton="bilgi" baslik="Şap aşısı" alt="Tıklanamaz satır" sag="23 hayvan" />
      </Grup>

      <Grup baslik="Süt girişi: satır sayacı">
        <SayacSatiri etiket="Sabah" deger={sabah} onChange={setSabah} ipucu="Dün: 191 L" />
        <SayacSatiri etiket="Akşam" deger={bos} onChange={setBos} uyari="Boş bırakılırsa bu sağım kaydedilmez." />
        <SayacSatiri etiket="Buzağılara" deger="5" onChange={() => undefined} hata="Ayrılan süt toplamı günün sütünden fazla olamaz." />
      </Grup>

      <Card title="Klasik sayı alanı"><SayiAlani etiket="Litre" birim="L" deger="12" onChange={() => undefined} ipucu="İpucu satırı" /><SayiAlani etiket="Hatalı" birim="L" deger="-1" onChange={() => undefined} hata="Geçerli bir sayı girin." /></Card>

      <UyariKutusu ton="tehlike" baslik="Pamuk ilaç bekleme süresinde.">Sütü 16 Aralık'a kadar tanka katılmaz.</UyariKutusu>
      <UyariKutusu ton="uyari" baslik="Yem azalıyor.">Besi yemi 5 gün yeter.</UyariKutusu>
      <UyariKutusu ton="bilgi" baslik="Bilgi.">Ölçüm günü pazartesi.</UyariKutusu>
      <Note icon={Tag}>Eski not kutusu.</Note>

      <Fis satirlar={[{ ad: 'Toplam sağım', deger: '386 L' }, { ad: 'Buzağılara', deger: '11 L', eksi: true }, { ad: 'İlaçlı süt', deger: '17 L', eksi: true }]} toplam={{ ad: 'Tanka giden', deger: '358 L' }} />

      <EmptyState icon={Wheat} title="Henüz yem yok" text="İlk yem alımınızı girin." action={<button className="btn primary"><Plus aria-hidden />Yem ekle</button>} />
      <Iskelet satir={4} />
      <div className="cevrimdisi-serit" role="status"><WifiOff aria-hidden /><span><b>İnternet yok.</b> Kayıtlar telefonda saklanıyor.</span></div>
    </main>
  );
}
