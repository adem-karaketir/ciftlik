/** Yanlış girilen süt gününü onaylı silme (Sürüm 5.22). Yalnız kaydı olan günde, işletme sahibine ve yöneticiye görünür. */
import { useState } from 'react';
import { CircleAlert, Trash2 } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { fmtD, isoD, L1 } from '../lib/format';
import { Note } from './ui';

export function SutGunSil({ tarih, bitti }: { tarih: Date; bitti: () => void }) {
  const { veri, yaz } = useVeri();
  const { toast } = useApp();
  const [sor, setSor] = useState(false);
  const [bekle, setBekle] = useState(false);
  const [hata, setHata] = useState('');
  const t = isoD(tarih), gun = veri.sut[t];
  if (!gun || veri.isletme.rol === 'personel') return null;
  const olcum = new Set(veri.inekSut.filter((x) => x.tarih === t && x.litre != null).map((x) => x.hayvanId)).size;
  const sil = async () => {
    setBekle(true); setHata('');
    const h = await yaz.sutSil(tarih, gun.total);
    setBekle(false);
    if (h) return setHata(h);
    toast(`${fmtD(tarih)} süt kaydı silindi (${L1(gun.total)} L)`);
    bitti();
  };
  if (!sor) return <button type="button" className="linkbtn sut-sil" onClick={() => setSor(true)}><Trash2 aria-hidden />Bu kaydı sil</button>;
  return (
    <div className="sut-sil-onay" role="alertdialog" aria-label="Süt kaydını sil" ref={(el) => el?.scrollIntoView({ block: 'nearest' })}>
      <p><b>{fmtD(tarih)}</b> gününün <b className="num">{L1(gun.total)} L</b> süt kaydı silinecek{olcum > 0 && <>, <b>{olcum} ineğin ölçümü</b> de silinir</>}. Emin misiniz?</p>
      {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
      <div className="grid2">
        <button type="button" className="btn" onClick={() => { setSor(false); setHata(''); }} disabled={bekle}>Vazgeç</button>
        <button type="button" className="btn danger" onClick={() => void sil()} disabled={bekle}><Trash2 aria-hidden />{bekle ? 'Siliniyor…' : 'Evet, sil'}</button>
      </div>
    </div>
  );
}
