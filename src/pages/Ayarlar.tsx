import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, History, IdCard, LogOut, Palette, Pencil, ShieldCheck, SlidersHorizontal, Type } from 'lucide-react';
import { useApp, type Skin } from '../state/AppContext';
import { BottomSheet } from '../components/BottomSheet';
import { Badge, Card, KV, Note, Segmented } from '../components/ui';

const SKINS: { k: Skin; ad: string; d: string; pv: [string, string, string, string] }[] = [
  { k: 'sistem', ad: 'Sistem', d: 'Telefonun açık/koyu ayarını izler', pv: ['#F7F3EA', '#FFFFFF', '#2E6B3A', '#13120E'] },
  { k: 'klasik', ad: 'Klasik Çiftlik', d: 'Krem zemin, çiftlik yeşili', pv: ['#F7F3EA', '#FFFFFF', '#2E6B3A', '#7A5230'] },
  { k: 'gece', ad: 'Gece', d: 'Koyu, gözü yormaz; sabah/akşam sağımı', pv: ['#13120E', '#1D1B16', '#74C083', '#D6A97E'] },
  { k: 'gunes', ad: 'Güneş', d: 'En yüksek kontrast; güneş altında', pv: ['#FFFFFF', '#FFFFFF', '#145A1E', '#000000'] },
  { k: 'dogal', ad: 'Doğal', d: 'Toprak ve zeytin yeşili tonları', pv: ['#EFE8DA', '#FBF7EE', '#4E6B2E', '#8B5A2B'] },
];
const MOD = {
  sut: { ad: 'Süt takip yöntemi', sec: { tank: ['Tank bazlı toplu takip (varsayılan)', 'Sabah/akşam veya günlük toplam süt girilir; hayvan başı verim tutulmaz.'], hayvan: ['Hayvan bazlı takip', 'Her sağmal inek için sabah ve akşam litre girilir; hayvan başı verim raporları açılır.'] },
    etki: { hayvan: ['Süt ekle ekranı sağmal ineklerin listesi olur.', 'Ölçülmeyen inek "ölçülmedi" sayılır, sıfır yazılmaz.', 'İlaçlı ineğin sütü tanktan otomatik ayrılır.', 'Önceki toplam kayıtlar hayvanlara dağıtılmaz.'], tank: ['Süt ekle ekranı toplam girişe döner.', 'Eski hayvan ölçümleri silinmez.', 'İlaçlı süt toplam olarak elle girilir.'] } },
  yem: { ad: 'Yem takip yöntemi', sec: { grup: ['Grup bazlı (varsayılan)', 'Sağmal, kuru, düve, tosun, dana, buzağı gruplarına kg/baş/gün rasyon.'], hayvan: ['Hayvan bazlı', 'Her hayvana ayrı rasyon; hayvan başı yem maliyeti.'] },
    etki: { hayvan: ['Her hayvana grubunun rasyonu kopyalanır, düzenlenebilir.', 'Tüketim hayvan rasyonlarının toplamından hesaplanır.', 'Geçmiş grup tüketimi geriye dağıtılmaz.'], grup: ['Tüketim grup rasyonu × hayvan sayısından hesaplanır.', 'Hayvan rasyonları geçmişte kalır.'] } },
} as const;

