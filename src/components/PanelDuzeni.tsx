/**
 * Ana panelin kart düzeni ve "Paneli düzenle" modu (Sürüm 3.23).
 * Bilgisayarda kartlar sürükle-bırak veya oklarla taşınır, sütun değiştirilir; telefonda ▲ ▼ ile sıralanır. Kartlar gizlenebilir.
 */
import { Fragment, useState, type DragEvent, type ReactNode } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, GripVertical, LayoutGrid, Plus, RotateCcw, X } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { UrunMenusu } from './UrunMenusu';
import { usePanelDuzenleri } from '../lib/panelKayit';
import { KART_AD, KOLON_AD, VARSAYILAN, ayniMi, duzenNormal, kartEkle, kartKaldir, kaydir, tasi, type Duzen, type DuzenTuru, type KartId } from '../domain/panelDuzen';

/** "Kart ekle" listesinde kartın ne gösterdiği (Sürüm 3.71) */
const KART_ACIKLAMA: Record<KartId, string> = {
  karsilama: 'Selamlama, dünkü süt, tank ve kooperatif bakiyesi', bugun: 'Süt girişi, acil işler, görevler ve hatırlatmalar tek listede',
  hizli: 'Süt gir, yem gir, fiyat gir, ekstre düğmeleri', isler: 'Görev listesi ve hatırlatma sayısı (eski kart)', hava: 'Bugün ve önümüzdeki günlerin havası',
  rakamlar: 'Süt, yem ve dana fiyatları', maliyet: 'Litre başına masraf ve kalan', sut: 'Süt ve yem alımı grafikleri', karne: 'Geçen ayın kooperatif karnesi',
  dagilim: 'İnek, düve, tosun, dana, buzağı sayıları', inek: 'Boş, tohumlu, gebe inekler',
};

