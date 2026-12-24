/**
 * Ana sayfa (Bölüm 42, Sürüm 5.15). Kendi üst çubuğu, alt bilgisi, stili (ana/stil.css) ve betiği (ana/sayfa.js) vardır; <head> ortak düzenden gelir.
 * Geniş ekranda bölümler geçişlerle akar; telefonda yalnız açılış geçişi vardır, sonrası düz sayfadır. #duz içindeki bölümleri geniş ekranda betik sahneye taşır.
 * Örnek sayılar "örnek" diye yazılır; uydurma müşteri, yorum veya kullanıcı sayısı konmaz.
 */
import { MARKA } from '../../src/lib/marka';
import { DENEME_GUN, PAKETLER_BASLANGIC } from '../../src/domain/abonelik';
import { girisBag, kayitBag, MENU, ornekBag } from './ayar';
import { ANA_SAYFA_SSS } from './icerik';

/** [çiftçi, sabah, akşam, tutar] – ana/sayfa.js içindeki ROL ile aynı örnek */
const KOOP_ORNEK = [['Örnek 1', '86 L', '74 L', '3.200 ₺'], ['Örnek 2', '214 L', '198 L', '8.240 ₺'], ['Örnek 3', '120 L', '105 L', '4.500 ₺']];
const KARNE = [['Verilen süt', '120.000 ₺'], ['Alınan yem', '−38.500 ₺'], ['Kesinti', '−2.400 ₺'], ['Yapılan ödeme', '−50.000 ₺'], ['Kalan alacağınız', '29.100 ₺']];

/** Telefondaki bölüm fotoğrafı: betik, yaklaşınca yükler (ilk açılış hafif kalsın); betik kapalıysa düz görsel */
const Foto = ({ src, alt, en, boy }: { src: string; alt: string; en: number; boy: number }) => (
  <>
    <img className="foto yakin" data-src={src} alt={alt} width={en} height={boy} />
    <noscript><img className="foto" src={src} alt={alt} width={en} height={boy} loading="lazy" /></noscript>
  </>
);

