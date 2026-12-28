/** Tanıtım sitesinin sayfaları (Bölüm 42.3–42.6). Her biri derlemede düz HTML'e çevrilir. */
import type { ReactNode } from 'react';
import { ArrowRight, Check, ChevronRight, CircleAlert, Clock, Eye, KeyRound, Mail, MapPin, MessageCircle, Sparkles } from 'lucide-react';
import { MARKA } from '../../src/lib/marka';
import { AYDINLATMA_BASLIK, AydinlatmaMetni, KOSUL_BASLIK, KosullarMetni } from '../../src/pages/Yasal';
import { AYDINLATMA_SURUM, KOSUL_SURUM, VERI_SORUMLUSU, YASAL_TARIH } from '../../src/lib/yasal';
import { BILGI, BILGI_KAT, type BilgiMakale } from '../../src/lib/bilgi';
import { DENEME_GUN } from '../../src/domain/abonelik';
import { DESTEK_ANAHTAR, DESTEK_API, girisBag, kayitBag, koopKayitBag, ornekBag, SITE, UYGULAMA, UYGULAMA_AD } from './ayar';
import { AnaSayfa } from './anasayfa';
import { AI_SORULAR, KOOP_DENEME_GUN, KOOP_PAKETLER, PAKETLER } from './fiyat';
import { Kabuk, SayfaBasi, SonCagri, Tarayici, Telefon, type SayfaBilgi } from './duzen';
import { ANA_SAYFA_SSS, DEFTER_FARK, FARKLAR, KOOP_OZELLIKLER, KOOP_SSS, OZELLIKLER, PAKET_SSS, ROLLER, SSS, TOPLU_ADIM, type Soru } from './icerik';

export interface Sayfa { b: SayfaBilgi; govde: ReactNode }

const SoruListesi = ({ sorular }: { sorular: Soru[] }) => (
  <div className="sorular">
    {sorular.map((q) => (
      <details key={q.s}>
        <summary>{q.s}<ChevronRight aria-hidden /></summary>
        <p>{q.c}</p>
      </details>
    ))}
  </div>
);
const faqLd = (sorular: Soru[]) => ({ '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: sorular.map((q) => ({ '@type': 'Question', name: q.s, acceptedAnswer: { '@type': 'Answer', text: q.c } })) });
const izLd = (adlar: [string, string][]) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: adlar.map(([ad, yol], i) => ({ '@type': 'ListItem', position: i + 1, name: ad, item: SITE + yol })) });

