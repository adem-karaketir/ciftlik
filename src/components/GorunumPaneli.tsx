/**
 * Ayarlar › Görünüm (tasarım v2): alttan açılan panelde tema, mod ve Güneş modu.
 * Seçim anında uygulanır; altta "Tema değişti · Geri al" bildirimi çıkar. Seçici ekran okuyucuyla kullanılabilir (radyo grubu).
 */
import { useRef, type KeyboardEvent } from 'react';
import { Check } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { Segmented } from './ui';
import { Anahtar } from './form';
import { useApp } from '../state/AppContext';
import { gorunumAl, gorunumYaz, SECILEBILIR, useGorunum, type GorunumAdi, type GorunumTercihi, type KlasikRenk, type Mod } from '../lib/gorunum';

export const GORUNUM_BILGI: Record<GorunumAdi, { ad: string; tarif: string }> = {
  sakin: { ad: 'Sakin Çiftlik', tarif: 'Sakin, ferah ve tanıdık: bej zemin, beyaz gruplu listeler.' },
  toprak: { ad: 'Toprak ve Işık', tarif: 'Sıcak ve canlı: renkli kutular, büyük düğmeler, fotoğraflar.' },
  net: { ad: 'Net Kontrol', tarif: 'Keskin ve düzenli: ince çizgili kartlar, tablolar.' },
  klasik: { ad: 'Klasik (eski görünüm)', tarif: 'Agrovia\'nın bugüne kadarki görünümü.' },
};
const RENK: { k: KlasikRenk; ad: string }[] = [
  { k: 'klasik', ad: 'Klasik Çiftlik' }, { k: 'dogal', ad: 'Doğal' }, { k: 'vadi', ad: 'Yeşil Vadi' }, { k: 'panorama', ad: 'Yeşil Vadi – Geniş' },
];
const MOD_AD: Record<Mod, string> = { sistem: 'Sistem', acik: 'Açık', koyu: 'Koyu' };

/** Ayarlar satırında görünen kısa özet: "Sakin Çiftlik · Sistem" */
export function gorunumOzeti(g: GorunumTercihi) {
  return [GORUNUM_BILGI[g.gorunum].ad.replace(' (eski görünüm)', ''), MOD_AD[g.mod], g.gunes ? 'Güneş modu' : ''].filter(Boolean).join(' · ');
}

/** Temanın küçük önizlemesi: kendi renkleri, köşesi ve yazı tipiyle "Dünkü süt" kutusu ve bir liste satırı */
function Onizleme({ g }: { g: GorunumAdi }) {
  return (
    <span className="gp-oniz" data-onizleme={g} aria-hidden>
      <span className="gp-oniz-kutu"><small>Dünkü süt</small><b className="num">386 L</b></span>
      <span className="gp-oniz-satir"><span className="gp-oniz-ik" /><span>Pamuk</span><em>Gebe</em></span>
    </span>
  );
}

export function GorunumPaneli({ acik, kapat }: { acik: boolean; kapat: () => void }) {
  const g = useGorunum();
  const { toast } = useApp();
  const grup = useRef<HTMLDivElement>(null);
  const degistir = (p: Partial<GorunumTercihi>) => {
    const onceki = gorunumAl();
    gorunumYaz(p);
    toast('Tema değişti', () => gorunumYaz(onceki));
  };
  // Radyo grubu: ok tuşlarıyla gezilir, seçim anında uygulanır
  const tus = (e: KeyboardEvent, i: number) => {
    const n = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!n) return;
    e.preventDefault();
    const j = (i + n + SECILEBILIR.length) % SECILEBILIR.length;
    degistir({ gorunum: SECILEBILIR[j] });
    grup.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[j]?.focus();
  };
  return (
    <BottomSheet open={acik} title="Görünüm" onClose={kapat}>
      <div className="form">
        <div className="field">
          <span className="lbl" id="gp-tema">Tema</span>
          <div className="gp-temalar" role="radiogroup" aria-labelledby="gp-tema" ref={grup}>
            {SECILEBILIR.map((k, i) => {
              const sec = g.gorunum === k;
              return (
                <button key={k} type="button" role="radio" aria-checked={sec} tabIndex={sec ? 0 : -1} className={'gp-tema' + (k === 'klasik' ? ' gp-klasik' : '')}
                  aria-label={`${GORUNUM_BILGI[k].ad}. ${GORUNUM_BILGI[k].tarif}`} onKeyDown={(e) => tus(e, i)} onClick={() => !sec && degistir({ gorunum: k })}>
                  <Onizleme g={k} />
                  <span className="gp-ad"><b>{GORUNUM_BILGI[k].ad}</b><small>{GORUNUM_BILGI[k].tarif}</small></span>
                  <span className="gp-isaret" aria-hidden>{sec && <Check />}</span>
                </button>
              );
            })}
          </div>
        </div>
        {g.gorunum === 'klasik' && <div className="field">
          <span className="lbl">Renk (Klasik görünüm)</span>
          <Segmented big label="Klasik görünümün rengi" value={g.renk} onChange={(v) => degistir({ renk: v })} options={RENK.map((r) => ({ v: r.k, l: r.ad }))} />
        </div>}
        <div className="field">
          <span className="lbl">Mod</span>
          <Segmented big label="Açık veya koyu mod" value={g.mod} onChange={(v) => degistir({ mod: v })} options={(['sistem', 'acik', 'koyu'] as const).map((v) => ({ v, l: MOD_AD[v] }))} />
          <span className="hint">Sistem: telefonunuzun açık/koyu ayarını izler.</span>
        </div>
        <Anahtar etiket="Güneş modu" alt="Güneşte daha net okunur: yazılar ve çizgiler koyulaşır." acik={g.gunes} onChange={(v) => degistir({ gunes: v })} />
        <small className="muted">Görünüm bu cihaza kaydedilir; diğer kullanıcıları etkilemez.</small>
        <button type="button" className="btn primary block" onClick={kapat}>Tamam</button>
      </div>
    </BottomSheet>
  );
}