export function AnaSayfa() {
  return (
    <>
      <header id="ust">
        <a className="marka" href="#bas"><img src={MARKA.amblem} alt="" width={40} height={40} />Agrovia</a>
        <nav aria-label="Ana menü" id="menu">
          {MENU.map((m) => <a key={m.yol} href={m.yol} className={m.yol === '/sss' || m.yol === '/iletisim' ? 'dar' : undefined}>{m.ad}</a>)}
          <a href={girisBag()}>Giriş yap</a>
        </nav>
        <a className="dg dolu kucuk" href={kayitBag('ust-cubuk')} data-olay="ucretsiz-dene">Hesap aç</a>
        <button id="ac" aria-expanded="false" aria-controls="menu" aria-label="Menüyü aç"><i /><i /></button>
      </header>

      <main id="icerik">
      <div className="sahne" id="sahne">
        <span className="im" id="bas" /><span className="im" id="hayvan" />
        <div className="tuval" id="tuval">
          <canvas id="tk" aria-hidden="true" />
          <canvas id="gec" aria-hidden="true" />
          <div className="kat" id="k-buz"><img data-src="/ana/img/buzagi.webp" alt="" width={1400} height={1716} /><i className="golge" /></div>
          <div className="kat" id="k-hava"><img data-src="/ana/img/hava.webp" alt="" width={1920} height={1078} /><i className="golge" />
            <svg id="yol" viewBox="0 0 2200 1236" aria-hidden="true"><g id="yollar" /></svg>
            <div id="igne" aria-hidden="true" /></div>
          <div className="kat" id="k-sut"><img data-src="/ana/img/dokum.webp" alt="" width={2000} height={2000} /><canvas id="kz" aria-hidden="true" /><i className="golge" /></div>
          <div className="kat" id="k-saf"><img data-src="/ana/img/safak.webp" alt="" width={2400} height={1600} /><i className="golge" /></div>
          <div className="kat" id="k-yuz"><i className="golge" /><img data-src="/ana/img/yuz.webp" alt="" width={1600} height={2400} /></div>
          <div id="gun" aria-hidden="true" /><div id="tahta" aria-hidden="true" /><div id="isin" aria-hidden="true" />
          <canvas id="hv" aria-hidden="true" /><canvas id="ms" aria-hidden="true" /><div id="ak" />

          <section className="p hero" data-a="-1" data-b=".5">
            <div className="m">
              <h1>Çiftliğin hafızası artık cebinizde.</h1>
              <p>Süt, hayvan, tohumlama, yem ve kooperatif hesabı tek uygulamada. Siz girersiniz; Agrovia toplar, tarihleri hesaplar, günü gelince hatırlatır.</p>
              <div className="dgl"><a className="dg dolu" href={kayitBag('ana-giris')} data-olay="ucretsiz-dene">Ücretsiz hesap aç</a><a className="dg" href={ornekBag()}>Örnek çiftliği gez</a></div>
            </div>
          </section>

          <section className="p gece hayvan" data-a="1.32" data-b="2.35">
            <div className="m">
              <h2>Küpesini yazın, bütün hayatı açılsın.</h2>
              <p>Doğum tarihi, ırkı ve cinsiyeti gelir. Sütü, aşısı, tedavisi ve tohumlaması ömrü boyunca aynı kartta birikir.</p>
              <p className="kn">e-Devlet şifreniz hiçbir zaman istenmez.</p>
            </div>
            <dl className="et" id="et1"><dt>Küpe 16 125</dt><dd>Siyah Alaca, dişi</dd></dl>
            <dl className="et" id="et2"><dt>Dün 28 litre</dt><dd>Örnek kayıt</dd></dl>
          </section>
        </div>
      </div>

      <div id="duz">
          <section className="p gece sut" data-a="3.4" data-b="4.62"><span className="im" id="sut" />
            <Foto src="/ana/img/m_dokum.webp" alt="Güğümden kovaya süt döküyor" en={1200} boy={1200} />
            <div className="m">
              <h2>Sabahı ve akşamı yazın. Ay kendiliğinden toplansın.</h2>
              <div className="top" aria-live="polite"><strong id="s-top">14.627 L</strong><span id="s-alt">1–30 Aralık, 40 litrelik 366 güğüm</span></div>
              <label className="kay"><span id="s-gun" /><input id="gunsec" type="range" min={1} max={30} defaultValue={30} /></label>
              <small>Örnek çiftlik verisi. Günü kaydırın, toplam o güne kadar yürüsün.</small>
            </div>
          </section>

          <section className="p gece gebelik" data-a="5.42" data-b="6.25"><span className="im" id="gebelik" />
            <Foto src="/ana/img/m_buzagi.webp" alt="Ahırda yan yana iki buzağı" en={1050} boy={1287} />
            <div className="m">
              <h2>Tohumlamayı girin. Doğum gününü bilin.</h2>
              <label className="tl">Tohumlama tarihi <input type="date" id="tarih" /></label>
              <label className="kay"><span>Gebeliğin <b id="gb-yaz"></b></span><input type="range" id="gebe" min={0} max={283} defaultValue={139} /></label>
              <ol className="dur"><li><span>Gebelik kontrolü</span><time>40. gün</time></li><li><span>Kuruya ayırma</span><time>223. gün</time></li><li><span>Beklenen doğum</span><time>283. gün</time></li></ol>
              <small>Ortalama 283 günlük gebeliğe göre. Kararı veteriner hekiminiz verir.</small>
            </div>
          </section>

          <section className="p gece koop" data-a="6.9" data-b="7.75"><span className="im" id="kooperatif" />
            <div className="harita" id="harita"><Foto src="/ana/img/m_hava.webp" alt="Havadan tarlalar, çiftlik evleri ve köy yolu" en={1280} boy={1000} /></div>
            <div className="m">
              <h2>Süt aynı süt. Herkes kendi ekranını görür.</h2>
              <div className="rol" role="group" aria-label="Kimin ekranı"><button aria-pressed="true">Yönetici</button><button aria-pressed="false">Süt toplayıcı</button><button aria-pressed="false">Çiftçi</button></div>
              <p id="rol-p" aria-live="polite">Bütün çiftçilerin sütünü, hesabını ve ödemesini izler.</p>
              <table><thead><tr><th>Çiftçi</th><th>Sabah</th><th>Akşam</th><th className="pr">Tutar</th></tr></thead><tbody id="rol-t">{KOOP_ORNEK.map((s) => <tr key={s[0]}>{s.map((t, i) => <td key={i} className={i === 3 ? 'pr' : undefined}>{t}</td>)}</tr>)}</tbody></table>
              <div className="bgl"><a className="bg" href={ornekBag(true)}>Örnek kooperatifi gez</a><a className="bg" href="/kooperatifler">Kooperatif paneli</a></div>
              <small>Çiftlikler ve kayıtlar örnektir.</small>
            </div>
          </section>

          <section className="p uyg" data-a="8.62" data-b="99"><span className="im" id="uygulama" />
            <div className="m">
              <h2>Hepsi elinizdeki telefonda.</h2>
              <p>Kurulum gerekmez; telefondan, tabletten veya bilgisayardan açılır.</p>
              <a className="bg" href="/ozellikler">Bütün özellikler</a>
              <div className="sec" role="group" aria-label="Uygulama ekranları">
                <button data-i="panel" aria-pressed="true"><b>Bugün</b><span>Bekleyen işler ve uyarılar</span></button>
                <button data-i="sut" aria-pressed="false"><b>Süt</b><span>Tank, teslim, günlük litre</span></button>
                <button data-i="ureme" aria-pressed="false"><b>Üreme</b><span>Kızgınlık, tohumlama, doğum</span></button>
                <button data-i="yem" aria-pressed="false"><b>Yem</b><span>Stok kaç gün yeter</span></button>
                <button data-i="gorev" aria-pressed="false"><b>Görevler</b><span>Kim yapacak, yapıldı mı</span></button>
                <button data-i="finans" aria-pressed="false"><b>Finans</b><span>Gelir, gider, kooperatif hesabı</span></button>
              </div>
            </div>
            <div className="tel" id="tel"><div className="ek" id="ek"><img className="ha" id="ha" data-src="/ana/img/hava.webp" alt="" /><img className="ilk" loading="lazy" src="/ana/img/panel.webp" alt="Agrovia uygulamasının Bugün ekranı, örnek çiftlik" width={780} height={1688} /></div></div>
          </section>
      </div>

      <section className="toplu" id="toplu">
        <div className="ic">
          <div>
            <h2>Elli hayvanı tek tek yazmayın.</h2>
            <p>e-Devlet’teki büyükbaş listenizi PDF olarak yükleyin. Küpe, doğum tarihi, ırk ve cinsiyet okunur; siz onaylayınca bütün sürü birden eklenir.</p>
            <p>Listeyi siz alırsınız. Şifreniz istenmez.</p>
            <a className="bg" href="/farkimiz">Nasıl yapıldığını görün</a>
          </div>
          <img src="/ekran/toplu-390.webp" srcSet="/ekran/toplu-390.webp 390w, /ekran/toplu.webp 780w" sizes="(max-width:820px) 72vw, 340px" alt="Agrovia’nın toplu kayıt ekranı: e-Devlet listesinden okunan örnek hayvanlar" width={390} height={844} loading="lazy" />
        </div>
      </section>

      <section className="karne" id="karne">
        <div className="ic">
          <h2>Ay sonunda ne kaldığını görürsünüz.</h2>
          <p>Verilen süt, alınan yem, kesinti ve ödeme aynı sayfada. Kooperatif hesabınızı ay ay izlersiniz.</p>
          <ul className="sel" id="sel">{KARNE.map(([ad, tutar]) => <li key={ad}><span>{ad}</span><u><i /></u><b>{tutar}</b></li>)}</ul>
          <small>Örnek hesap. 6.000 litre, litresi 20 ₺ üzerinden. Gerçek fiyat değildir.</small>
        </div>
      </section>

      <section className="ahir" id="ahir">
        <img src="/ana/img/gugum.webp" alt="Süt güğümlerini dolduran bir çiftçi" width={1500} height={1000} loading="lazy" />
        <div className="ic">
          <h2>Ahırda internet çekmese de süt yazılır.</h2>
          <p>Süt kaydı telefonda bekler, bağlantı gelince kendiliğinden gönderilir. Diğer kayıtlar için şimdilik internet gerekir.</p>
          <div className="dnm">
            <button id="net" role="switch" aria-checked="false"><i /><span>İnternet yok</span></button>
            <button className="dg sut-b" id="kay">Akşam sütünü kaydet: 231 L</button>
            <p id="net-p" aria-live="polite">Deneyin: önce kaydedin, sonra interneti açın.</p>
          </div>
        </div>
      </section>

      {/* Agrovia AI: gerçek servis henüz müşterilere açık değil; açılana kadar "Yakında" yazar. Cevap metni uygulamadaki bilgi bankasındandır (/bilgi/kuruya). */}
      <section className="yz" id="yapay-zeka">
        <div className="ic">
          <div>
            <h2>Aklınıza takılanı Agrovia’ya sorun.</h2>
            <p><b>Yakında.</b> Agrovia AI, bakım, yem, süt ve uygulamanın kullanımıyla ilgili sorulara Türkçe cevap verecek. Şu an kendi içimizde deniyoruz.</p>
            <ul><li>Cevabın hangi yazıdan geldiğini gösterir; yazı yoksa genel bilgi olduğunu söyler.</li><li>Çiftliğinizin kayıtlarını görmez, hiçbir kaydı değiştirmez.</li><li>Teşhis koymaz, ilaç önermez; hasta hayvan için veterinerinize yönlendirir.</li></ul>
          </div>
          <figure>
            <p className="ben">İneği doğumdan kaç gün önce kuruya çıkarmalıyım?</p>
            <p className="o">Beklenen doğumdan yaklaşık 60 gün önce, en az 45 gün kala sağım kesilir. Kuru dönem meme tedavisi için veterinerinize danışın.<small>Kaynak: Kuruya çıkarma ve kuru dönem</small></p>
            <figcaption>Örnek konuşma</figcaption>
          </figure>
        </div>
      </section>

      <section className="guven" id="guven">
        <div className="ic">
          <h2>Yazdığınız kayıt sizindir.</h2>
          <dl>
            <div><dt>Satılmaz</dt><dd>Kayıtlarınız satılmaz, reklam için kullanılmaz.</dd></div>
            <div><dt>Dışarı alınır</dt><dd>İstediğiniz gün hepsini Excel dosyası olarak indirirsiniz.</dd></div>
            <div><dt>Yetkiye göre açılır</dt><dd>Süt toplayıcı fiyatı ve parayı görmez. Çalışan yalnız kendisine açılanı görür.</dd></div>
            <div><dt>Ahırdan çıktı</dt><dd>Agrovia, Nevşehir’de bir aile süt çiftliğinin kendi kayıt ihtiyacından doğdu.</dd></div>
          </dl>
          <a className="bg" href="/gizlilik">Gizlilik metnini okuyun</a>
        </div>
      </section>

      <section className="ucret" id="ucret">
        <div className="ic">
          <h2>Beta boyunca bütün özellikler ücretsiz.</h2>
          <p>Kart istenmez. Beta bitince {DENEME_GUN} gün daha ücretsiz kullanırsınız; paketinizi sonra sürünüze göre seçersiniz.</p>
          <div className="su"><label htmlFor="suru">Kaç hayvanınız var?</label><output id="su-no" htmlFor="suru">24</output><input type="range" id="suru" min={1} max={350} defaultValue={24} /></div>
          <ul className="pak" id="pak">{PAKETLER_BASLANGIC.map((p) => <li key={p.kod}><b>{p.hayvanLimit ? `${p.hayvanLimit} hayvana kadar` : 'Daha büyük sürü'}</b><span>{p.kullaniciLimit ? `${p.kullaniciLimit} kullanıcı` : 'Teklif alınır'}</span></li>)}</ul>
          <a className="bg" href="/paketler">Paketleri inceleyin</a>
        </div>
      </section>

      <section className="soru">
        <div className="ic">
          <h2>Sık sorulanlar</h2>
          <div>
            {ANA_SAYFA_SSS.map((q) => <details key={q.s}><summary>{q.s}</summary><p>{q.c}</p></details>)}
            <a className="bg" href="/sss">Bütün sorular</a>
          </div>
        </div>
      </section>

      <section className="son">
        <img src="/ana/img/suru.webp" alt="Gün batarken çayırda duran üç siyah beyaz süt ineği" width={1920} height={1080} loading="lazy" />
        <div className="ic">
          <h2>Yarın sabahki sağımla başlayın.</h2>
          <div className="dgl"><a className="dg dolu" href={kayitBag('ana-son')} data-olay="ucretsiz-dene">Ücretsiz hesap aç</a><a className="dg" href={ornekBag()}>Örnek çiftliği gez</a></div>
        </div>
      </section>
      </main>
      <footer>
        <a className="marka" href="#bas"><img src={MARKA.amblem} alt="" width={40} height={40} />{MARKA.ad}</a>
        <nav aria-label="Alt bağlantılar">
          {MENU.map((m) => <a key={m.yol} href={m.yol}>{m.ad}</a>)}
          <a href="/hakkimizda">Hakkımızda</a><a href={girisBag()}>Giriş yap</a><a href="/kvkk">KVKK</a><a href="/kosullar">Kullanım koşulları</a><a href="/gizlilik">Çerezler ve gizlilik</a>
        </nav>
        <small>© {new Date().getFullYear()} {MARKA.ad}. Agrovia’nın Tarım ve Orman Bakanlığı, TÜRKVET veya e-Devlet ile resmî bir bağı yoktur. e-Devlet şifreniz hiçbir zaman istenmez.</small>
      </footer>
    </>
  );
}
