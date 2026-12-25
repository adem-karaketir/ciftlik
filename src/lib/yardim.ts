/**
 * Başlangıç rehberi adımları, yardım konuları ve sözlük (Bölüm 4.12; Sürüm 3.44).
 * Metinler sade Türkçe; ekrandaki düğme ve alan adlarıyla aynı yazılır.
 */
import type { Veri } from '../data/kaynak';

export type Rol = 'sahip' | 'yonetici' | 'personel';

/**
 * "Bana göster" işareti: ekranda parlayan halka + balon. s: bulucu – "css:seçici", "dugme:Metin" (görünen düğme/bağlantı),
 * "etiket:Alan adı" (form alanı); "||" ile yedekler. tikla false ise kullanıcı yazar, "Sonraki"ye basar.
 */
/** s: bulucu, m: açıklama, tikla:false → yazı/seçim alanı (balondaki Sonraki ile geçilir), yol: önce gidilecek sayfa, varsa: alan yalnız bazı durumlarda çıkar; yoksa sessizce atlanır */
export interface Isaret { s: string; m: string; tikla?: boolean; yol?: string; varsa?: boolean }

export interface RehberAdim {
  id: string;
  baslik: string;
  /** neden önemli – tek cümle */
  ozet: string;
  /** "Nasıl yapılır" maddeleri */
  adimlar: string[];
  /** "Şimdi dene" ile gidilecek yer */
  dene?: { to: string; etiket: string };
  /** yapıldı mı (adım başladığındaki sayıma göre) */
  kontrol?: (v: Veri, bas: Sayim) => boolean;
  /** yapıldığında gösterilen tebrik */
  tamam?: string;
  /** yalnız bu rollere */
  roller?: Rol[];
  /** "Bana göster": sırayla basılacak yerler */
  goster?: Isaret[];
}

export interface Sayim { hayvan: number; sutGun: number; alim: number; asi: number; tedavi: number; olay: number }
export const say = (v: Veri): Sayim => ({
  hayvan: v.hayvanlar.length,
  sutGun: Object.values(v.sut).filter(Boolean).length,
  alim: v.yemHareket.filter((h) => h.tur === 'alim').length + v.koop.filter((k) => k.tur === 'yem').length,
  asi: v.asilar.length,
  tedavi: v.hayvanlar.reduce((s, a) => s + (a.tedaviler?.length ?? 0), 0),
  olay: v.hayvanlar.reduce((s, a) => s + (a.olaylar?.length ?? 0) + (a.ureme && a.ureme.d !== 'genc' ? 1 : 0), 0),
});

