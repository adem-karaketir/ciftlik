/** Yönetici Özeti: "Bekleyen N iş" (Sürüm 5.28). Her satır ilgili yeri açar; itiraz satırı cevaplama listesini burada açar. */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronRight, CircleCheck, ClipboardList, MessageSquareWarning, Milk, Tag, Truck, type LucideIcon } from 'lucide-react';
import { VARDIYA_AD, type Vardiya } from '../data/koopSagim';
import { ayAnahtar, ITIRAZ_SEBEP } from '../domain/kooperatif';
import { ayAd, isoD, nf, today } from '../lib/format';
import { useKoop } from '../pages/koopBaglam';
import { ItirazKarti } from './KoopItirazKarti';
import type { KoopParaOzet } from './koopParaOzet';
import { Card } from './ui';

interface Is { k: string; I: LucideIcon; ton: 'acil' | 'dikkat' | 'normal'; ad: string; alt: string; git?: string }
const adlar = (L: string[]) => { const T = [...new Set(L)]; return T.slice(0, 2).join(', ') + (T.length > 2 ? ` ve ${T.length - 2} üye daha` : ''); };

export function KoopBekleyen({ kalan, giren, uye, yok, vardiya, fiyatYok, para }: { kalan: number; giren: number; uye: number; yok: number; vardiya: Vardiya | null; fiyatYok: boolean; para: KoopParaOzet }) {
  const { uyeler, tumUyeler, sut, itirazlar } = useKoop();
  const nav = useNavigate();
  const [itirazAc, setItirazAc] = useState(false);
  const T = today();
  const ad = (id: string) => (uyeler.find((u) => u.id === id) ?? tumUyeler.find((u) => u.id === id))?.ad ?? 'Üye';
  const itiraz = (itirazlar ?? []).filter((x) => x.durum === 'acik');
  const v = vardiya ? VARDIYA_AD[vardiya].toLocaleLowerCase('tr-TR') + ' ' : '';
  const yem = para.yem ?? [], geciken = yem.filter((x) => x.tarih < isoD(T)).length;
  const itirazAlt = () => {
    if (itiraz.length > 1) return adlar(itiraz.map((x) => ad(x.uyeId)));
    const x = itiraz[0], kg = sut.find((s) => s.uyeId === x.uyeId && s.tarih === x.tarih)?.kg;
    return [ad(x.uyeId), kg == null ? '' : `${nf(kg, Number.isInteger(kg) ? 0 : 1)} L yazıldı`, x.aciklama || ITIRAZ_SEBEP[x.sebep]].filter(Boolean).join(' • ');
  };
  const L: Is[] = [
    ...(fiyatYok ? [{ k: 'fiyat', I: Tag, ton: 'acil' as const, ad: `${ayAd(T)} süt fiyatı girilmedi`, alt: 'Üyelerin hesabına süt yazılamıyor', git: '/kooperatif/hesap?ay=' + ayAnahtar(T) }] : []),
    ...(itiraz.length ? [{ k: 'itiraz', I: MessageSquareWarning, ton: 'acil' as const, ad: `${itiraz.length} itiraz`, alt: itirazAlt() }] : []),
    ...(kalan > 0 ? [{ k: 'sut', I: Milk, ton: 'normal' as const, ad: `${kalan} üyenin ${v}sütü girilmedi`, alt: `Bugün ${uye} üyeden ${giren} tanesi girildi${yok ? `, ${yok} üyede süt yok` : ''}`, git: '/kooperatif/sut?eksik=1' }] : []),
    ...(yem.length ? [{ k: 'yem', I: Truck, ton: geciken ? 'dikkat' as const : 'normal' as const, ad: `${yem.length} yem teslimatı`, alt: geciken ? `Götürülecek, ${geciken} tanesi gecikti` : 'Götürülecek', git: '/kooperatif/depo?g=gotur' }] : []),
  ];
  const bekle = para.yem === undefined;
  return (
    <Card title={L.length ? `Bekleyen ${L.length} iş` : 'Bekleyen işler'} icon={ClipboardList} className="koop-bekleyen">
      {L.length ? <ul className="bg-liste">{L.map((x) => (
        <li key={x.k}><button className={'bg-satir ' + x.ton} onClick={() => (x.git ? nav(x.git) : setItirazAc(!itirazAc))} aria-expanded={x.git ? undefined : itirazAc}>
          <span className="bg-ik" aria-hidden><x.I /></span><span className="bg-tx"><b>{x.ad}</b><small>{x.alt}</small></span>
          {x.git ? <ChevronRight aria-hidden className="bg-ok" /> : <ChevronDown aria-hidden className={'bg-ok' + (itirazAc ? ' ters' : '')} />}</button>
          {!x.git && itirazAc && <ItirazKarti />}</li>))}</ul>
        : bekle ? <p className="muted">Yükleniyor…</p>
          : para.yem !== null && <p className="koop-is-yok"><CircleCheck aria-hidden />Bugün bekleyen iş yok</p>}
      {kalan <= 0 && uye > 0 && <small className="muted">{vardiya === 'sabah' ? 'Sabah sütü tamam, akşam sütü bekleniyor.' : 'Bugünün sütü tamam.'}{yok ? ` ${yok} üyede süt yok.` : ''}</small>}
      {para.yem === null && <small className="muted">Yem teslimatları okunamadı; internet bağlantınızı kontrol edin.</small>}
    </Card>
  );
}
