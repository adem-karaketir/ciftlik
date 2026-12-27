/** Telefonun geri tuşu açık paneli kapatır, sayfadan çıkmaz (Sürüm 5.30); ayrıntı: lib/geriTusu.ts */
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { geriTusu } from '../lib/geriTusu';

export function useGeriTusu(acik: boolean, kapat: () => void) {
  const son = useRef(kapat);
  son.current = kapat;
  useEffect(() => (acik ? geriTusu?.katmanEkle(() => son.current()) : undefined), [acik]);
}

/** Yönlendiricinin içinde bir kez durur: sayfa değişince geçmişteki yer güncellenir */
export function GeriTusuIzle() {
  const konum = useLocation();
  useEffect(() => geriTusu?.adresDegisti(), [konum]);
  return null;
}
