/** Tanıtım sitesinin ortak sayfa düzeni: <head>, üst çubuk, alt bilgi (Bölüm 42.4, 42.8, 42.10). */
import type { ReactNode } from 'react';
import { ArrowRight, Menu } from 'lucide-react';
import { MARKA } from '../../src/lib/marka';
import { VERI_SORUMLUSU } from '../../src/lib/yasal';
import { girisBag, kayitBag, MENU, SITE, UYGULAMA_AD } from './ayar';

export interface SayfaBilgi {
  /** adres: '/', '/paketler', '/rehber/kizginlik' */
  yol: string;
  /** <title> (60 karakteri geçmesin; marka sona eklenir) */
  baslik: string;
  /** arama sonucunda görünen açıklama (155 karakteri geçmesin) */
  aciklama: string;
  /** schema.org yapılandırılmış verisi */
  ld?: object[];
  /** kendi üst çubuğu, alt bilgisi, stili ve betiği olan sayfa (ana sayfa, Sürüm 5.15) */
  ozel?: boolean;
  /** arama motorlarına kapalı (404) */
  noindex?: boolean;
}

/** derlemede doldurulur: stil ve betik dosyalarının içerik özetli adları */
export const VARLIK = { css: '/stil.css', js: '/site.js', anaCss: '/ana.css', anaJs: '/ana.js', anaIlk: '/ilk.js' };

export const tamBaslik = (b: SayfaBilgi) => (b.yol === '/' ? b.baslik : `${b.baslik} | ${MARKA.ad}`);

export function Kabuk({ b, children }: { b: SayfaBilgi; children: ReactNode }) {
  const url = SITE + (b.yol === '/' ? '/' : b.yol);
  const ld = [
    { '@context': 'https://schema.org', '@type': 'Organization', name: MARKA.ad, url: SITE + '/', logo: SITE + '/brand/icon-512.png', email: VERI_SORUMLUSU.eposta },
    ...(b.ld ?? []),
  ];
  return (
    <html lang="tr" className={b.ozel ? 'sade' : undefined}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{tamBaslik(b)}</title>
        <meta name="description" content={b.aciklama} />
        {b.noindex ? <meta name="robots" content="noindex" /> : <link rel="canonical" href={url} />}
        <meta name="theme-color" content={b.ozel ? '#fdf5e4' : '#2E6B3A'} />
        <meta name="color-scheme" content="only light" />
        <link rel="icon" href="/brand/icon-48.png" sizes="48x48" />
        <link rel="apple-touch-icon" href="/brand/icon-180.png" />
        <meta property="og:type" content="website" />
        <meta property="og:locale" content="tr_TR" />
        <meta property="og:site_name" content={MARKA.ad} />
        <meta property="og:title" content={tamBaslik(b)} />
        <meta property="og:description" content={b.aciklama} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content={SITE + '/og.png'} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        {b.ozel && <link rel="preload" href="/ana/font/m.woff2" as="font" type="font/woff2" crossOrigin="" />}
        <link rel="stylesheet" href={b.ozel ? VARLIK.anaCss : VARLIK.css} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld.length === 1 ? ld[0] : ld).replace(/</g, '\\u003c') }} />
        {b.ozel ? <><script src={VARLIK.anaIlk} /><script type="module" src={VARLIK.anaJs} /></> : <script src={VARLIK.js} defer />}
      </head>
      <body>
        <a className="atla" href="#icerik">İçeriğe geç</a>
        {b.ozel ? children : <><UstCubuk yol={b.yol} /><main id="icerik">{children}</main><AltBilgi /></>}
      </body>
    </html>
  );
}