// ------------------------------------------------------------------ Özellikler
function Ozellikler() {
  return (
    <>
      <SayfaBasi ust="Özellikler" baslik="Bir çiftliğin bütün defterleri, tek uygulamada" metin="Yakında yazanlar dışında hepsi bugün çalışıyor ve her pakette var." />
      <section className="bolum">
        <div className="kap">
          <nav className="icindekiler" aria-label="Özellikler">
            {OZELLIKLER.map((o) => <a key={o.id} href={`#${o.id}`}><o.ikon aria-hidden />{o.baslik}</a>)}
            <a href="#yapay-zeka"><Sparkles aria-hidden />Agrovia AI (yakında)</a>
          </nav>
          {OZELLIKLER.map((o, i) => (
            <article key={o.id} id={o.id} className={`ozellik-satir${o.ekran ? '' : ' ekransiz'}${i % 2 ? ' ters' : ''}`}>
              <div>
                <span className="ikon"><o.ikon aria-hidden /></span>
                <h2>{o.baslik}</h2>
                <p className="giris-metni">{o.kisa}</p>
                {o.id === 'toplu' && <ol className="fark-adim">{TOPLU_ADIM.map(([b, m]) => <li key={b}><b>{b}</b><span>{m}</span></li>)}</ol>}
                <ul className="tik-liste">{o.maddeler.map((m) => <li key={m}><Check aria-hidden />{m}</li>)}</ul>
              </div>
              {o.ekran && <Telefon ad={o.ekran} alt={`${o.baslik} ekranı`} />}
            </article>
          ))}
          <div className="not-kutu"><Sparkles aria-hidden /><div><b>Süt toplayan bir kooperatif misiniz?</b> Süt alımı, rotalar ve harita, depo, yem teslimi ve üye carisi için ayrı bir kooperatif paneli var. <a href="/kooperatifler">Kooperatif paneline bakın</a>.</div></div>
        </div>
      </section>

      <section className="bolum">
        <div className="kap">
          {/* Gerçek servis müşterilere açılana kadar "Yakında" yazar. Örnek cevap bilgi bankasındandır (/bilgi/kuruya). */}
          <div className="yz" id="yapay-zeka">
            <div>
              <h2>Yakında: Agrovia AI</h2>
              <p className="giris-metni">Bakım, yem, süt ve uygulamanın kullanımıyla ilgili sorulara Türkçe cevap verecek. Çiftçiye de kooperatife de açılacak; şu an kendi içimizde deniyoruz.</p>
              <ul className="tik-liste">
                <li><Clock aria-hidden />Cevabın hangi yazıdan geldiğini gösterir; yazı yoksa genel bilgi olduğunu söyler</li>
                <li><Clock aria-hidden />Çiftliğinizin kayıtlarını görmez, hiçbir kaydı değiştirmez</li>
                <li><Clock aria-hidden />Teşhis koymaz, ilaç önermez; hasta hayvan için veterinerinize yönlendirir</li>
              </ul>
            </div>
            <figure>
              <p className="ben">İneği doğumdan kaç gün önce kuruya çıkarmalıyım?</p>
              <p className="o">Beklenen doğumdan yaklaşık 60 gün önce, en az 45 gün kala sağım kesilir. Kuru dönem meme tedavisi için veterinerinize danışın.<small>Kaynak: Kuruya çıkarma ve kuru dönem</small></p>
              <figcaption>Örnek konuşma</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="bolum zemin-2" id="fark">
        <div className="kap">
          <h2>Agrovia'nın farkı</h2>
          <dl className="fark-liste">{FARKLAR.map((f) => <div key={f.b}><dt>{f.b}</dt><dd>{f.m}</dd></div>)}</dl>
          <h2 className="fark-ara">Defterle ve Agrovia'yla aynı iş</h2>
          <div className="tablo-k"><table className="rehber-tablo fark-tablo">
            <thead><tr><th scope="col">İş</th><th scope="col">Defterle</th><th scope="col">Agrovia'yla</th></tr></thead>
            <tbody>{DEFTER_FARK.map((x) => <tr key={x[0]}><th scope="row">{x[0]}</th><td data-b="Defterle">{x[1]}</td><td data-b="Agrovia'yla">{x[2]}</td></tr>)}</tbody>
          </table></div>
        </div>
      </section>

      <section className="bolum">
        <div className="kap">
          <div className="yakinda">
            <h2>Yakında gelecek işler</h2>
            <ul className="tik-liste">
              <li><Clock aria-hidden />Google Play'de Android uygulaması (şu an iç denemede), sonra iPhone uygulaması</li>
              <li><Clock aria-hidden />İnternet yokken süt dışındaki kayıtlar da (tohumlama, tedavi, doğum); süt kaydı bugün internetsiz çalışıyor</li>
              <li><Clock aria-hidden />Kartla ödeme ve otomatik yenileme</li>
            </ul>
          </div>
        </div>
      </section>
      <SonCagri kaynak="ozellikler" />
    </>
  );
}

