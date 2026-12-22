/** Yönetim › Ayarlar › Agrovia AI: kime açık, sınırlar, deneme işletmeleri ve kullanım sayıları (soru metni tutulmaz, görünmez). */
import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { aiAyarla, aiOzetGetir, aiYerSec, type AiOzet, type AiYayin } from '../data/asistan';
import { Badge, Card, KV } from '../components/ui';
import { Anahtar, MetinAlani, sayi, SayiAlani } from '../components/form';
import { nf } from '../lib/format';
import { YonetimAsistanServis } from './YonetimAsistanServis';

const saatYaz = () => new Date().toLocaleTimeString('tr-TR');
const YAYIN: Record<AiYayin, [string, string]> = {
  kapali: ['Kapalı', 'Kimse görmez.'],
  yalniz_yonetici: ['Yalnız ben', 'Yalnız platform yöneticisi görür.'],
  secili: ['Seçili işletmeler', 'Yalnız aşağıda açtığınız işletme ve kooperatifler.'],
  acik: ['Herkes', 'Bütün işletmeler ve kooperatifler. Önce KVKK metni güncellenmeli ve avukat görüşü alınmalı.'],
};

/** Ekran açıkken kota ve kullanım sayıları bu aralıkla yenilenir; yazılan değerlere dokunulmaz */
const YENILE = 30_000;