export function PanelDuzeni({ kartlar, tur, kullanici, urunsuz }: { kartlar: Record<KartId, ReactNode>; tur: DuzenTuru; kullanici?: string; /** Kehribar: ürün geçişi sayfanın kendisindedir */ urunsuz?: boolean }) {
  const { toast } = useApp();
  const { duzenler, kaydet, hesapta } = usePanelDuzenleri(kullanici);
  const ilk = duzenNormal(tur, VARSAYILAN[tur]);
  const kayitli = duzenler[tur] ? duzenNormal(tur, duzenler[tur]) : ilk;
  const [taslak, setTaslak] = useState<{ tur: DuzenTuru; d: Duzen } | null>(null);
  const [surukle, setSurukle] = useState<KartId | null>(null);
  const [hedef, setHedef] = useState<{ id: KartId; alt: boolean } | null>(null);
  const [kaydediliyor, setK] = useState(false);
  // Ekran genişliği değişirse (telefon ↔ bilgisayar) yarım kalan düzenleme bırakılır
  const duzenleme = taslak && taslak.tur === tur ? taslak.d : null;
  const d = duzenleme ?? kayitli;
  const masa = tur !== 'tel';
  /** yetkisi olmayan kart (ör. personelde karne) hiç gösterilmez */
  const var_ = (id: KartId) => kartlar[id] != null;
  const kolonlar = d.kolonlar.map((k) => k.filter(var_));
  /** düzenlemede kaldırılmış kartlar sütunda değil, "Kart ekle" listesinde durur */
  const gorunen = (k: KartId[]) => k.filter((id) => !d.gizli.includes(id));
  const eklenebilir = d.gizli.filter(var_);

  const bitir = async () => {
    if (!duzenleme) return;
    setK(true);
    const r = await kaydet({ ...duzenler, [tur]: duzenleme });
    setK(false);
    setTaslak(null);
    toast(r.hata ?? (r.yer === 'hesap' ? 'Panel düzeni hesabınıza kaydedildi; diğer cihazlarınızda da böyle görünür'
      : 'Panel düzeni bu cihazda kaydedildi' + (kullanici && hesapta === false ? ' (hesaba kaydetmek için SQL eki gerekli)' : '')));
  };

  const birak = (e: DragEvent, id: KartId | null, kolon: number) => {
    e.preventDefault(); e.stopPropagation();
    const x = surukle ?? (e.dataTransfer.getData('text/plain') as KartId);
    setSurukle(null); setHedef(null);
    if (!duzenleme || !x) return;
    let onune: KartId | null = null;
    if (id) {
      const L = duzenleme.kolonlar[kolon];
      // Bırakılan yer olaydan hesaplanır (kartın alt yarısı → ondan sonra)
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      onune = e.clientY > r.top + r.height / 2 ? L[L.indexOf(id) + 1] ?? null : id;
      if (onune === x) return;
    }
    setTaslak({ tur, d: tasi(duzenleme, x, kolon, onune) });
  };

  const kart = (id: KartId, kolon: number, sira: number, adet: number) => {
    const icerik = kartlar[id];
    if (!duzenleme) return d.gizli.includes(id) ? null : <Fragment key={id}>{icerik}</Fragment>;
    if (duzenleme.gizli.includes(id)) return null;
    const ad = KART_AD[id];
    const atla = (x: KartId) => !var_(x) || duzenleme.gizli.includes(x);
    const degistir = (y: Duzen) => setTaslak({ tur, d: y });
    return (
      <div key={id} data-kart={id} className={`pk${surukle === id ? ' pk-tasiniyor' : ''}${hedef?.id === id && surukle !== id ? (hedef.alt ? ' pk-hedef-alt' : ' pk-hedef-ust') : ''}`}
        draggable={masa} onDragStart={(e) => { setSurukle(id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', id); }}
        onDragEnd={() => { setSurukle(null); setHedef(null); }}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); const alt = e.clientY > r.top + r.height / 2; if (hedef?.id !== id || hedef.alt !== alt) setHedef({ id, alt }); }}
        onDrop={(e) => birak(e, id, kolon)}>
        <div className="pk-arac">
          {masa && <span className="pk-tutamak" title="Tutup sürükleyin" aria-hidden><GripVertical /></span>}
          <b>{ad}</b>
          <span className="pk-dug">
            <button type="button" aria-label={`${ad}: yukarı taşı`} disabled={sira === 0} onClick={() => degistir(kaydir(duzenleme, id, -1, atla))}><ChevronUp aria-hidden /></button>
            <button type="button" aria-label={`${ad}: aşağı taşı`} disabled={sira === adet - 1} onClick={() => degistir(kaydir(duzenleme, id, 1, atla))}><ChevronDown aria-hidden /></button>
            {masa && <>
              <button type="button" aria-label={`${ad}: sola taşı`} disabled={kolon === 0} onClick={() => degistir(tasi(duzenleme, id, kolon - 1))}><ChevronLeft aria-hidden /></button>
              <button type="button" aria-label={`${ad}: sağa taşı`} disabled={kolon === duzenleme.kolonlar.length - 1} onClick={() => degistir(tasi(duzenleme, id, kolon + 1))}><ChevronRight aria-hidden /></button>
            </>}
            <button type="button" className="pk-kaldir" aria-label={`${ad}: kaldır`} onClick={() => degistir(kartKaldir(duzenleme, id))}><X aria-hidden /></button>
          </span>
        </div>
        <div className="pk-ic" ref={(el) => el?.setAttribute('inert', '')}>{icerik}</div>
      </div>
    );
  };

  const arac = duzenleme ? (
    <div className="pd-bar" role="region" aria-label="Panel düzenleme">
      <span>{masa ? 'Kartları tutup sürükleyin ya da oklarla taşıyın; ✕ ile kaldırın.' : 'Kartları ▲ ▼ ile sıralayın; ✕ ile kaldırın.'} Yeni kart en alttaki <b>Kart ekle</b>'den eklenir. <small className="muted">{masa ? 'Bilgisayar' : 'Telefon'} düzeni ayrı saklanır.</small></span>
      <span className="pd-bar-dug">
        <button className="btn sm" onClick={() => setTaslak({ tur, d: ilk })} disabled={ayniMi(duzenleme, ilk)}><RotateCcw aria-hidden />İlk hâline döndür</button>
        <button className="btn sm" onClick={() => setTaslak(null)}><X aria-hidden />Vazgeç</button>
        <button className="btn sm primary" onClick={bitir} disabled={kaydediliyor}><Check aria-hidden />{kaydediliyor ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </span>
    </div>
  ) : (
    <div className="pd-ac">{!urunsuz && <UrunMenusu serit simdi="farm" />}<button className="btn sm ghost" aria-label="Paneli düzenle" onClick={() => setTaslak({ tur, d: kayitli })}><LayoutGrid aria-hidden /><span>Paneli düzenle</span></button></div>
  );
  const alt = duzenleme ? (
    <section className="pd-ekle" aria-label="Kart ekle">
      <h2><Plus aria-hidden />Kart ekle</h2>
      {eklenebilir.length ? <div className="pd-ekle-l">{eklenebilir.map((id) => (
        <button key={id} type="button" className="pd-ekle-k" onClick={() => setTaslak({ tur, d: kartEkle(duzenleme, id) })} aria-label={`${KART_AD[id]}: ekle`}>
          <span><b>{KART_AD[id]}</b><small>{KART_ACIKLAMA[id]}</small></span><span className="pd-ekle-arti" aria-hidden><Plus /></span>
        </button>))}</div>
        : <p className="muted">Bütün kartlar panelde. Bir kartı kaldırırsanız burada görünür.</p>}
    </section>
  ) : null;

  if (!masa) { const L = duzenleme ? gorunen(kolonlar[0]) : kolonlar[0]; return <>{arac}{L.map((id, i) => kart(id, 0, i, L.length))}{alt}</>; }

  const gorunur = (k: KartId[]) => k.filter((id) => duzenleme || !d.gizli.includes(id));
  const sagVar = !!duzenleme || gorunur(kolonlar[2] ?? []).length > 0;
  const sagTek = gorunur(kolonlar[2] ?? []).length === 1 && !duzenleme;
  return (
    <>
      {arac}
      <div className={`pd${sagVar ? ' pd-3' : ''}${tur === 'pano' ? ' pd-pano' : ''}${duzenleme ? ' pd-duzenle' : ''}`}>
        {kolonlar.map((k, i) => (i === 2 && !sagVar ? null : (
          <div key={i} className={`pd-kol${i === 2 ? ' pd-sag' : ''}${sagTek && i === 2 ? ' yapiskan' : ''}`} data-kolon={i}
            onDragOver={duzenleme ? (e) => { e.preventDefault(); if (hedef) setHedef(null); } : undefined} onDrop={duzenleme ? (e) => birak(e, null, i) : undefined}
            aria-label={duzenleme ? `${KOLON_AD[i]} sütun` : undefined}>
            {duzenleme && <div className="pd-kol-ad">{KOLON_AD[i]} sütun{!gorunen(k).length && ' – kart bırakın'}</div>}
            {(duzenleme ? gorunen(k) : k).map((id, s, L) => kart(id, i, s, L.length))}
          </div>
        )))}
      </div>
      {alt}
    </>
  );
}