// ------------------------------------------------------------------ Kooperatifler (Sürüm 4.06)
function Kooperatifler() {
  return (
    <>
      <section className="hero koop-hero">
        <div className="kap hero-ic">
          <div className="hero-yazi">
            <p className="ust-yazi">Kooperatifler için</p>
            <h1>Süt toplayan kooperatifin bütün işi tek panelde</h1>
            <p className="giris-metni">Günlük süt alımı, toplama rotaları, depo ve yem teslimi, üyelerin cari hesabı. Yönetici, süt toplayıcı ve üye çiftçi aynı uygulamayı kendi yetkisiyle kullanır.</p>
            <div className="dugmeler">
              <a className="btn btn-ana" href="/iletisim">İletişime geçin <ArrowRight aria-hidden /></a>
              <a className="btn btn-cizgi" href={ornekBag(true)}><Eye aria-hidden /> Örnek paneli inceleyin</a>
            </div>
            <p className="soluk">Örnek panel hesap açmadan, örnek verilerle açılır; bilgisayarda yönetici, telefonda toplayıcı ekranını görebilirsiniz.</p>
          </div>
          <Tarayici ad="koop-rotalar" yol="/kooperatif/rotalar" alt="Kooperatif panelinin Rotalar ekranı bilgisayarda: üç rota haritada kendi renginde, altında rota kartları" />
        </div>
      </section>

      <section className="bolum zemin-2">
        <div className="kap">
          <p className="ust-yazi">Tek giriş, herkese kendi ekranı</p>
          <h2>Üç kullanıcı, aynı giriş ekranı</h2>
          <p className="giris-metni">Herkes {UYGULAMA_AD}'den girer; kim girdiyse ona ait ekran açılır. Kimse yetkisinden fazlasını görmez.</p>
          <div className="rol-izgara">
            {ROLLER.map((r) => (
              <article key={r.ad} className="rol-kart">
                <h3>{r.ad}</h3>
                <p className="rol-kim">{r.kim}</p>
                <span className="rol-giris"><KeyRound aria-hidden />{r.giris}</span>
                <ul className="tik-liste">{r.gorur.map((g) => <li key={g}><Check aria-hidden />{g}</li>)}</ul>
                <Telefon ad={r.ekran} alt={r.ekranAlt} />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bolum">
        <div className="kap">
          <nav className="icindekiler" aria-label="Kooperatif paneli">
            {KOOP_OZELLIKLER.map((o) => <a key={o.id} href={`#${o.id}`}><o.ikon aria-hidden />{o.baslik}</a>)}
          </nav>
          {KOOP_OZELLIKLER.map((o, i) => (
            <article key={o.id} id={o.id} className={`ozellik-satir${o.ekran ? '' : ' ekransiz'}${i % 2 ? ' ters' : ''}`}>
              <div>
                <span className="ikon"><o.ikon aria-hidden /></span>
                <h2>{o.baslik}</h2>
                <p className="giris-metni">{o.kisa}</p>
                <ul className="tik-liste">{o.maddeler.map((m) => <li key={m}><Check aria-hidden />{m}</li>)}</ul>
              </div>
              {o.ekran && <Telefon ad={o.ekran} alt={`${o.baslik} ekranı`} />}
            </article>
          ))}
        </div>
      </section>

      <section className="bolum zemin-2">
        <div className="kap">
          <p className="ust-yazi">Bilgisayardan da</p>
          <h2>Ofiste geniş ekranda, sahada telefonda</h2>
          <p className="giris-metni">Aynı hesap, aynı kayıtlar. Bilgisayarda bölümler üstte tek sırada durur; uzun çizelgeler ve cari hesaplar rahat okunur.</p>
          <div className="ekran-cift">
            <figure><Tarayici ad="koop-sut" yol="/kooperatif/sut" alt="Süt alımı çizelgesi bilgisayarda: tarih, rota ve toplayıcı seçimi, üyelerin önceki günkü ve bugünkü sütü" /><figcaption>Süt alımı</figcaption></figure>
            <figure><Tarayici ad="koop-finans" yol="/kooperatif/finans" alt="Cari hesaplar bilgisayarda: üyelere ödenecek, üyelerin borcu ve üye üye bakiye tablosu" /><figcaption>Cari hesaplar</figcaption></figure>
          </div>
        </div>
      </section>

      <section className="bolum">
        <div className="kap">
          <p className="ust-yazi">Nasıl başlanır</p>
          <h2>Dört adımda kooperatif hazır</h2>
          <ol className="adimlar">
            <li><span className="adim-no">1</span><h3>Hesabınızı açın</h3><p>Kooperatifin adını yazın, paneliniz hemen açılır. Süt alımına başlamadan önce vergi numaranızı girersiniz; kontrol edip onaylarız.</p></li>
            <li><span className="adim-no">2</span><h3>Kısa kurulum</h3><p>Mesai saatleri ve süt toplama düzeni (günde bir, sabah ve akşam, iki günde bir) seçilir.</p></li>
            <li><span className="adim-no">3</span><h3>Üyeler ve çalışanlar</h3><p>Üyeler tek tek ya da Excel'den eklenir. Süt toplayıcılara kullanıcı adıyla hesap açılır, üyeleri ve rotaları atanır.</p></li>
            <li><span className="adim-no">4</span><h3>Çiftçiler bağlanır</h3><p>Agrovia kullanan üyeye davet kodu gönderilir; kooperatifin girdiği süt onun karnesine kendiliğinden yazılır.</p></li>
          </ol>
        </div>
      </section>

      <section className="bolum zemin-2">
        <div className="kap dar">
          <h2>Kooperatiflerin sorduğu sorular</h2>
          <SoruListesi sorular={KOOP_SSS} />
          <p><a href="/sss">Bütün sorular <ChevronRight aria-hidden /></a></p>
        </div>
      </section>

      <section className="son-cagri">
        <div className="kap">
          <h2>Kooperatifinizin panelini açın</h2>
          <p>Hesabınızı siz açarsınız, paneli hemen gezersiniz. İsterseniz kurulumda birlikte oluruz.</p>
          <div className="dugmeler orta">
            <a className="btn btn-ters" href={koopKayitBag()}>Kooperatif hesabı aç <ArrowRight aria-hidden /></a>
            <a className="btn btn-cizgi-ters" href={ornekBag(true)}>Örnek paneli inceleyin</a>
          </div>
        </div>
      </section>
    </>
  );
}

// ------------------------------------------------------------------ Paketler
const tl = (n: number) => n.toLocaleString('tr-TR');
/** Aylık ve yıllık fiyat birlikte yazılır; hangisinin görüneceğini üstteki seçim belirler (betik gerekmez) */
const Fiyat = ({ aylik, yillik }: { aylik: number; yillik: number }) => (
  <p className="fy">
    <span className="fy-ay"><b>{tl(aylik)} TL</b> ayda</span>
    <span className="fy-yil"><b>{tl(yillik)} TL</b> yılda</span>
  </p>
);
const AiHakki = ({ soru }: { soru: number }) => <p className="ai-hak"><Sparkles aria-hidden /><span><b>Ayda {tl(soru)} soru</b>Agrovia AI, yakında</span></p>;

function Paketler() {
  return (
    <>
      <SayfaBasi ust="Paketler" baslik="Çiftliğinize uygun paketi seçin" metin="20 hayvana kadar ücretsiz. Bütün özellikler her pakette açıktır; hayvan, kullanıcı ve yapay zekâ sorusu sayısı değişir." />
      <section className="bolum fiyatlar">
        <div className="kap">
          <p className="beta-not"><b>Şu an beta (deneme sürümü): herkese ücretsiz.</b> Bu fiyatlar beta bitince geçerli olacak. Beta bitince her işletme {DENEME_GUN} gün daha ücretsiz dener.</p>

          <form className="hesap-satir" id="hesaplayici">
            <label htmlFor="hayvan-sayisi">Kaç hayvanınız var?</label>
            <input id="hayvan-sayisi" name="hayvan" type="number" inputMode="numeric" min={1} max={100000} placeholder="Örn. 25" />
            <button className="btn btn-cizgi" type="submit">Paketimi göster</button>
            <p className="hes-sonuc" id="hes-sonuc" aria-live="polite" />
          </form>

          <input className="donem-gir" type="radio" name="donem" id="donem-ay" defaultChecked /><input className="donem-gir" type="radio" name="donem" id="donem-yil" />
          <div className="donem"><label htmlFor="donem-ay">Aylık</label><label htmlFor="donem-yil">Yıllık <small>2 ay hediye</small></label></div>

          <div className="paketler">
            {PAKETLER.map((p) => (
              <article key={p.kod} className={`paket${p.lansman ? ' one' : ''}`} data-limit={p.limit} data-ad={p.ad}>
                {p.lansman && <p className="lansman">{p.lansman}</p>}
                <h2>{p.ad}</h2>
                <p className="paket-sinir">{p.hayvan}</p>
                {p.aylik ? <Fiyat aylik={p.aylik} yillik={p.yillik} /> : <p className="fy"><span><b>0 TL</b> süresiz</span></p>}
                <AiHakki soru={p.soru} />
                <ul className="tik-liste">
                  <li><Check aria-hidden />{p.kullanici} kullanıcı</li>
                  <li><Check aria-hidden />Bütün özellikler</li>
                  {p.oncelikli && <li><Check aria-hidden />Öncelikli destek</li>}
                </ul>
                <a className={`btn ${p.lansman ? 'btn-ana' : 'btn-cizgi'}`} href={kayitBag('paket-' + p.kod)} data-olay="ucretsiz-dene">Ücretsiz başla</a>
              </article>
            ))}
          </div>
          <div className="kurumsal paket" data-limit="" data-ad="Kurumsal"><p><b>300 hayvandan fazlası için</b> sürünüze göre teklif hazırlarız.</p><a className="btn btn-cizgi" href="/iletisim">Teklif isteyin</a></div>
          <p className="soluk fiyat-not">Fiyatlara KDV dahildir. Süreniz bitince kayıtlarınız silinmez.</p>
        </div>
      </section>

      {/* Gerçek servis müşterilere açılana kadar "Yakında" yazar. Örnek cevap bilgi bankasındandır (/bilgi/kuruya). */}
      <section className="bolum zemin-koyu ai-bolum" id="agrovia-ai">
        <div className="kap ai-ic">
          <div>
            <p className="ai-yakinda"><Sparkles aria-hidden />Yakında: henüz kullanıma açık değil</p>
            <h2>Agrovia AI: sorun, Türkçe cevap alın</h2>
            <p className="giris-metni">Yapay zekâ yardımcımız bakım, yem, süt ve Agrovia kullanımı hakkındaki sorularınızı Türkçe yanıtlayacak. Paketinizdeki soru hakkı içinde ek ücret yok; hakkınız her ay yenilenir.</p>
            <ul className="tik-liste">
              <li><Check aria-hidden />Dayandığı kaynak yazıyı gösterir</li>
              <li><Check aria-hidden />Çiftliğinizin kayıtlarını görmez</li>
              <li><Check aria-hidden />Teşhis koymaz, ilaç önermez; hasta hayvan için veterinere yönlendirir</li>
            </ul>
            <p className="ai-sor">Şunları sorabileceksiniz</p>
            <ul className="ai-ornek">{AI_SORULAR.map((q) => <li key={q}>{q}</li>)}</ul>
          </div>
          <figure className="ai-tel">
            <div className="ai-ekran">
              <p className="ai-ust"><Sparkles aria-hidden /><b>Agrovia AI</b></p>
              <p className="ben">İneği doğumdan kaç gün önce kuruya çıkarmalıyım?</p>
              <p className="o">Beklenen doğumdan yaklaşık 60 gün önce, en az 45 gün kala sağım kesilir. Kuru dönem meme tedavisi için veterinerinize danışın.<small>Kaynak: Kuruya çıkarma ve kuru dönem</small></p>
              <p className="ai-yaz" aria-hidden="true">Sorunuzu yazın</p>
            </div>
            <figcaption>Örnek konuşma</figcaption>
          </figure>
        </div>
      </section>

      <section className="bolum" id="kooperatif">
        <div className="kap koop-fiyat">
          <div>
            <h2>Kooperatifiniz için {KOOP_DENEME_GUN}&nbsp;gün ücretsiz deneme</h2>
            <p className="giris-metni">Deneme ilk süt alımıyla başlar. Sonrasında ücret, günlük süt miktarına göre belirlenir. Üye, araç ve süt toplayıcı sayısında sınır yoktur.</p>
            <p className="soluk">Beta sürerken kooperatif paneli de ücretsizdir. Fiyatlara KDV dahildir.</p>
            <div className="dugmeler"><a className="btn btn-ana" href={koopKayitBag()}>Kooperatif hesabı aç</a><a className="btn btn-cizgi" href={ornekBag(true)}>Örnek kooperatifi gez</a></div>
          </div>
          <ul className="koop-liste">
            {KOOP_PAKETLER.map((k) => (
              <li key={k.ad}><h3>{k.ad}</h3><p><b>{tl(k.aylik)} TL</b> ayda</p><p>veya yılda {tl(k.yillik)} TL</p><AiHakki soru={k.soru} /></li>
            ))}
            <li className="koop-teklif"><h3>Günde 10.000 litreden fazla</h3><p>Teklif hazırlarız.</p></li>
          </ul>
        </div>
      </section>

      <section className="bolum zemin-2">
        <div className="kap">
          <h2>Her pakette</h2>
          <ul className="tik-liste sutunlu">
            {OZELLIKLER.map((o) => <li key={o.id}><Check aria-hidden />{o.baslik}</li>)}
          </ul>

          <h2 className="ust-bosluk">Paketlerle ilgili sorular</h2>
          <SoruListesi sorular={PAKET_SSS} />
        </div>
      </section>
      <SonCagri kaynak="paketler" />
    </>
  );
}

// ------------------------------------------------------------------ SSS
function Sss() {
  return (
    <>
      <SayfaBasi ust="Yardım" baslik="Sık sorulan sorular" metin={<>Cevabını bulamadığınız bir soru mu var? <a href="/iletisim">Bize yazın</a>.</>} />
      <section className="bolum">
        <div className="kap dar">
          {SSS.map((g) => <div key={g.grup} className="soru-grup"><h2>{g.grup}</h2><SoruListesi sorular={g.sorular} /></div>)}
        </div>
      </section>
      <SonCagri kaynak="sss" />
    </>
  );
}

// ------------------------------------------------------------------ Hakkımızda
function Hakkimizda() {
  return (
    <>
      <SayfaBasi ust="Hakkımızda" baslik="Çiftçinin ihtiyacından doğan bir uygulama" />
      <section className="bolum">
        <div className="kap dar metin">
          <p>{MARKA.ad}, Nevşehir'de bir aile süt işletmesinin günlük ihtiyacından doğdu. Süt defteri bir yerde, kooperatif ekstresi başka yerde, tohumlama tarihleri telefonun notlarındaydı. Ay sonunda kooperatif hesabını tutturmak, kızgınlığı kaçırmamak, yemin ne zaman biteceğini bilmek hep akılda tutulması gereken işlerdi.</p>
          <p>Piyasadaki programlar ya çok karmaşıktı ya büyük işletmeler için yapılmıştı ya da telefonda ahırda kullanılacak gibi değildi. Biz de ahırda, telefonda, tek elle kullanılabilen; hesabı doğru tutan ve sade Türkçe konuşan bir uygulama yapmaya karar verdik.</p>
          <p>Her özellik önce o işletmede, gerçek kayıtlarla denendi. Bugün {MARKA.ad}'yı daha çok çiftliğin kullanabileceği bir hizmete dönüştürüyoruz.</p>
          <h2>İlkelerimiz</h2>
          <ul className="tik-liste">
            <li><Check aria-hidden /><span><b>Sade Türkçe.</b> Çiftçinin kullandığı kelimeler; yabancı terim yok.</span></li>
            <li><Check aria-hidden /><span><b>Kayıtlar kullanıcınındır.</b> İstediğiniz an Excel'e aktarırsınız; süre bitse de silinmez.</span></li>
            <li><Check aria-hidden /><span><b>Veri satılmaz, reklam yoktur.</b> Gelirimiz yalnız abonelikten olacaktır.</span></li>
            <li><Check aria-hidden /><span><b>Hesap açık olmalı.</b> Her rakamın nasıl hesaplandığı ekranda yazar.</span></li>
            <li><Check aria-hidden /><span><b>Abartı yok.</b> Çalışmayan özelliği "var" diye yazmayız.</span></li>
          </ul>
        </div>
      </section>
      <SonCagri kaynak="hakkimizda" />
    </>
  );
}

// ------------------------------------------------------------------ İletişim
function Iletisim() {
  const e = VERI_SORUMLUSU.eposta;
  return (
    <>
      <SayfaBasi ust="İletişim" baslik="Bize ulaşın" metin="Soru, öneri, hata bildirimi veya kooperatif/birlik teklifi için yazabilirsiniz." />
      <section className="bolum">
        <div className="kap dar">
          <div className="iletisim-izgara">
            <a className="iletisim-kart" href={`mailto:${e}`}><Mail aria-hidden /><span><b>E-posta</b><br />{e}</span></a>
            <div className="iletisim-kart"><MapPin aria-hidden /><span><b>Adres</b><br />{VERI_SORUMLUSU.adres}</span></div>
            <div className="iletisim-kart"><Clock aria-hidden /><span><b>Yanıt süresi</b><br />Genellikle 1–2 iş günü</span></div>
            {/* Sürüm 4.19: numara girilmişse site.js gösterir; girilmemişse gizli kalır */}
            <a id="wa-destek" className="iletisim-kart wa-kart" hidden target="_blank" rel="noopener noreferrer" data-api={DESTEK_API} data-anahtar={DESTEK_ANAHTAR}><MessageCircle aria-hidden /><span><b>WhatsApp destek hattı</b><br /><span className="wa-no"></span></span></a>
          </div>
          <div className="not-kutu"><CircleAlert aria-hidden /><div>Uygulamada bir sorun yaşıyorsanız e-postanıza hangi ekranda olduğunu ve ne yaptığınızı yazın; mümkünse ekran görüntüsü ekleyin. <b>Şifrenizi veya e-Devlet şifrenizi asla yazmayın.</b></div></div>
          <h2 className="ust-bosluk">Kooperatif ve birlikler</h2>
          <p>Üyelerinize toplu {MARKA.ad} kullanımı sunmak istiyorsanız, üye ve yaklaşık hayvan sayısını yazın; size özel teklif hazırlayalım.</p>
          <p><a className="btn btn-ana" href={`mailto:${e}?subject=${encodeURIComponent('Kurumsal paket teklifi')}`}>Teklif isteyin <ArrowRight aria-hidden /></a></p>
          <h2 className="ust-bosluk">Veri sorumlusu</h2>
          <p>{VERI_SORUMLUSU.ad}, {VERI_SORUMLUSU.adres}. Kişisel verilerinizle ilgili başvurular için <a href="/kvkk">KVKK aydınlatma metnine</a> bakın.</p>
        </div>
      </section>
    </>
  );
}

// ------------------------------------------------------------------ Yasal
const Yasal = ({ baslik, surum, children }: { baslik: string; surum: string; children: ReactNode }) => (
  <>
    <SayfaBasi ust="Yasal" baslik={baslik} metin={`Sürüm ${surum} • ${YASAL_TARIH}`} />
    <section className="bolum"><div className="kap dar metin yasal">{children}</div></section>
  </>
);

function Gizlilik() {
  return (
    <Yasal baslik="Çerezler ve gizlilik" surum="1.0">
      <p>Bu tanıtım sitesi ({SITE.replace('https://', '')}) <b>takip çerezi kullanmaz</b>, reklam veya sosyal medya izleme kodu içermez ve ziyaretçilerden kişisel veri toplamaz. Bu yüzden çerez onay penceresi gösterilmez.</p>
      <p>Sitenin barındırma hizmeti (Vercel), güvenlik ve hizmetin çalışması için teknik bağlantı kayıtları (IP adresi, tarayıcı türü, istek zamanı) tutabilir.</p>
      <p>"Ücretsiz dene" veya "Giriş yap" düğmeleriyle {MARKA.ad} uygulamasına ({UYGULAMA.replace('https://', '')}) geçtiğinizde, uygulamanın kişisel verileri nasıl işlediği <a href="/kvkk">KVKK Aydınlatma Metni</a>'nde anlatılmıştır. Uygulama oturumunuzu açık tutmak için tarayıcınızda zorunlu bilgiler saklar.</p>
      <p>Bu sitede ileride ziyaret ölçümü veya çerez kullanılacak olursa önce bu sayfa güncellenir ve gerekiyorsa onayınız istenir.</p>
    </Yasal>
  );
}

// ------------------------------------------------------------------ Rehber
function RehberListe() {
  return (
    <>
      <SayfaBasi ust="Rehber" baslik="Süt sığırcılığı rehberi" metin="Kızgınlıktan buzağı bakımına, yemden sağlığa kısa ve pratik bilgiler. Genel bilgidir; veteriner muayenesinin ve resmî aşı programının yerini tutmaz." />
      <section className="bolum">
        <div className="kap">
          {BILGI_KAT.map((k) => {
            const L = BILGI.filter((m) => m.kat === k.id);
            if (!L.length) return null;
            return (
              <div key={k.id} className="rehber-grup">
                <h2>{k.ad}</h2>
                <div className="rehber-izgara">
                  {L.map((m) => <a key={m.id} className="rehber-kart" href={`/rehber/${m.id}`}><h3>{m.baslik}</h3><p>{m.ozet}</p></a>)}
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <SonCagri kaynak="rehber" baslik={`Bunları ${MARKA.ad} sizin için hatırlasın`} />
    </>
  );
}

function RehberYazi({ m }: { m: BilgiMakale }) {
  const kat = BILGI_KAT.find((k) => k.id === m.kat)?.ad ?? '';
  const diger = BILGI.filter((x) => x.kat === m.kat && x.id !== m.id).slice(0, 3);
  return (
    <>
      <SayfaBasi ust={kat} baslik={m.baslik} metin={m.ozet} />
      <section className="bolum">
        <div className="kap dar metin">
          <nav className="iz" aria-label="Konum"><a href="/rehber">Rehber</a> <ChevronRight aria-hidden /> <span>{kat}</span></nav>
          {m.bolumler.map((b) => (
            <div key={b.baslik} className={b.uyari ? 'not-kutu uyari' : undefined}>
              {b.uyari && <CircleAlert aria-hidden />}
              <div>
                <h2>{b.baslik}</h2>
                <ul>{b.maddeler.map((x) => <li key={x}>{x}</li>)}</ul>
                {b.tablo && <div className="tablo-k"><table className="rehber-tablo">
                  <thead><tr>{b.tablo.basliklar.map((x) => <th key={x}>{x}</th>)}</tr></thead>
                  <tbody>{b.tablo.satirlar.map((r) => <tr key={r[0]}>{r.map((x, i) => i === 0 ? <th key={i} scope="row">{x}</th> : <td key={i}>{x}</td>)}</tr>)}</tbody>
                </table></div>}
              </div>
            </div>
          ))}
          <p className="soluk">Bu yazı genel bilgidir; veteriner muayenesinin ve resmî aşı programının yerini tutmaz.</p>
          {m.sayfa && <div className="not-kutu"><Sparkles aria-hidden /><div><b>{MARKA.ad}'da:</b> {m.sayfa.ad} ekranında bu işin kaydını tutar, zamanı gelince hatırlatma alırsınız. <a href={kayitBag('rehber-' + m.id)}>Ücretsiz deneyin</a>.</div></div>}
          {diger.length > 0 && <>
            <h2 className="ust-bosluk">İlgili yazılar</h2>
            <div className="rehber-izgara">{diger.map((x) => <a key={x.id} className="rehber-kart" href={`/rehber/${x.id}`}><h3>{x.baslik}</h3><p>{x.ozet}</p></a>)}</div>
          </>}
        </div>
      </section>
      <SonCagri kaynak={'rehber-' + m.id} baslik={`Bunu ${MARKA.ad} sizin için hatırlasın`} />
    </>
  );
}

function Bulunamadi() {
  return (
    <>
      <SayfaBasi baslik="Sayfa bulunamadı" metin="Aradığınız sayfa taşınmış veya hiç olmamış olabilir." />
      <section className="bolum"><div className="kap"><div className="dugmeler">
        <a className="btn btn-ana" href="/">Ana sayfa</a>
        <a className="btn btn-cizgi" href={girisBag()}>Uygulamaya giriş</a>
      </div></div></section>
    </>
  );
}

const yazilim = { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: MARKA.ad, applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web, Android, iOS (tarayıcıdan)', inLanguage: 'tr', description: 'Büyükbaş çiftlik yönetimi: süt, hayvan, üreme, yem, kooperatif ve finans kayıtları.', url: SITE + '/' };

/** Bütün sayfalar: yol, başlık, açıklama, gövde */
export function sayfalar(): Sayfa[] {
  const L: Sayfa[] = [
    { b: { yol: '/', ozel: true, baslik: `${MARKA.ad} – Çiftlik yönetim programı: süt, hayvan, kooperatif takibi`, aciklama: 'Süt, hayvan, üreme, yem ve kooperatif hesabını telefondan tutun. Büyükbaş çiftlikler için sade Türkçe çiftlik yönetim uygulaması. Şu an beta: ücretsiz.', ld: [yazilim, faqLd(ANA_SAYFA_SSS)] }, govde: <AnaSayfa /> },
    { b: { yol: '/ozellikler', baslik: 'Özellikler: süt takibi, üreme takvimi, kooperatif karnesi', aciklama: 'Süt ve tank takibi, kooperatif karnesi, kızgınlık ve gebelik takvimi, küpe sorgusu, yem stoku, aşı takvimi, gelir-gider ve Excel raporları.', ld: [izLd([['Ana sayfa', '/'], ['Özellikler', '/ozellikler']])] }, govde: <Ozellikler /> },
    { b: { yol: '/kooperatifler', baslik: 'Kooperatifler için: süt alımı, rota, depo ve cari', aciklama: 'Süt toplayan kooperatifler için panel: günlük süt alımı, rotalar ve harita, depo ve yem teslimi, üye cari hesabı. Yönetici, toplayıcı ve çiftçi tek girişle.',
      ld: [faqLd(KOOP_SSS), izLd([['Ana sayfa', '/'], ['Kooperatifler', '/kooperatifler']])] }, govde: <Kooperatifler /> },
    { b: { yol: '/paketler', baslik: 'Paketler ve fiyatlar', aciklama: `Hayvan sayınıza göre paketler; bütün özellikler her pakette. Şu an beta: ücretsiz, kart bilgisi istenmez.`, ld: [faqLd(PAKET_SSS)] }, govde: <Paketler /> },
    { b: { yol: '/sss', baslik: 'Sık sorulan sorular', aciklama: 'Agrovia nasıl kullanılır, internetsiz çalışır mı, verilerim güvende mi, ücretli mi? Merak ettiklerinizin cevapları.', ld: [faqLd(SSS.flatMap((g) => g.sorular))] }, govde: <Sss /> },
    { b: { yol: '/hakkimizda', baslik: 'Hakkımızda', aciklama: 'Agrovia, Nevşehir\'de bir aile süt işletmesinin ihtiyacından doğdu. İlkelerimiz: sade Türkçe, kayıtlar kullanıcınındır, veri satılmaz.' }, govde: <Hakkimizda /> },
    { b: { yol: '/iletisim', baslik: 'İletişim', aciklama: 'Agrovia ile iletişim: soru, öneri, hata bildirimi ve kooperatif/birlik teklifleri.' }, govde: <Iletisim /> },
    { b: { yol: '/kvkk', baslik: 'KVKK Aydınlatma Metni', aciklama: 'Agrovia kullanıcılarının kişisel verilerinin nasıl işlendiğine ilişkin 6698 sayılı KVKK kapsamında aydınlatma metni.' },
      govde: <Yasal baslik={AYDINLATMA_BASLIK} surum={AYDINLATMA_SURUM}><AydinlatmaMetni /></Yasal> },
    { b: { yol: '/kosullar', baslik: 'Kullanım Koşulları', aciklama: 'Agrovia uygulamasının kullanım koşulları: hesap, kayıtlar, kullanım kuralları, hizmetin sürekliliği.' },
      govde: <Yasal baslik={KOSUL_BASLIK} surum={KOSUL_SURUM}><KosullarMetni kvkk={<a href="/kvkk">Aydınlatma Metni</a>} /></Yasal> },
    { b: { yol: '/gizlilik', baslik: 'Çerezler ve gizlilik', aciklama: 'Agrovia tanıtım sitesi takip çerezi kullanmaz ve ziyaretçilerden kişisel veri toplamaz.' }, govde: <Gizlilik /> },
    { b: { yol: '/rehber', baslik: 'Süt sığırcılığı rehberi', aciklama: 'Kızgınlık, tohumlama, doğum, buzağı bakımı, yem ve hayvan sağlığı hakkında kısa ve pratik bilgiler.' }, govde: <RehberListe /> },
    ...BILGI.map((m): Sayfa => ({ b: { yol: '/rehber/' + m.id, baslik: m.baslik, aciklama: m.ozet.length > 155 ? m.ozet.slice(0, 152).replace(/\s+\S*$/, '') + '…' : m.ozet,
      ld: [{ '@context': 'https://schema.org', '@type': 'Article', headline: m.baslik, description: m.ozet, inLanguage: 'tr', author: { '@type': 'Organization', name: MARKA.ad }, publisher: { '@type': 'Organization', name: MARKA.ad } },
        izLd([['Rehber', '/rehber'], [m.baslik, '/rehber/' + m.id]])] }, govde: <RehberYazi m={m} /> })),
    { b: { yol: '/404', baslik: 'Sayfa bulunamadı', aciklama: 'Aradığınız sayfa bulunamadı.', noindex: true }, govde: <Bulunamadi /> },
  ];
  return L;
}

export { Kabuk };