export const REHBER: RehberAdim[] = [
  {
    id: 'panel', baslik: 'Ana panel', ozet: 'Çiftliğin bugünkü durumu tek ekranda.',
    adimlar: ['Üstteki yeşil kartta kooperatif bakiyesi, dünkü süt, tank ve hayvan sayısı var.', 'Hızlı işlemler (Süt gir, Yem gir, Fiyat gir, Ekstre) en çok yapılan işlere tek dokunuşla götürür.', 'Sağ alttaki yeşil + düğmesi her yerden hızlı kayıt açar.', 'Zil simgesi bugün yapılacak işleri (hatırlatmaları) gösterir.', 'Süt grafiğini sola kaydırınca yem alım grafiği gelir.'],
    dene: { to: '/', etiket: 'Ana panele git' },
    goster: [
      { yol: '/', s: 'css:.hero', m: 'Bu kartta kooperatif bakiyesi, dünkü süt, tank ve hayvan sayısı var.', tikla: false },
      { s: 'css:nav.qa', m: 'Hızlı işlemler: en çok yapılan işler tek dokunuşla.', tikla: false },
      { s: 'css:.fab', m: 'Bu yeşil + düğmesi hızlı menüyü açar (süt, yem, tohumlama, doğum, hayvan).', tikla: false },
      { s: 'css:button[aria-label^="Hatırlatmalar"]', m: 'Zil: bugün yapılacak işler. Kırmızı sayı kaç iş olduğunu gösterir.', tikla: false },
      { s: 'css:button[aria-label="Bu sayfanın yardımı"]', m: 'Takıldığınızda bu ? simgesine basın: bulunduğunuz sayfanın yardımı açılır.', tikla: false },
      { s: 'css:.grafik-karusel .car-nav', m: 'Süt grafiğinin altındaki oklarla yem grafiğine geçersiniz (parmakla sola kaydırmak da olur).', tikla: false },
    ]
  },
  {
    id: 'hayvan', baslik: 'Hayvan kaydı', ozet: 'Her şey hayvan kaydıyla başlar: süt, üreme, aşı hep hayvana bağlanır.',
    adimlar: ['Alttaki "Hayvanlar"a, sonra "Hayvan ekle"ye basın ("Bana göster" yerini gösterir).', 'Küpe numarasını yazın (küpe yoksa "Geçici numara"yı açın).', 'İsim isteğe bağlıdır; doğum tarihini, cinsiyetini ve ırkını seçin.', '"Nereden geldi?" sorusunu cevaplayın (işletmede doğdu / satın alındı).', '"Kaydet"e basın. Hayvan listede görünür; üstüne dokununca ayrıntısı açılır.'],
    dene: { to: '/hayvanlar?ekle=1', etiket: 'Hayvan ekle formunu aç' },
    kontrol: (v, b) => v.hayvanlar.length > b.hayvan, tamam: 'Hayvan kaydedildi.',
    goster: [
      { s: 'css:a.navbtn[href="/hayvanlar"]', m: 'Önce alttaki "Hayvanlar"a basın.' },
      { s: 'dugme:Hayvan ekle', m: 'Şimdi "Hayvan ekle"ye basın.' },
      { s: 'etiket:Küpe no', m: 'Küpe numarasını yazın (ör. TR34 0001). Bu alan zorunludur.', tikla: false },
      { s: 'etiket:Geçici numara', m: 'Küpe henüz takılmadıysa bunu açın; geçici bir numara yazıp sonra değiştirebilirsiniz. Küpesi varsa kapalı bırakın.', tikla: false },
      { s: 'etiket:İsim', m: 'İsim isteğe bağlıdır (ör. Sarıkız). Boş bırakabilirsiniz.', tikla: false },
      { s: 'etiket:Cinsiyet', m: 'Dişi mi erkek mi, seçin. Zorunludur.', tikla: false },
      { s: 'etiket:Doğum tarihi', m: 'Doğum tarihini seçin; kategori (buzağı, düve, inek…) buna göre kendiliğinden bulunur. Zorunludur.', tikla: false },
      { s: 'etiket:Doğum tarihi tahmini', m: 'Satın aldığınız hayvanın tam doğum tarihini bilmiyorsanız yaklaşık tarih yazıp bunu açın.', tikla: false },
      { s: 'etiket:Irk', m: 'Irkı seçin (Holstein, Simental…). Boş bırakılırsa "Melez" sayılır.', tikla: false },
      { s: 'etiket:Nereden geldi', m: 'İşletmede mi doğdu, satın mı alındı? Satın alındıysa fiyat ve tarih alanları açılır.', tikla: false },
      { s: 'etiket:Alış fiyatı', m: 'Alış fiyatını yazarsanız gelir-gidere gider olarak işlenir (isteğe bağlı).', tikla: false, varsa: true },
      { s: 'etiket:Anne', m: 'Annesi işletmedeyse listeden seçin; soy ağacı ve doğum kayıtları buna bağlanır. Bilmiyorsanız boş bırakın.', tikla: false },
      { s: 'etiket:Baba', m: 'Babası (boğa veya sperma adı) biliniyorsa seçin ya da yazın. İsteğe bağlıdır.', tikla: false },
      { s: 'etiket:Amaç', m: 'Hayvanı ne için tutuyorsunuz: süt, besi veya damızlık. Bilmiyorsanız "Belirtilmedi" kalabilir.', tikla: false },
      { s: 'etiket:Süt durumu', m: 'İnek şu an sağılıyorsa "Sağmal", kuruya ayrıldıysa "Kuru" seçin.', tikla: false, varsa: true },
      { s: 'etiket:Son doğum tarihini gireyim', m: 'Daha önce doğurmuş inekse bunu açıp son doğum tarihini (yaklaşık) girin; boş gün, laktasyon ve tohumlama zamanı buna göre hesaplanır.', tikla: false, varsa: true },
      { s: 'etiket:Fotoğraf', m: 'İsterseniz fotoğraf çekin veya seçin; hayvanı tanımak kolaylaşır. Sonra da eklenebilir.', tikla: false },
      { s: 'etiket:Not', m: 'Hayvanla ilgili hatırlatmak istediğiniz bir şey varsa buraya yazın (isteğe bağlı).', tikla: false },
      { s: 'css:.sheet.show .form button.primary', m: 'Hepsi tamamsa "Kaydet"e basın.' },
    ]
  },
  {
    id: 'sut', baslik: 'Günlük süt girişi', ozet: 'Süt her gün girilirse grafikler, karne ve kâr hesabı doğru çıkar.',
    adimlar: ['Sağ alttaki + düğmesine basıp "Süt gir"i seçin; "Süt ekle" formu açılır (tarih bugündür).', 'Sabah ve akşam sağılan litreyi yazın.', 'Buzağılara içirilen ve evde kullanılan sütü ayrıca yazın; satılan süt kendiliğinden hesaplanır.', '"Kaydet"e basın. Aynı günü sonra düzeltmek için Süt sayfasında o güne dokunun.', 'İsterseniz Ayarlar > Gelişmiş ayarlar\'dan inek inek (hayvan bazlı) süt girişine geçebilirsiniz.'],
    dene: { to: '/sut?ekle=1', etiket: 'Süt ekle formunu aç' },
    kontrol: (v, b) => Object.values(v.sut).filter(Boolean).length > b.sutGun, tamam: 'Süt kaydedildi.',
    goster: [
      { s: 'css:.fab', m: 'Sağ alttaki yeşil + düğmesine basın.', yol: '/' },
      { s: 'dugme:Süt gir', m: '"Süt gir"i seçin.' },
      { s: 'etiket:Sabah||etiket:Günün toplam sütü||css:.sheet.show .form', m: 'Sabah sağılan litreyi yazın.', tikla: false },
      { s: 'etiket:Akşam||css:.sheet.show .form', m: 'Akşam sağılan litreyi yazın.', tikla: false },
      { s: 'etiket:Buzağılara||css:.sheet.show .form', m: 'Buzağılara içirilen sütü yazın (yoksa boş bırakın).', tikla: false },
      { s: 'css:.sheet.show .form button.primary', m: '"Kaydet"e basın.' },
    ]
  },
  {
    id: 'yem', baslik: 'Yem alımı ve stok', ozet: 'Aldığınız yem stoğa eklenir, kooperatiften alınca cariye borç yazılır.',
    adimlar: ['Diğer > Yem ve rasyon > "Yem alımı"na basın.', 'Yemi seçin (listede yoksa önce Yem sayfasında "Yem ekle" ile tanımlayın).', 'Nereden aldığınızı seçin: Kooperatif seçerseniz tutar kooperatif carisine yazılır.', 'Torba sayısını ve torba fiyatını yazın, "Kaydet"e basın.', 'Yem sayfasında stok, kaç gün yeteceği ve rasyon görünür.'],
    dene: { to: '/yem?ekle=1', etiket: 'Yem alımı formunu aç' },
    kontrol: (v, b) => say(v).alim > b.alim, tamam: 'Yem alımı kaydedildi.',
    roller: ['sahip', 'yonetici'],
    goster: [
      { s: 'css:a.navbtn[href="/diger"]', m: 'Alttaki "Diğer"e basın.' },
      { s: 'dugme:Yem ve rasyon', m: '"Yem ve rasyon"u seçin.' },
      { s: 'dugme:Yem alımı', m: '"Yem alımı"na basın.' },
      { s: 'css:.sheet.show .form', m: 'Yemi, nereden aldığınızı, torba sayısını ve fiyatını girin.', tikla: false },
      { s: 'css:.sheet.show .form button.primary', m: '"Kaydet"e basın.' },
    ]
  },
  {
    id: 'ureme', baslik: 'Kızgınlık ve tohumlama', ozet: 'Kayıt girilince gebelik kontrolü, doğum ve kuruya çıkarma günleri kendiliğinden hatırlatılır.',
    adimlar: ['Sağ alttaki + düğmesine basın, "Kızgınlık / Tohumlama"yı seçin.', 'Listeden ineği seçin.', 'Kızgınlık mı, tohumlama mı olduğunu ve tarihini seçin; suni tohumlamada sperma adını yazın, boğa ile aşımda işletmedeki tosunu listeden seçin (dışarıdan gelen boğa için "Diğer").', '"Kaydet"e basın. 21. gün tekrar kızgınlık, 40. gün gebelik kontrolü hatırlatılır.', 'Üreme ve doğum sayfasında gebe, boş ve tohumlanmış inekleri ayrı ayrı görürsünüz.'],
    dene: { to: '/ureme', etiket: 'Üreme sayfasını aç' },
    kontrol: (v, b) => say(v).olay > b.olay, tamam: 'Üreme kaydı girildi.',
    goster: [
      { s: 'css:.fab', m: 'Sağ alttaki yeşil + düğmesine basın.', yol: '/' },
      { s: 'dugme:Kızgınlık / Tohumlama', m: '"Kızgınlık / Tohumlama"yı seçin.' },
      { s: 'css:.sheet.show .picker', m: 'Listeden ineğe dokunun (üstteki kutuya küpe no yazıp arayabilirsiniz).' },
      { s: 'css:.sheet.show .form', m: 'Kızgınlık mı tohumlama mı, tarihini seçin; suni tohumlamada sperma adını yazın; boğa ile aşımda tosunu listeden seçin (dışarıdan geldiyse "Diğer"), sonra "Kaydet".', tikla: false },
    ]
  },
  {
    id: 'saglik', baslik: 'Aşı ve ilaç', ozet: 'İlaçlı hayvanın sütü bekleme süresi bitene kadar ayrı tutulur; uygulama bunu sizin yerinize hatırlar.',
    adimlar: ['Diğer > Aşı ve ilaç > "Aşı kaydet"e basın.', 'Aşıyı ve hangi hayvanlara yapıldığını seçin (hepsini birden seçebilirsiniz).', 'Tarihi kontrol edip "Kaydet"e basın; bir sonraki aşı zamanı hatırlatılır.', 'İlaç (tedavi) için hayvanın sayfasına girip "Tedavi / ilaç"a basın; süt ve et bekleme süresini yazın.'],
    dene: { to: '/saglik?asi=1', etiket: 'Aşı formunu aç' },
    kontrol: (v, b) => say(v).asi > b.asi || say(v).tedavi > b.tedavi, tamam: 'Sağlık kaydı girildi.',
    goster: [
      { s: 'css:a.navbtn[href="/diger"]', m: 'Alttaki "Diğer"e basın.' },
      { s: 'dugme:Aşı ve ilaç', m: '"Aşı ve ilaç"ı seçin.' },
      { s: 'dugme:Aşı kaydet', m: 'Toplu aşı için "Aşı kaydet"e basın.' },
      { s: 'css:.sheet.show .form', m: 'Aşıyı seçin, aşı yapılan hayvanları işaretleyin.', tikla: false },
      { s: 'css:.sheet.show .form button.primary', m: '"Kaydet"e basın; bir sonraki aşı zamanı hatırlatılır.' },
    ]
  },
  {
    id: 'finans', baslik: 'Kooperatif carisi ve gelir-gider', ozet: 'Süt teslimatı alacak, yem alımı borç olarak kendiliğinden işlenir; ay sonunda karne çıkar.',
    adimlar: ['Finans sayfasında bakiye, aylık karne ve ekstre (tüm hareketler) var.', 'Tahsilat veya ödeme için "Tahsilat / ödeme"ye basın.', '"Gelir-gider" sekmesinde ("Gelir / gider" düğmesiyle) veteriner, elektrik gibi diğer masrafları ve satışları girersiniz.', 'Ay bitince "Ayı kapat" ile o ayın kayıtları kilitlenir.'],
    dene: { to: '/finans', etiket: 'Finans sayfasını aç' },
    roller: ['sahip', 'yonetici'],
    goster: [
      { s: 'css:a.navbtn[href="/finans"]', m: 'Alttaki "Finans"a basın.' },
      { s: 'css:.hero||css:main .card', m: 'Burada kooperatifle hesabınızın son durumu (bakiye) var.', tikla: false },
      { s: 'dugme:Tahsilat / ödeme', m: 'Kooperatiften para aldığınızda veya ödeme yaptığınızda buraya basın.', tikla: false },
      { s: 'dugme:Gelir-gider||dugme:Gelir / gider', m: 'Veteriner, elektrik gibi diğer masrafları ve satışları "Gelir-gider" sekmesinde girersiniz.', tikla: false },
    ]
  },
  {
    id: 'gorev', baslik: 'Hatırlatmalar ve görevler', ozet: 'Bugün ne yapılacağını uygulama söyler; isterseniz personele iş verirsiniz.',
    adimlar: ['Üstteki zil simgesine basın: doğumu yaklaşanlar, gebelik kontrolü, sütten kesme, yem siparişi burada.', 'Bir işe dokununca ilgili hayvan veya sayfa açılır.', 'Görev atama açıksa "Görev ver" ile kişiye veya herkese iş verip "Yapıldı" olarak takip edersiniz.'],
    dene: { to: '/gorevler', etiket: 'Hatırlatmaları aç' },
    goster: [
      { s: 'css:button[aria-label^="Hatırlatmalar"]', m: 'Üstteki zile basın.' },
      { s: 'css:main .card||css:main', m: 'Bugün yapılacak işler burada. Bir işe dokununca ilgili hayvan açılır.', tikla: false },
    ]
  },
  {
    id: 'personel', baslik: 'Personel hesabı', ozet: 'Çalışanlarınız kendi kullanıcı adıyla girer; parayla ilgili ekranları görmez.',
    adimlar: ['Ayarlar sayfasında "Kullanıcılar" kartına gidin.', '"Personel ekle"ye basın; kullanıcı adı ve geçici şifre belirleyin.', 'Kullanıcı adını ve şifreyi çalışanınıza siz verin; ilk girişte kendi şifresini belirler.', 'Kim ne zaman ne yaptı: Diğer > İşlem geçmişi.'],
    dene: { to: '/ayarlar?bolum=kullanicilar', etiket: 'Ayarları aç' },
    roller: ['sahip'],
    goster: [
      { s: 'css:button[aria-label="Ayarlar ve profil"]', m: 'Sağ üstteki kişi simgesine basın.' },
      { s: 'css:.ayar-menu button:nth-of-type(4)', m: '"Kullanıcılar"a dokunun.' },
      { s: 'dugme:Personel ekle', m: '"Kullanıcılar" kartındaki "Personel ekle"ye basın.' },
      { s: 'css:.sheet.show .form', m: 'Kullanıcı adı ve geçici şifre belirleyin; bunları çalışanınıza siz verin.', tikla: false },
    ]
  },
  {
    id: 'analiz', baslik: 'Grafikler, raporlar ve görünüm', ozet: 'Kayıtlar biriktikçe sürünüzü grafiklerle takip edersiniz.',
    adimlar: ['Hayvanlar > Analiz sekmesinde "Grafik ekle / çıkar" ile istediğiniz grafikleri açın.', 'Diğer > Raporlar\'da süt, üreme, sağlık, yem ve kârlılık raporları ve Excel çıktısı var.', 'Ayarlar > Görünüm ve tema\'dan tema ve yazı boyutunu kendinize göre seçin.', 'Takıldığınızda üstteki ? simgesine basın: o sayfanın yardımı açılır.'],
    dene: { to: '/hayvanlar?sekme=analiz', etiket: 'Analiz sekmesini aç' },
    goster: [
      { s: 'css:a.navbtn[href="/hayvanlar"]', m: 'Alttaki "Hayvanlar"a basın.' },
      { s: 'dugme:Analiz', m: '"Analiz" sekmesine basın.' },
      { s: 'dugme:Grafik ekle / çıkar', m: 'İstediğiniz grafikleri buradan açıp kapatırsınız.' },
    ]
  },
];

