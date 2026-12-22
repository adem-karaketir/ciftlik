/** Yönetim › Ayarlar › Agrovia AI: gerçek servisin (Groq) çağrı kotası ve başkalarına açmadan önceki iki onay (74. dosya). */
import { useState } from 'react';
import { aiOnayla, aiServisAyarla, type AiOzet, type AiServisSinir } from '../data/asistan';
import { KV } from '../components/ui';
import { Anahtar, sayi, SayiAlani } from '../components/form';
import { nf } from '../lib/format';

const ALAN: [keyof AiServisSinir, string, number][] = [
  ['servis_dk_istek', 'Dakikada en çok çağrı', 30], ['servis_gun_istek', '24 saatte en çok çağrı', 1000],
  ['servis_dk_parca', 'Dakikada en çok metin parçası', 8000], ['servis_gun_parca', '24 saatte en çok metin parçası', 200000],
];
const ilk = (o: AiOzet) => Object.fromEntries(ALAN.map(([k]) => [k, String(o.ayar[k] ?? '')])) as Record<keyof AiServisSinir, string>;

export function YonetimAsistanServis({ o, al, toast }: { o: AiOzet; al: (x: AiOzet) => void; toast: (m: string) => void }) {
  const [f, setF] = useState(() => ilk(o));
  const [bekle, setBekle] = useState(false);
  const s = o.servis;
  if (!s) return <p className="muted" style={{ margin: 0 }}>Servis kotası için Supabase'te 20270211000001_asistan_servis_kota.sql (74. dosya) çalıştırılmalı.</p>;
  const yap = async (is: () => Promise<AiOzet>, mesaj: string) => {
    setBekle(true);
    try { al(await is()); toast(mesaj); } catch { toast('Kaydedilemedi. Değerleri kontrol edin.'); } finally { setBekle(false); }
  };
  const kaydet = () => {
    const d = Object.fromEntries(ALAN.map(([k]) => [k, Math.round(sayi(f[k]))])) as unknown as AiServisSinir;
    const hatali = ALAN.find(([k, , enCok]) => !(d[k] >= 0 && d[k] <= enCok));
    if (hatali) { toast(`${hatali[1]}: 0 ile ${nf(hatali[2])} arasında olmalı`); return; }
    void yap(() => aiServisAyarla(d), 'Servis sınırları kaydedildi');
  };
  const { ayar } = o;
  return (
    <div className="ayar-alt" role="group" aria-label="Groq servis kotası" style={{ display: 'grid', gap: 12 }}>
      <b>Groq servis kotası</b>
      <p className="muted" style={{ margin: 0 }}>Soru hakkından ayrıdır: servise giden gerçek çağrıları sınırlar. Sınır dolunca soru gönderilmez, ücretli servise geçilmez.</p>
      <Anahtar etiket="Zero Data Retention açık" acik={!!ayar.zdr_onay} onChange={(v) => void yap(() => aiOnayla('zdr', v), v ? 'Onay kaydedildi' : 'Onay kaldırıldı')} alt="Groq panelinde Data Controls sayfasında açık olduğunu gördükten sonra işaretleyin." />
      <Anahtar etiket="Ücretsiz plan sınırlarına baktım" acik={!!ayar.sinir_onay} onChange={(v) => void yap(() => aiOnayla('sinir', v), v ? 'Onay kaydedildi' : 'Onay kaldırıldı')} alt="Groq panelinde Limits sayfasındaki sayılar aşağıdakilerden düşük olmamalı. Model değişince yeniden bakılır." />
      {ALAN.map(([k, ad]) => <SayiAlani key={k} etiket={ad} deger={f[k]} onChange={(v) => setF({ ...f, [k]: v })} />)}
      <button className="btn block" disabled={bekle} onClick={kaydet}>{bekle ? 'Kaydediliyor…' : 'Servis sınırlarını kaydet'}</button>
      <KV rows={[
        ['Son 24 saat', `${nf(s.gun_istek)} çağrı • ${nf(s.gun_parca)} parça`],
        ['Son 1 dakika', `${nf(s.dk_istek)} çağrı • ${nf(s.dk_parca)} parça`],
        ['Kullanımı bilinmeyen çağrı', nf(s.belirsiz)],
        ['Groq\'un bildirdiği sınır', s.gozlem ? `Günde ${s.gozlem.gun_istek == null ? '–' : nf(s.gozlem.gun_istek)} çağrı • dakikada ${s.gozlem.dk_parca == null ? '–' : nf(s.gozlem.dk_parca)} parça` : 'Henüz yok'],
      ]} />
    </div>
  );
}
