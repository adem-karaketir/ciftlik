/**
 * Ana panelin kart düzeni ve "Paneli düzenle" modu (Sürüm 3.23).
 * Bilgisayarda kartlar sürükle-bırak veya oklarla taşınır, sütun değiştirilir; telefonda ▲ ▼ ile sıralanır. Kartlar gizlenebilir.
 */
import { Fragment, useState, type DragEvent, type ReactNode } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Eye, EyeOff, GripVertical, LayoutGrid, RotateCcw, X } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { usePanelDuzenleri } from '../lib/panelKayit';
import { KART_AD, KOLON_AD, VARSAYILAN, ayniMi, duzenNormal, gizleAc, kaydir, tasi, type Duzen, type DuzenTuru, type KartId } from '../domain/panelDuzen';

export function PanelDuzeni({ kartlar, tur, kullanici }: { kartlar: Record<KartId, ReactNode>; tur: DuzenTuru; kullanici?: string }) {
  const { toast } = useApp();
  const { duzenler, kaydet, hesapta } = usePanelDuzenleri(kullanici);
  const kayitli = duzenNormal(tur, duzenler[tur]);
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
    const gizli = duzenleme.gizli.includes(id), ad = KART_AD[id];
    const degistir = (y: Duzen) => setTaslak({ tur, d: y });
    return (
      <div key={id} data-kart={id} className={`pk${gizli ? ' pk-gizli' : ''}${surukle === id ? ' pk-tasiniyor' : ''}${hedef?.id === id && surukle !== id ? (hedef.alt ? ' pk-hedef-alt' : ' pk-hedef-ust') : ''}`}
        draggable={masa} onDragStart={(e) => { setSurukle(id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', id); }}
        onDragEnd={() => { setSurukle(null); setHedef(null); }}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); const alt = e.clientY > r.top + r.height / 2; if (hedef?.id !== id || hedef.alt !== alt) setHedef({ id, alt }); }}
        onDrop={(e) => birak(e, id, kolon)}>
        <div className="pk-arac">
          {masa && <span className="pk-tutamak" title="Tutup sürükleyin" aria-hidden><GripVertical /></span>}
          <b>{ad}{gizli && <small> • gizli</small>}</b>
          <span className="pk-dug">
            <button type="button" aria-label={`${ad}: yukarı taşı`} disabled={sira === 0} onClick={() => degistir(kaydir(duzenleme, id, -1, (x) => !var_(x)))}><ChevronUp aria-hidden /></button>
            <button type="button" aria-label={`${ad}: aşağı taşı`} disabled={sira === adet - 1} onClick={() => degistir(kaydir(duzenleme, id, 1, (x) => !var_(x)))}><ChevronDown aria-hidden /></button>
            {masa && <>
              <button type="button" aria-label={`${ad}: sola taşı`} disabled={kolon === 0} onClick={() => degistir(tasi(duzenleme, id, kolon - 1))}><ChevronLeft aria-hidden /></button>
              <button type="button" aria-label={`${ad}: sağa taşı`} disabled={kolon === duzenleme.kolonlar.length - 1} onClick={() => degistir(tasi(duzenleme, id, kolon + 1))}><ChevronRight aria-hidden /></button>
            </>}
            <button type="button" aria-label={gizli ? `${ad}: göster` : `${ad}: gizle`} aria-pressed={gizli} onClick={() => degistir(gizleAc(duzenleme, id))}>{gizli ? <EyeOff aria-hidden /> : <Eye aria-hidden />}</button>
          </span>
        </div>
        <div className="pk-ic" ref={(el) => el?.setAttribute('inert', '')}>{icerik}</div>
      </div>
    );
  };

  const arac = duzenleme ? (
    <div className="pd-bar" role="region" aria-label="Panel düzenleme">
      <span>{masa ? 'Kartları tutup sürükleyin ya da oklarla taşıyın; göz simgesiyle gizleyin.' : 'Kartları ▲ ▼ ile sıralayın; göz simgesiyle gizleyin.'} <small className="muted">{masa ? 'Bilgisayar' : 'Telefon'} düzeni ayrı saklanır.</small></span>
      <span className="pd-bar-dug">
        <button className="btn sm" onClick={() => setTaslak({ tur, d: duzenNormal(tur, VARSAYILAN[tur]) })} disabled={ayniMi(duzenleme, duzenNormal(tur, VARSAYILAN[tur]))}><RotateCcw aria-hidden />İlk hâline döndür</button>
        <button className="btn sm" onClick={() => setTaslak(null)}><X aria-hidden />Vazgeç</button>
        <button className="btn sm primary" onClick={bitir} disabled={kaydediliyor}><Check aria-hidden />{kaydediliyor ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </span>
    </div>
  ) : (
    <div className="pd-ac"><button className="btn sm ghost" onClick={() => setTaslak({ tur, d: kayitli })}><LayoutGrid aria-hidden />Paneli düzenle</button></div>
  );

  if (!masa) return <>{arac}{kolonlar[0].map((id, i) => kart(id, 0, i, kolonlar[0].length))}</>;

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
            {duzenleme && <div className="pd-kol-ad">{KOLON_AD[i]} sütun{!k.length && ' – kart bırakın'}</div>}
            {k.map((id, s) => kart(id, i, s, k.length))}
          </div>
        )))}
      </div>
    </>
  );
}