export const rehberAdimlari = (rol: Rol) => REHBER.filter((a) => !a.roller || a.roller.includes(rol));

/** Tercihte saklanan rehber durumu: "adim:3;0,1,2" (sıradaki adım ve yapılanlar), "bitti", "atlandi" */
export interface RehberDurum { durum: 'yok' | 'aktif' | 'bitti' | 'atlandi'; adim: number; yapilan: string[] }
export function rehberOku(ham: string | undefined): RehberDurum {
  if (!ham) return { durum: 'yok', adim: 0, yapilan: [] };
  if (ham === 'bitti' || ham === 'atlandi') return { durum: ham, adim: 0, yapilan: [] };
  const m = /^adim:(\d+)(?:;(.*))?$/.exec(ham);
  if (!m) return { durum: 'yok', adim: 0, yapilan: [] };
  return { durum: 'aktif', adim: Number(m[1]), yapilan: (m[2] ?? '').split(',').filter(Boolean) };
}
export const rehberYazim = (adim: number, yapilan: string[]) => `adim:${adim};${[...new Set(yapilan)].join(',')}`;

/** Yardım konuları: sayfa yoluna bağlı; üstteki ? simgesi o sayfanınkini açar */
export interface YardimKonu { id: string; yol: string; baslik: string; ozet: string; nasil: { soru: string; adimlar: string[] }[] }
export const YARDIM: YardimKonu[] = [
  { id: 'panel', yol: '/', baslik: 'Ana panel', ozet: 'Bakiye, süt, hava durumu, grafikler ve günün işleri.', nasil: [
    { soru: 'Panelin düzenini nasıl değiştiririm?', adimlar: ['Panelin sağ üstündeki "Paneli düzenle"ye basın.', 'Kartları ▲ ▼ ile sıralayın (bilgisayarda sürükleyebilir, sola/sağa da taşıyabilirsiniz); istemediğiniz kartı ✕ ile kaldırın.', 'En alttaki "Kart ekle" listesinden istediğiniz kartı (ör. Hava durumu, Hızlı işlem düğmeleri) ekleyin; karşılamanın hemen altına gelir.', '"Kaydet"e basın. Telefon ve bilgisayar düzeni ayrı saklanır.'] },
    { soru: 'Hava kartının ve fiyat kutularının görünümünü nasıl değiştiririm?', adimlar: ['Hava kartının sağ üst köşesindeki oklu simgeye basın; kart büyür veya küçülür.', 'Fiyat kutuları için "Güncel rakamlar"ın köşesindeki palet simgesine basıp beğendiğiniz görünümü seçin.', 'Seçim size özeldir, işletmedeki diğer kişilerin ekranı değişmez.'] },
    { soru: 'Yem grafiğini nasıl görürüm?', adimlar: ['Süt grafiğini parmağınızla sola kaydırın veya altındaki oka basın.', 'Aylık (haftalık alım) veya Yıllık (12 ay) seçin.'] },
    { soru: 'Bir litre süt bana kaça mal oluyor?', adimlar: ['Ana paneldeki "Bir litre sütün maliyeti" kartına bakın; ayrıntısı Diğer > Süt maliyeti sayfasındadır (yalnız sahip ve yönetici görür).', 'Hesap için ineklerin rasyonu, yem fiyatı ve günlük süt yazılmış olmalıdır. İşçilik ve elektriği Finans sayfasına gider olarak yazarsanız onlar da katılır.', 'Hayvan alımı ve kendi emeğiniz maliyete katılmaz. Eksik bir bilgi varsa sayfada yazar.'] },
    { soru: 'Önümüzdeki aylarda kaç doğum var, süt ne olur?', adimlar: ['Diğer > Önümüzdeki 3 ay sayfasını açın.', 'Beklenen doğumlar, kuruya çıkacak inekler, yaklaşık süt ve bitecek yemler burada görünür. Süt miktarı tahmindir.'] },
  ] },
  { id: 'sut', yol: '/sut', baslik: 'Süt', ozet: 'Günlük süt, tank ve kooperatife teslimat.', nasil: [
    { soru: 'Günlük sütü nasıl girerim?', adimlar: ['+ düğmesine basıp "Süt gir"i seçin.', 'Sabah ve akşam litreyi, buzağılara ve eve ayrılanı yazın.', '"Kaydet"e basın.'] },
    { soru: 'Tanktaki sütü teslim ettim, ne yapmalıyım?', adimlar: ['Süt sayfasında "Teslim et"e basın.', 'Teslim edilen ve kabul edilen litreyi yazın; tutar kooperatif carisine alacak olarak yazılır.', 'Agrovia\'da kooperatifinize bağlıysanız bu düğme kapalıdır: sütü kooperatifin toplayıcısı teslim alınca kaydeder, karnenize kendiliğinden yazılır.'] },
    { soru: 'Yanlış girdiğim sütü nasıl düzeltirim veya silerim?', adimlar: ['Süt sayfasında "Günlük kayıtlar" listesinde o güne dokunun.', 'Düzeltmek için rakamı değiştirip "Kaydet"e basın.', 'Silmek için tarihin altındaki "Bu kaydı sil"e basıp onaylayın. Yalnız işletme sahibi ve yönetici silebilir.', 'Süt teslim edildiyse önce teslimatı iptal edin. Kapatılmış ayın kaydı silinemez.'] },
    { soru: 'İnek inek süt nasıl girilir?', adimlar: ['Ayarlar > Gelişmiş ayarlar > Süt takibi: "Hayvan bazlı"yı seçin (yalnız sahip/yönetici).', 'Süt ekle formunda inekler sağım sırasıyla listelenir; her birinin litresini yazın.'] },
  ] },
  { id: 'hayvanlar', yol: '/hayvanlar', baslik: 'Hayvanlar', ozet: 'Hayvan listesi, ayrıntı, üreme durumu ve analiz grafikleri.', nasil: [
    { soru: 'Yeni hayvan nasıl eklenir?', adimlar: ['"Hayvan ekle"ye basın.', 'Küpe no, doğum tarihi, cinsiyet ve ırkı girin; "Kaydet"e basın.'] },
    { soru: 'Hayvanı nasıl bulurum?', adimlar: ['Üstteki büyüteçle küpe no veya isim yazın.', 'Ya da Hayvanlar sayfasında hızlı filtreleri (Sağmal, Gebe, Boş…) kullanın.'] },
    { soru: 'Satılan, kesilen veya ölen hayvan', adimlar: ['Hayvanın sayfasında "Sürüden çıkar"a basın, nedenini ve tarihini seçin.', 'Hayvan Arşiv sekmesine geçer; kayıtları silinmez. Yanlışlıkla çıkardıysanız Arşiv\'den geri alabilirsiniz.'] },
    { soru: 'Grafikleri nasıl eklerim?', adimlar: ['Hayvanlar > Analiz sekmesine geçin.', '"Grafik ekle / çıkar"a basın, istediğiniz grafikleri açın, oklarla sıralayın.', 'Seçim yalnız sizin içindir.'] },
    { soru: 'Veterinere hayvanın bilgilerini nasıl gönderirim?', adimlar: ['Hayvanın sayfasında "Veterinere gönder"e basın, isterseniz şikâyetini yazın.', '"PDF olarak gönder" ile WhatsApp\'ı seçin. Aşı, tedavi, gebelik ve süt bilgisi gider; para bilgisi gitmez.'] },
    { soru: 'Az kazandıran inekleri nerede görürüm?', adimlar: ['Diğer > Az kazandıran inekler sayfasını açın (yalnız sahip ve yönetici görür).', 'Sütü az, uzun süredir boş veya masrafı gelirini geçen inekler nedenleriyle listelenir. Karar sizindir; liste yalnız rakamları gösterir.'] },
  ] },
  { id: 'ureme', yol: '/ureme', baslik: 'Üreme ve doğum', ozet: 'Kızgınlık, tohumlama, gebelik kontrolü, doğum ve sütten kesme.', nasil: [
    { soru: 'Tohumlamayı nasıl girerim?', adimlar: ['+ düğmesi > "Kızgınlık / Tohumlama", ineği seçin.', 'Tohumlamayı seçip tarihini girin. Suni tohumlamada sperma adını yazın; boğa ile aşımda işletmedeki tosunu listeden seçin, dışarıdan gelen boğa için "Diğer"i seçip adını yazın. Kaydedin.'] },
    { soru: 'Gebelik kontrolü sonucunu nasıl girerim?', adimlar: ['İneğin sayfasında "Üreme kaydı" > "Gebelik kontrolü".', 'Sonucu (gebe / boş) seçin. Gebe ise doğum ve kuruya çıkarma tarihleri hesaplanır.'] },
    { soru: 'Doğumu nasıl kaydederim?', adimlar: ['+ düğmesi > "Doğum", ineği seçin.', 'Buzağının cinsiyetini ve küpe no\'sunu girin (ikiz veya ölü doğum da seçilebilir).'] },
    { soru: 'Süreleri (gebelik, kuruya çıkarma…) değiştirebilir miyim?', adimlar: ['Ayarlar > Süt tankı ve üreme süreleri > "Düzenle" (sahip/yönetici).'] },
  ] },
  { id: 'saglik', yol: '/saglik', baslik: 'Aşı ve ilaç', ozet: 'Aşı takvimi, tedaviler ve süt/et bekleme süreleri.', nasil: [
    { soru: 'Toplu aşı nasıl girilir?', adimlar: ['Aşı ve ilaç sayfasında "Aşı kaydet"e basın, aşıyı seçin.', 'Aşı yapılan hayvanları işaretleyip "Kaydet"e basın.'] },
    { soru: 'İlaçlı süt nasıl takip edilir?', adimlar: ['Hayvanın sayfasında "Tedavi / ilaç"a basıp süt bekleme gününü yazın.', 'Bekleme bitene kadar hayvanın üstünde "İlaçlı" yazar; süt girişinde bu inekler ayrı gösterilir.'] },
  ] },
  { id: 'yem', yol: '/yem', baslik: 'Yem ve rasyon', ozet: 'Yem stoğu, alım, sayım, rasyon ve maliyet.', nasil: [
    { soru: 'Yem alımını nasıl girerim?', adimlar: ['"Yem alımı"na basın, yemi ve nereden aldığınızı seçin.', 'Torba (veya balya, kg) sayısını ve fiyatını yazın.'] },
    { soru: 'Depoda kalan yemi nasıl düzeltirim?', adimlar: ['Yemin satırına dokunun, "Stok say"a basın.', 'Depoda gerçekte kalanı yazın, farkın nedenini seçin.'] },
    { soru: 'Rasyonu nasıl değiştiririm?', adimlar: ['Rasyon kartında gruba (ör. Sağmal İnek) dokunun.', 'Her yemden baş başına günlük kg\'ı yazın; günlük tüketim buna göre stoktan düşer.'] },
    { soru: 'Rasyon maliyeti nereden hesaplanıyor?', adimlar: ['Her yemin kg fiyatı son alımınızdan gelir; alım yoksa fiyat listesinden.', 'Hiç alımı ve fiyatı olmayan yemin maliyeti 0 sayılır.'] },
  ] },
  { id: 'finans', yol: '/finans', baslik: 'Finans ve kooperatif', ozet: 'Cari bakiye, aylık karne, ekstre ve gelir-gider.', nasil: [
    { soru: 'Kooperatiften aldığım parayı nasıl girerim?', adimlar: ['Finans > "Tahsilat / ödeme"ye basın.', 'Tutarı ve tarihi yazın; bakiye güncellenir.'] },
    { soru: 'Diğer masrafları nereye yazarım?', adimlar: ['Finans > "Gelir / gider" görünümüne geçin.', 'Ekle düğmesiyle türünü (veteriner, elektrik, işçilik…) ve tutarı girin; isterseniz hayvana bağlayın.'] },
    { soru: 'Ayı nasıl kapatırım?', adimlar: ['Karnede ay sonu kontrolünü yapın, "Ayı kapat"a basın.', 'Kapanan aya yeni kayıt giremez; gerekirse ayı tekrar açabilirsiniz (sahip).'] },
  ] },
  { id: 'gorevler', yol: '/gorevler', baslik: 'Görevler ve hatırlatmalar', ozet: 'Otomatik hatırlatmalar ve personele verilen işler.', nasil: [
    { soru: 'Hatırlatmalar nereden geliyor?', adimlar: ['Üreme, sağlık ve yem kayıtlarından kendiliğinden çıkar (ör. doğuma 10 gün kaldı, yem 5 gün yetecek).', 'İşi yapınca ilgili kaydı girin; hatırlatma kendiliğinden kalkar.'] },
    { soru: 'Bir ineğin sütü düşünce haber verir mi?', adimlar: ['Evet; bunun için Ayarlar\'da "Hayvan bazlı takip" açık olmalı ve ineklerin sütü tek tek girilmeli.', 'İneğin son sütü kendi olağan sütünden en az %20 ve 2 litre düşükse "Sütü düştü" uyarısı çıkar. Bunun için her gün ölçülüyorsa en az 3, haftada bir ölçülüyorsa en az 2 eski ölçüm gerekir.', 'İneğin memesine, iştahına, ateşine ve ayaklarına bakın; belirti varsa veterineri arayın. Süt düzelince uyarı kendiliğinden kalkar.'] },
    { soru: 'Personele nasıl iş veririm?', adimlar: ['Görevler > "Görev ver"e basın.', 'İşi yazın, kişiyi veya "Herkes"i seçin, tarih verin. Personel "Yapıldı" deyince size görünür.'] },
    { soru: 'Haftalık özet nasıl gelir?', adimlar: ['Ayarlar > Telefona bildirim açıksa pazartesi sabahı 07:30\'da geçen haftanın sütü ve bu haftanın doğumları bildirime eklenir (yalnız sahip ve yönetici).', 'Geçen haftada 5 günden az süt yazıldıysa toplam söylenmez.'] },
  ] },
  { id: 'rapor', yol: '/rapor', baslik: 'Raporlar', ozet: 'Süt, hayvan, üreme, buzağı, besi, sağlık, cari, nakit akışı, yem ve kârlılık raporları.', nasil: [
    { soru: 'Raporu nasıl alırım?', adimlar: ['Rapor türünü ve tarih aralığını seçin.', '"Excel" veya "CSV" ile dosyayı indirin.'] },
    { soru: 'Buzağı kayıplarını nerede görürüm?', adimlar: ['Diğer > Raporlar > Buzağı\'yı seçin, tarih aralığını belirleyin.', 'Kayıp oranı, ölüm nedenleri, sütten kesme yaşı ve küpesi eksik buzağılar burada görünür.'] },
    { soru: 'Elime geçen parayı nerede görürüm?', adimlar: ['Diğer > Raporlar > Nakit akışı\'nı seçin, tarih aralığını belirleyin (yalnız sahip ve yönetici görür).', 'Giren, çıkan ve elde kalan para ile kârın neden farklı olduğu burada yazar.', 'Kooperatiften aldığınız para Finans sayfasına "Tahsilat" olarak girilmelidir; girilmezse rapor eksik kalır.'] },
    { soru: 'Besideki hayvanların kilo artışını nerede görürüm?', adimlar: ['Önce Ayarlar > Gelişmiş ayarlar\'dan "Besi takibi"ni açın ve hayvanları Besi sayfasından en az iki kez kantarla tartın.', 'Diğer > Raporlar > Besi\'yi seçin, tarih aralığını belirleyin.', 'Günlük artış, geride kalan hayvanlar ve tartısı eksik olanlar burada görünür; 1 kg artışın yem maliyetini yalnız sahip ve yönetici görür.'] },
  ] },
  { id: 'ayarlar', yol: '/ayarlar', baslik: 'Ayarlar', ozet: 'İşletme bilgileri, tema, kullanıcılar ve gelişmiş ayarlar.', nasil: [
    { soru: 'Personel nasıl eklenir?', adimlar: ['Ayarlar > Kullanıcılar > "Personel ekle" (yalnız sahip).', 'Kullanıcı adı ve geçici şifreyi çalışanınıza verin.'] },
    { soru: 'Başlangıç rehberini tekrar nasıl açarım?', adimlar: ['Ayarlar > Yardım ve rehber > "Rehberi baştan başlat".', 'Rehberde "Tüm adımlar" ile istediğiniz adıma atlayabilirsiniz.'] },
    { soru: 'Yazılar küçük geliyor', adimlar: ['Ayarlar > Yazı boyutu ve görünüm: "Büyük" veya "Çok büyük".'] },
    { soru: 'Basit görünüm nasıl açılır ve kapatılır?', adimlar: ['Diğer > Ayarlar\'ın en üstündeki "Basit görünüme geç" düğmesine basın.', 'Ana sayfada dört büyük düğme kalır: Süt yaz, Bugün ne var?, Hayvanlarım, Param. Altında "Yardım iste" durur.', 'Kapatmak için basit ana sayfanın en altındaki "Görünümü değiştir"e basıp "Ayrıntılı"yı seçin.', 'Seçim yalnız sizin hesabınız içindir; kayıtlarınız iki görünümde de aynıdır.'] },
  ] },
];