export function Ayarlar() {
  const nav = useNavigate();
  const app = useApp();
  const [adAcik, setAdAcik] = useState(false);
  const [a1, setA1] = useState(app.uygulamaAdi);
  const [a2, setA2] = useState(app.isletmeAdi);
  const [hata, setHata] = useState('');
  const [onay, setOnay] = useState<{ alan: 'sut' | 'yem'; v: string } | null>(null);
  const mevcut = (alan: 'sut' | 'yem') => (alan === 'sut' ? app.sutMod : app.yemMod);

  return (
    <>
      <div className="page-title"><button className="icon-btn" aria-label="Geri" onClick={() => nav(-1)}><ArrowLeft aria-hidden /></button><h1 style={{ flex: 1 }}>Ayarlar</h1></div>

      <Card title="Uygulama ve işletme" icon={IdCard} right={<button className="btn sm" onClick={() => { setA1(app.uygulamaAdi); setA2(app.isletmeAdi); setHata(''); setAdAcik(true); }}><Pencil aria-hidden />Düzenle</button>}>
        <KV rows={[['Uygulama adı', <>{app.uygulamaAdi} <Badge>örnek</Badge></>], ['İşletme adı', <>{app.isletmeAdi} <Badge>örnek</Badge></>]]} />
      </Card>

      <Card title="Görünüm ve tema" icon={Palette}>
        <div className="skins" role="group" aria-label="Tema seçimi">
          {SKINS.map((s) => (
            <button key={s.k} className="skin" aria-pressed={app.skin === s.k} onClick={() => app.setSkin(s.k)}>
              {app.skin === s.k && <span className="ok"><Check aria-hidden /></span>}
              <span className="pv" style={{ background: s.pv[0] }}><span className="bar1" style={{ background: s.pv[2] }} /><span className="row"><span style={{ background: s.pv[1] }} /><span style={{ background: s.pv[3] }} /></span></span>
              <b>{s.ad}</b><small>{s.d}</small>
            </button>
          ))}
        </div>
        <div className="field" style={{ marginTop: 14 }}>
          <span className="lbl" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Type aria-hidden />Yazı boyutu</span>
          <Segmented big label="Yazı boyutu" value={app.yazi} onChange={app.setYazi} options={[{ v: 'normal', l: 'Normal' }, { v: 'buyuk', l: 'Büyük' }, { v: 'cokbuyuk', l: 'Çok büyük' }]} />
        </div>
      </Card>

      <Card title="Gelişmiş ayarlar" icon={SlidersHorizontal}>
        {(['sut', 'yem'] as const).map((alan) => (
          <div className="field" key={alan} style={{ marginBottom: 14 }}>
            <span className="lbl">{MOD[alan].ad}</span>
            <div className="modes">
              {Object.entries(MOD[alan].sec).map(([v, [t, d]]) => (
                <button key={v} className="modecard" aria-pressed={mevcut(alan) === v} onClick={() => mevcut(alan) !== v && setOnay({ alan, v })}>
                  <span className="rd" /><span><b>{t}</b><small>{d}</small></span>
                </button>
              ))}
            </div>
          </div>
        ))}
        <p className="muted" style={{ margin: 0 }}>İki seçim birbirinden bağımsızdır. Değişiklik yalnız sonraki kayıtları etkiler; geçmiş kayıtlar dönüştürülmez.</p>
        {app.gecmis.length > 0 && <div className="timeline" style={{ marginTop: 10 }}>
          {[...app.gecmis].reverse().map((h, i) => <div className="tl" key={i}><div className="ic"><History aria-hidden /></div><div><b>{h.alan}: {h.eski} → {h.yeni}</b><div className="d">{h.d.toLocaleString('tr-TR')}</div></div></div>)}
        </div>}
      </Card>

      <button className="btn block" onClick={() => { app.cikisYap(); nav('/giris', { replace: true }); }}><LogOut aria-hidden />Çıkış yap</button>

      <BottomSheet open={adAcik} title="Uygulama ve işletme adı" onClose={() => setAdAcik(false)}>
        <div className="form">
          <div className="field"><label htmlFor="nm_app">Uygulama adı</label><input className="inp" id="nm_app" value={a1} onChange={(e) => setA1(e.target.value)} /><span className="hint">Giriş ekranında ve telefon ana ekranında görünür.</span></div>
          <div className="field"><label htmlFor="nm_farm">İşletme adı</label><input className="inp" id="nm_farm" value={a2} onChange={(e) => setA2(e.target.value)} /><span className="hint">Üst çubukta, karnede ve raporlarda görünür.</span>{hata && <span className="err">{hata}</span>}</div>
          <button className="btn block primary" onClick={() => { if (!a1.trim() || !a2.trim()) return setHata('İki ad da boş bırakılamaz.'); app.setAdlar(a1.trim(), a2.trim()); setAdAcik(false); app.toast('Adlar kaydedildi'); }}><Check aria-hidden />Kaydet</button>
        </div>
      </BottomSheet>

      <BottomSheet open={!!onay} title={onay ? MOD[onay.alan].ad + ' değişikliği' : ''} onClose={() => setOnay(null)}>
        {onay && (() => {
          const M = MOD[onay.alan] as unknown as { sec: Record<string, [string, string]>; etki: Record<string, string[]> };
          return (
            <div className="form">
              <div className="calc" style={{ background: 'var(--surface-2)' }}><div><div className="muted">Şu an</div><b style={{ fontSize: 17 }}>{M.sec[mevcut(onay.alan)][0]}</b></div><ArrowRight aria-hidden /><div style={{ textAlign: 'right' }}><div className="muted">Yeni</div><b style={{ fontSize: 17 }}>{M.sec[onay.v][0]}</b></div></div>
              <div><b>Bugünden itibaren şunlar değişir:</b><ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{M.etki[onay.v].map((x) => <li key={x}>{x}</li>)}</ul></div>
              <Note icon={ShieldCheck}>Geçmiş kayıtlar silinmez ve dönüştürülmez. Değişiklik tarih ve kullanıcıyla kayda yazılır.</Note>
              <button className="btn block primary" onClick={() => { app.setMod(onay.alan, onay.v); app.toast(M.sec[onay.v][0] + ' seçildi'); setOnay(null); }}><Check aria-hidden />Değişikliği onayla</button>
              <button className="btn block" onClick={() => setOnay(null)}>Vazgeç</button>
            </div>
          );
        })()}
      </BottomSheet>
    </>
  );
}
