/**
 * Bir sayfada beklenmeyen hata olursa bütün ekran beyaz kalmasın (Sürüm 3.52): hata yakalanır, sade bir mesaj ve
 * "Ana panele dön / Yeniden yükle" gösterilir. Sayfa değişince (anahtar) sınır sıfırlanır.
 */
import { Component, type ReactNode } from 'react';
import { hataKaydet } from '../data/sorun';
import { SorunBildir } from './SorunBildir';
import { CircleAlert, House, RefreshCw } from 'lucide-react';

export class HataSiniri extends Component<{ children: ReactNode }, { hata: Error | null }> {
  state = { hata: null as Error | null };
  static getDerivedStateFromError(hata: Error) { return { hata }; }
  componentDidCatch(hata: Error) { console.error('Sayfa hatası:', hata); hataKaydet(hata); }
  render() {
    if (!this.state.hata) return this.props.children;
    return (
      <div className="card" role="alert" style={{ marginTop: 16 }}>
        <h2 style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 0 }}><CircleAlert aria-hidden />Bu sayfa açılamadı</h2>
        <p className="muted">Beklenmeyen bir sorun oldu; kayıtlarınız etkilenmedi. Ana panele dönün veya sayfayı yeniden yükleyin. Sorun sürerse bu ekranın görüntüsünü gönderin.</p>
        <p className="muted" style={{ fontSize: 13, overflowWrap: 'anywhere' }}>Ayrıntı: {this.state.hata.message}</p>
        <div className="grid2">
          <button className="btn" onClick={() => { this.setState({ hata: null }); window.location.assign('/'); }}><House aria-hidden />Ana panel</button>
          <button className="btn primary" onClick={() => window.location.reload()}><RefreshCw aria-hidden />Yeniden yükle</button>
        </div>
        <div style={{ marginTop: 10 }}><SorunBildir /></div>
      </div>
    );
  }
}