export function YonetimAsistan() {
  const { toast } = useApp();
  const [o, setO] = useState<AiOzet | null | undefined>(undefined);
  const [f, setF] = useState({ kisi: '', isletme: '', genel: '', model: '' });
  const [bekle, setBekle] = useState(false);
  const surum = useRef(0), mesgul = useRef(false);
  const al = (x: AiOzet | null) => { surum.current++; setO(x); if (x) setF({ kisi: String(x.ayar.kisi_sinir), isletme: String(x.ayar.isletme_sinir), genel: String(x.ayar.genel_sinir), model: x.ayar.model }); };
  const [son, setSon] = useState<{ saat: string; hata: boolean } | null>(null);
  const [yenileniyor, setYenileniyor] = useState(false);
  useEffect(() => { void aiOzetGetir().then((x) => { al(x); setSon({ saat: saatYaz(), hata: false }); }, () => setO(null)); }, []);
  const yenile = useCallback(async () => {
    if (mesgul.current) return;
    mesgul.current = true; setYenileniyor(true);
    const s = surum.current;
    let x: AiOzet | null = null;
    try { x = await aiOzetGetir(); } catch { /* internet yok: son bilinen sayılar kalır */ }
    mesgul.current = false; setYenileniyor(false);
    if (s !== surum.current) return; // bu arada bir ayar kaydedildi: eski cevap yazılmaz
    if (x) { setO(x); setSon({ saat: saatYaz(), hata: false }); } else setSon((y) => ({ saat: y?.saat ?? '–', hata: true }));
  }, []);
  const acik = !!o;
  useEffect(() => {
    if (!acik) return;
    const don = () => { if (document.visibilityState === 'visible') void yenile(); };
    const t = setInterval(don, YENILE);
    document.addEventListener('visibilitychange', don); window.addEventListener('online', don);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', don); window.removeEventListener('online', don); };
  }, [acik, yenile]);
  if (o === undefined) return null;
  if (o === null) return <Card title="Agrovia AI" icon={Sparkles}><p className="muted" style={{ margin: 0 }}>Bu bölüm için önce Supabase'te 20270209000001_asistan.sql (72. dosya) çalıştırılmalı.</p></Card>;
  const kaydet = async (p: Partial<AiOzet['ayar']>, mesaj: string) => {
    const y = { ...o.ayar, ...p };
    if (o.servis && y.saglayici === 'groq' && (y.durum === 'secili' || y.durum === 'acik') && !(y.zdr_onay && y.sinir_onay)) {
      toast('Groq başkalarına açılmadan önce aşağıdaki iki onay işaretlenmeli'); return;
    }
    setBekle(true);
    try { al(await aiAyarla({ ...o.ayar, ...p })); toast(mesaj); } catch { toast('Kaydedilemedi. Değerleri kontrol edin.'); } finally { setBekle(false); }
  };
  const sinirKaydet = () => {
    const [k, i, g] = [f.kisi, f.isletme, f.genel].map((x) => Math.round(sayi(x)));
    if (![k, i, g].every((n) => Number.isFinite(n) && n >= 1) || !f.model.trim()) { toast('Sınırlar en az 1 olmalı, model adı boş olamaz'); return; }
    void kaydet({ kisi_sinir: k, isletme_sinir: i, genel_sinir: g, model: f.model.trim() }, 'Agrovia AI ayarı kaydedildi');
  };
  const sec = async (id: string, secili: boolean, koop: boolean) => {
    const degis = (L: AiOzet['isletmeler']) => L.map((x) => (x.id === id ? { ...x, secili } : x));
    try { await aiYerSec({ id, koop }, secili); surum.current++; setO({ ...o, ...(koop ? { kooperatifler: degis(o.kooperatifler ?? []) } : { isletmeler: degis(o.isletmeler) }) }); } catch { toast('Kaydedilemedi'); }
  };
  return (
    <Card title="Agrovia AI" icon={Sparkles} right={<Badge ton={o.ayar.durum === 'kapali' ? 'neutral' : 'ok'}>{YAYIN[o.ayar.durum][0]}</Badge>}>
      <div className="form">
        <div className="field"><span className="lbl">Kimler kullanabilir</span>
          <div className="modes">{(Object.keys(YAYIN) as AiYayin[]).map((k) => (
            <button key={k} className="modecard" aria-pressed={o.ayar.durum === k} disabled={bekle} onClick={() => { if (o.ayar.durum !== k) void kaydet({ durum: k }, `Agrovia AI: ${YAYIN[k][0]}`); }}>
              <span className="rd" /><span><b>{YAYIN[k][0]}</b><small>{YAYIN[k][1]}</small></span></button>))}</div>
        </div>
        {o.ayar.durum === 'secili' && <>
          <div className="ayar-alt" role="group" aria-label="Kooperatifler"><b>Kooperatifler</b>{!o.kooperatifler ? <p className="muted" style={{ margin: 0 }}>Kooperatif paneli için Supabase'te 20270210000001_asistan_kooperatif.sql (73. dosya) çalıştırılmalı.</p>
            : o.kooperatifler.map((x) => <Anahtar key={x.id} etiket={x.ad} acik={x.secili} onChange={(v) => void sec(x.id, v, true)} alt={x.kapali ? 'Kooperatif yöneticisi kapatmış; açsanız da görünmez.' : undefined} />)}</div>
          <div className="ayar-alt" role="group" aria-label="İşletmeler"><b>İşletmeler</b>{o.isletmeler.map((x) => <Anahtar key={x.id} etiket={x.ad} acik={x.secili} onChange={(v) => void sec(x.id, v, false)} alt={x.kapali ? 'İşletme sahibi kapatmış; açsanız da görünmez.' : undefined} />)}</div>
        </>}
        <Anahtar etiket="Deneme servisi" acik={o.ayar.saglayici === 'taklit'} onChange={(v) => void kaydet({ saglayici: v ? 'taklit' : 'groq' }, v ? 'Deneme servisi seçildi' : 'Groq seçildi')}
          alt={o.ayar.saglayici === 'taklit' ? 'Açık: dışarı bağlanmaz, "deneme cevabı" yazar.' : 'Kapalı: sorular Groq servisine gider (GROQ_API_KEY Supabase panelinde tanımlı olmalı).'} />
        <YonetimAsistanServis o={o} al={al} toast={toast} />
        <SayiAlani etiket="Kişi başı günlük soru" deger={f.kisi} onChange={(v) => setF({ ...f, kisi: v })} />
        <SayiAlani etiket="İşletme / kooperatif başı günlük soru" deger={f.isletme} onChange={(v) => setF({ ...f, isletme: v })} />
        <SayiAlani etiket="Bütün platform günlük soru" deger={f.genel} onChange={(v) => setF({ ...f, genel: v })} />
        <MetinAlani etiket="Model" deger={f.model} onChange={(v) => setF({ ...f, model: v })} />
        <button className="btn block primary" disabled={bekle} onClick={sinirKaydet}>{bekle ? 'Kaydediliyor…' : 'Sınırları kaydet'}</button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="muted" style={{ flex: 1 }}>{son?.hata ? `Yenilenemedi. Son güncelleme: ${son.saat}` : `Son güncelleme: ${son?.saat ?? '–'} • kendiliğinden yenilenir`}</span>
          <button className="btn sm" disabled={yenileniyor} onClick={() => void yenile()}><RefreshCw aria-hidden />Yenile</button>
        </div>
        <KV rows={[
          ['Bugün', `${nf(o.bugun.soru)} soru • ${nf(o.bugun.hak)} hak kullanıldı • ${nf(o.bugun.hata)} hata`],
          ['Son 7 gün', `${nf(o.hafta.soru)} soru • ${nf(o.hafta.kisi)} kişi`],
          ['Cevaplanan / yazı yok', `${nf(o.hafta.tamam)} / ${nf(o.hafta.bulunamadi)}`],
          ['Hata / ilaç-doz engeli', `${nf(o.hafta.hata)} / ${nf(o.hafta.denetim)}`],
          ['Ortalama süre', o.hafta.ort_ms == null ? '–' : `${nf(o.hafta.ort_ms / 1000, 1)} sn`],
          ['Kullanılan metin parçası', nf(o.hafta.parca)],
        ]} />
      </div>
    </Card>
  );
}