function UstCubuk({ yol }: { yol: string }) {
  const aktif = (y: string) => (yol === y || yol.startsWith(y + '/') ? 'page' : undefined);
  return (
    <header className="ust">
      <div className="kap ust-ic">
        <a className="marka" href="/" aria-label={`${MARKA.ad} ana sayfa`}>
          <img src={MARKA.amblem} alt="" width={40} height={40} />
          <span>{MARKA.ad}</span>
        </a>
        <nav className="menu-genis" aria-label="Ana menü">
          {MENU.map((m) => <a key={m.yol} href={m.yol} aria-current={aktif(m.yol)}>{m.ad}</a>)}
        </nav>
        <div className="ust-dugme">
          <a className="bag-giris" href={girisBag()}>Giriş yap</a>
          <a className="btn btn-ana btn-kucuk" href={kayitBag('ust-cubuk')} data-olay="ucretsiz-dene">Ücretsiz dene</a>
          <details className="menu-dar">
            <summary aria-label="Menüyü aç"><Menu aria-hidden /></summary>
            <nav aria-label="Menü">
              {MENU.map((m) => <a key={m.yol} href={m.yol} aria-current={aktif(m.yol)}>{m.ad}</a>)}
              <a href="/hakkimizda">Hakkımızda</a>
              <a href={girisBag()}>Giriş yap</a>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}

function AltBilgi() {
  const yil = new Date().getFullYear();
  return (
    <footer className="alt">
      <div className="kap alt-ic">
        <div>
          <a className="marka" href="/"><img src={MARKA.amblem} alt="" width={36} height={36} /><span>{MARKA.ad}</span></a>
          <p className="soluk">{MARKA.slogan}. Süt, hayvan, kooperatif, yem ve para kayıtlarınız tek yerde.</p>
        </div>
        <nav aria-label="Site">
          <h2>Ürün</h2>
          <a href="/ozellikler">Özellikler</a><a href="/farkimiz">Agrovia'nın farkı</a><a href="/kooperatifler">Kooperatifler için</a><a href="/paketler">Paketler</a><a href="/rehber">Rehber</a><a href="/hakkimizda">Hakkımızda</a>
        </nav>
        <nav aria-label="Yardım">
          <h2>Yardım</h2>
          <a href="/sss">Sık sorulanlar</a><a href="/iletisim">İletişim</a><a href={girisBag()}>Giriş yap</a>
        </nav>
        <nav aria-label="Yasal">
          <h2>Yasal</h2>
          <a href="/kvkk">KVKK Aydınlatma Metni</a><a href="/kosullar">Kullanım Koşulları</a><a href="/gizlilik">Çerezler ve gizlilik</a>
        </nav>
      </div>
      <div className="kap alt-not">
        <p>© {yil} {MARKA.ad}. Agrovia'nın Tarım ve Orman Bakanlığı, TÜRKVET veya e-Devlet ile resmî bir bağı yoktur. e-Devlet şifreniz hiçbir zaman istenmez.</p>
      </div>
    </footer>
  );
}

/** Sayfa sonlarındaki çağrı kutusu */
export function SonCagri({ kaynak, baslik = 'Beta döneminde ücretsiz deneyin', metin = 'Süre ve hayvan sınırı yok, kart bilgisi istenmez. Bir dakikada hesabınızı açın, hayvanlarınızı ekleyin.' }: { kaynak: string; baslik?: string; metin?: string }) {
  return (
    <section className="son-cagri">
      <div className="kap">
        <h2>{baslik}</h2>
        <p>{metin}</p>
        <div className="dugmeler orta">
          <a className="btn btn-ters" href={kayitBag(kaynak)} data-olay="ucretsiz-dene">Ücretsiz dene <ArrowRight aria-hidden /></a>
          <a className="btn btn-cizgi-ters" href={girisBag()}>Giriş yap</a>
        </div>
      </div>
    </section>
  );
}

/** Sayfa başlığı şeridi (ana sayfa dışındaki sayfalar) */
export function SayfaBasi({ ust, baslik, metin }: { ust?: string; baslik: string; metin?: ReactNode }) {
  return (
    <section className="sayfa-basi">
      <div className="kap">
        {ust && <p className="ust-yazi">{ust}</p>}
        <h1>{baslik}</h1>
        {metin && <p className="giris-metni">{metin}</p>}
      </div>
    </section>
  );
}

/** Telefon çerçevesinde ekran görüntüsü */
export function Telefon({ ad, alt, oncelik }: { ad: string; alt: string; oncelik?: boolean }) {
  return (
    <figure className="telefon">
      <img src={`/ekran/${ad}-390.webp`} srcSet={`/ekran/${ad}-390.webp 390w, /ekran/${ad}.webp 780w`} sizes="(max-width: 600px) 72vw, 300px"
        alt={alt} width={390} height={844} loading={oncelik ? 'eager' : 'lazy'} decoding="async" {...(oncelik ? ({ fetchpriority: 'high' } as object) : {})} />
    </figure>
  );
}

/** Bilgisayar tarayıcısı çerçevesinde ekran görüntüsü (Sürüm 4.06): /ekran/web-<ad>.webp (1440×900) ve -720 */
export function Tarayici({ ad, alt, yol = '' }: { ad: string; alt: string; yol?: string }) {
  return (
    <figure className="tarayici">
      <div className="tarayici-cubuk" aria-hidden><i /><i /><i /><span><b>{UYGULAMA_AD}</b>{yol}</span></div>
      <img src={`/ekran/web-${ad}-720.webp`} srcSet={`/ekran/web-${ad}-720.webp 720w, /ekran/web-${ad}.webp 1440w`} sizes="(max-width: 900px) 92vw, 760px"
        alt={alt} width={1440} height={900} loading="lazy" decoding="async" />
    </figure>
  );
}