export const yardimKonusu = (yol: string) => YARDIM.find((k) => (k.yol === '/' ? yol === '/' : yol === k.yol || yol.startsWith(k.yol + '/')));

/** Sözlük (Bölüm 4.12) */
export const SOZLUK: [string, string][] = [
  ['Buzağı', '0–6 aylık yavru.'],
  ['Buzağılama aralığı', 'Bir ineğin iki doğumu arasındaki gün sayısı. İdeali 365–400 gün.'],
  ['Cari bakiye', 'Kooperatifle aranızdaki hesabın son durumu: artıysa kooperatiften alacaklısınız, eksiyse borçlusunuz.'],
  ['Dana', '6–12 aylık genç hayvan.'],
  ['Dinlenme', 'Doğumdan sonra ineğin tekrar tohumlanmadan önce beklediği süre (genelde 60 gün).'],
  ['Düve', 'Henüz doğurmamış dişi sığır (12 aydan büyük).'],
  ['Gebelik kontrolü', 'Tohumlamadan yaklaşık 40 gün sonra veterinerin ineğin gebe olup olmadığına bakması.'],
  ['Gebelik oranı', 'Üreme çağındaki inek ve düvelerin yüzde kaçının gebe olduğu.'],
  ['İlaçlı süt / bekleme süresi', 'İlaç verilen hayvanın sütünün veya etinin satılamayacağı gün sayısı. Süre bitene kadar süt ayrı tutulur.'],
  ['Kaba yem', 'Saman, silaj, kuru ot, yonca gibi lifli yemler.'],
  ['Karne', 'Kooperatifle bir ayın özeti: teslim edilen süt, alınan yem, kesintiler ve devreden bakiye.'],
  ['Kesif yem', 'Süt yemi, besi yemi, buzağı yemi gibi enerjisi ve proteini yüksek torbalı yemler.'],
  ['Kızgınlık', 'İneğin tohumlanmaya hazır olduğu dönem; yaklaşık 21 günde bir tekrarlar.'],
  ['Kuruya çıkarma', 'Doğumdan yaklaşık 60 gün önce ineğin sağımının kesilmesi; inek doğuma dinlenerek girer.'],
  ['Laktasyon', 'İneğin doğumdan sonra süt verdiği dönem (yaklaşık 305 gün). Süt önce artar, 40–60. günde en yükseğe çıkar, sonra yavaşça azalır.'],
  ['Mahsup', 'Kooperatifin alacağınızı borcunuzdan düşmesi (ör. süt parasından yem borcunun kesilmesi).'],
  ['Rasyon', 'Bir hayvan grubuna günde verilen yemlerin listesi ve miktarı (kg / baş / gün).'],
  ['Sağmal', 'Şu an sağılan, süt veren inek.'],
  ['Sorunlu inek', 'Üst üste birkaç tohumlamada gebe kalmayan inek; veterinere gösterilmesi önerilir.'],
  ['Sütten kesme', 'Buzağının süt içmeyi bırakıp yalnız yemle beslenmeye geçmesi (genelde 56. gün).'],
  ['Tohumlama', 'İneğin suni tohumlama veya boğa ile gebe bırakılması.'],
  ['Tosun', '12 aydan büyük erkek sığır.'],
];
