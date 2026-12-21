/**
 * Bilgi bankası (Sürüm 3.48): süt sığırcılığında sık gereken pratik bilgiler.
 * Genel bilgidir; veteriner muayenesinin ve resmi aşı programının yerini tutmaz.
 * Uygulamadaki varsayılan süreler (21 gün döngü, 40. gün kontrol, 283 gün gebelik, 60 gün kuru dönem, 56 gün sütten kesme) ile tutarlıdır.
 */
import { BESIN_TABLO, HEDEF } from '../domain/besin';
import { ORNEK_RASYON, ornekBesin } from '../domain/ornekRasyon';

export type BilgiKat = 'ureme' | 'buzagi' | 'saglik' | 'sut' | 'yem' | 'genel';
/** Kategori fotoğrafları (public/foto/bb-*.webp; Pexels Lisansı, kaynaklar public/foto/KAYNAKLAR.md; Sürüm 3.68) */
export const BILGI_FOTO: Record<BilgiKat, string> = { ureme: 'bb-ureme', buzagi: 'bb-buzagi', saglik: 'bb-saglik', sut: 'bb-sut', yem: 'bb-yem', genel: 'bb-genel' };
export const BILGI_KAT: { id: BilgiKat; ad: string }[] = [
  { id: 'ureme', ad: 'Üreme ve doğum' },
  { id: 'buzagi', ad: 'Buzağı' },
  { id: 'saglik', ad: 'Sağlık' },
  { id: 'sut', ad: 'Süt ve sağım' },
  { id: 'yem', ad: 'Yem ve besleme' },
  { id: 'genel', ad: 'Ahır ve genel' },
];

export interface BilgiMakale {
  id: string; kat: BilgiKat; baslik: string; ozet: string;
  bolumler: { baslik: string; maddeler: string[]; uyari?: boolean; /** isteğe bağlı tablo (Sürüm 3.68) */ tablo?: { basliklar: string[]; satirlar: string[][] } }[];
  /** aramada da bulunsun diye eş anlamlı kelimeler */
  etiket: string[];
  /** ilgili uygulama sayfası */
  sayfa?: { to: string; ad: string };
}

export const BILGI: BilgiMakale[] = [
  // ---------- Üreme ve doğum ----------
  {
    id: 'kizginlik', kat: 'ureme', baslik: 'Kızgınlık belirtileri ve tohumlama zamanı',
    ozet: 'Kızgınlığı kaçırmak bir döngüyü, yani yaklaşık 21 günlük süt ve buzağı kaybını demektir.',
    etiket: ['kızgın', 'östrus', 'tohum', 'aşım', 'boğa', 'döngü', 'akıntı', 'atlama'],
    sayfa: { to: '/ureme', ad: 'Üreme ve doğum' },
    bolumler: [
      { baslik: 'Belirtiler', maddeler: [
        'En kesin belirti: başka bir hayvan üzerine atladığında kaçmadan durması.',
        'Başka hayvanların üzerine atlama, huzursuzluk, sık böğürme.',
        'Dişilik organında (vulva) şişme, kızarıklık; berrak, ipeksi, uzayan akıntı.',
        'Süt veriminde ve iştahta kısa süreli düşüş.',
      ] },
      { baslik: 'Süre ve döngü', maddeler: [
        'Kızgınlık yaklaşık 12–18 saat sürer; çoğu gece ve sabaha karşı başlar.',
        'Tutmazsa 18–24 gün sonra (ortalama 21. gün) tekrar kızgınlık gelir. Uygulama bu günleri "izlenecekler" listesinde gösterir.',
        'Kızgınlıktan 1–3 gün sonra görülen kanlı akıntı, kızgınlığın kaçırıldığını gösterir; 18–19 gün sonra dikkatle izleyin.',
      ] },
      { baslik: 'Ne zaman tohumlanır?', maddeler: [
        'Sabah–akşam kuralı: sabah kızgın görülen inek akşam, akşam görülen ertesi sabah tohumlanır.',
        'Günde en az 2–3 kez, her seferinde 20–30 dakika hayvanları izleyin (sağım ve yemleme dışında).',
        'Doğumdan sonra rahmin toparlanması için yaklaşık 60 gün beklenir (Ayarlar > Üreme süreleri).',
        'Düveler, yaşına ek olarak yetişkin ağırlığının yaklaşık %55–60\'ına ulaşınca (genelde 15 ay civarı) tohumlanır.',
      ] },
    ],
  },
  {
    id: 'gebelik', kat: 'ureme', baslik: 'Gebelik kontrolü ve gebelik süresi',
    ozet: 'Gebeliği erken öğrenmek, boş kalan ineği hemen yeniden tohumlamayı sağlar.',
    etiket: ['gebe', 'boş', 'muayene', 'ultrason', '283', 'doğum tarihi'],
    sayfa: { to: '/ureme', ad: 'Üreme ve doğum' },
    bolumler: [
      { baslik: 'Kontrol', maddeler: [
        'Veteriner, tohumlamadan yaklaşık 30–45 gün sonra elle (rektal) veya ultrasonla gebeliği anlayabilir. Uygulama 40. günde hatırlatır.',
        '21. günde kızgınlık göstermemesi iyi bir işarettir ama kesin değildir; kontrolü yine yaptırın.',
        'Gebe değilse kaydı "Gebe değil" olarak girin; uygulama hayvanı yeniden izleme listesine alır.',
      ] },
      { baslik: 'Süre', maddeler: [
        'Sığırda gebelik ortalama 283 gündür (ırka ve buzağının cinsiyetine göre birkaç gün oynar).',
        'Uygulama doğum tarihini tohumlama tarihinden hesaplar ve doğumdan 60 gün önce kuruya çıkarmayı hatırlatır.',
        'Hedef her inekten yılda bir buzağıdır (iki doğum arası yaklaşık 12–13 ay).',
      ] },
    ],
  },
  {
    id: 'tutmayan', kat: 'ureme', baslik: 'Tohumlaması tutmayan inek',
    ozet: 'Üç ve daha fazla tohumlamada gebe kalmayan inek "sorunlu" sayılır; nedeni bulunmadan tekrar tohumlamak masrafı artırır.',
    etiket: ['sorunlu', 'tutmuyor', 'gebe kalmıyor', 'kısırlık', 'repeat'],
    sayfa: { to: '/ureme', ad: 'Üreme ve doğum' },
    bolumler: [
      { baslik: 'Sık nedenler', maddeler: [
        'Tohumlamanın erken veya geç yapılması (kızgınlığın geç fark edilmesi).',
        'Rahim enfeksiyonu, özellikle zor doğum veya eşin geç düşmesinden sonra.',
        'Doğumdan sonra hızlı kilo kaybı, enerji açığı; mineral ve vitamin eksikliği.',
        'Çok zayıf veya çok yağlı olmak; sıcak stresi.',
      ] },
      { baslik: 'Ne yapmalı?', maddeler: [
        'Veterinere rahim ve yumurtalık muayenesi yaptırın.',
        'Kızgınlık izlemeyi sıklaştırın; tohumlama saatini sabah–akşam kuralına göre ayarlayın.',
        'Rasyonu ve mineral takviyesini gözden geçirin; vücut kondisyonuna bakın.',
      ] },
    ],
  },
  {
    id: 'kuruya', kat: 'ureme', baslik: 'Kuruya çıkarma ve kuru dönem',
    ozet: 'Meme dokusu doğumdan önce dinlenip yenilenir; kuru dönemi iyi geçen inek bir sonraki laktasyonda daha çok süt verir.',
    etiket: ['kuru', 'kuruya ayırma', 'meme', 'tıkaç', 'geçiş dönemi'],
    sayfa: { to: '/ureme', ad: 'Üreme ve doğum' },
    bolumler: [
      { baslik: 'Zamanı', maddeler: [
        'Beklenen doğumdan yaklaşık 60 gün önce (en az 45 gün) sağım kesilir.',
        'Uygulama gebe ineklerde kuruya çıkarma tarihini hatırlatır.',
      ] },
      { baslik: 'Nasıl?', maddeler: [
        'Kuru dönem meme tedavisi ve meme ucu tıkacı için veterinerinize danışın.',
        'Kuruya çıkmadan birkaç gün önce kesif yemi azaltmak süt üretimini düşürür.',
        'İlk günlerde memeyi şişlik, sıcaklık ve ağrı için kontrol edin.',
      ] },
      { baslik: 'Kuru dönemde besleme', maddeler: [
        'İnek aşırı yağlanmamalıdır; yağlı inekte doğum sonrası sorunlar artar.',
        'Doğumdan 2–3 hafta önce geçiş rasyonuna başlanır; işkembe doğum sonrası yeme alışır.',
      ] },
    ],
  },
  {
    id: 'dogum', kat: 'ureme', baslik: 'Doğum belirtileri ve doğumda yapılacaklar',
    ozet: 'Doğumların çoğu yardımsız olur; asıl önemli olan, ne zaman yardım gerektiğini bilmektir.',
    etiket: ['doğum', 'buzağılama', 'su kesesi', 'eş', 'son', 'güç doğum', 'ters gelme'],
    sayfa: { to: '/ureme', ad: 'Üreme ve doğum' },
    bolumler: [
      { baslik: 'Yaklaşan doğumun belirtileri', maddeler: [
        'Memenin dolması ve meme uçlarının gerilmesi.',
        'Kuyruk sokumu iki yanındaki bağların gevşeyip çökmesi.',
        'Vulvanın şişmesi, sümüksü akıntı; huzursuzluk, sürüden ayrılma.',
      ] },
      { baslik: 'Doğum sırasında', maddeler: [
        'Temiz, kuru, altlığı bol bir doğum bölmesi hazırlayın.',
        'Su kesesi göründükten sonra buzağı genellikle 30 dakika ile 2 saat içinde doğar (düvede daha uzun sürebilir).',
        'Normal geliş: önce iki ön ayak (tabanları aşağı), üstlerinde baş.',
        'Müdahale gerekirse eller ve aletler temiz olmalı; zorla ve hızlı çekilmez.',
      ] },
      { baslik: 'Hemen veteriner çağırın', uyari: true, maddeler: [
        'Güçlü ıkınmaya rağmen 30–60 dakikada ilerleme yoksa.',
        'Yalnız baş, yalnız bir ayak, kuyruk veya ters geliş görülüyorsa.',
        'Eş (son) 12–24 saatte düşmezse (kendiniz çekmeyin).',
        'Doğumdan sonraki günlerde inek titriyor, sendeliyor, yatıp kalkamıyorsa (süt humması olabilir).',
      ] },
    ],
  },
  // ---------- Buzağı ----------
  {
    id: 'agiz-sutu', kat: 'buzagi', baslik: 'Ağız sütü (kolostrum)',
    ozet: 'Buzağı bağışıklıkla doğmaz; hastalıklara karşı korumayı ilk saatlerde içtiği ağız sütünden alır.',
    etiket: ['kolostrum', 'ilk süt', 'ağız', 'göbek', 'yeni doğan'],
    sayfa: { to: '/ureme', ad: 'Üreme ve doğum' },
    bolumler: [
      { baslik: 'Ne zaman ve ne kadar?', maddeler: [
        'İlk öğün doğumdan sonraki ilk 1–2 saat içinde, en geç 6 saatte verilmelidir.',
        'İlk öğünde yaklaşık 2–4 litre (buzağı ağırlığının yaklaşık %10\'u ilk 12 saatte).',
        'Bağırsağın ağız sütünü emme yeteneği hızla azalır, yaklaşık 24 saatte biter; geç verilen ağız sütü işe yaramaz.',
      ] },
      { baslik: 'İpuçları', maddeler: [
        'Göbek kordonunu doğumdan hemen sonra iyotlu solüsyonla dezenfekte edin.',
        'Fazla ağız sütü dondurulup saklanabilir; ılık suda yavaşça çözülür (kaynatılmaz, mikrodalgada ısıtılmaz).',
        'Buzağı ememiyorsa biberonla veya veterinerin göstereceği şekilde sonda ile verilir.',
      ] },
    ],
  },
  {
    id: 'buzagi-besleme', kat: 'buzagi', baslik: 'Buzağı besleme ve sütten kesme',
    ozet: 'İyi büyüyen buzağı erken yem yer, sağlıklı sütten kesilir ve düve olarak erken tohumlanır.',
    etiket: ['buzağı yemi', 'başlangıç yemi', 'sütten kesme', 'mama', 'biberon'],
    sayfa: { to: '/yem', ad: 'Yem ve rasyon' },
    bolumler: [
      { baslik: 'Süt dönemi', maddeler: [
        'Günde vücut ağırlığının yaklaşık %10–15\'i kadar süt veya süt ikame yemi, en az iki öğüne bölünerek verilir.',
        'Süt her gün aynı saatte ve aynı sıcaklıkta (vücut sıcaklığına yakın) verilir.',
        'Uygulamada buzağılara içirilen sütü günlük süt kaydında ayrıca yazabilirsiniz.',
      ] },
      { baslik: 'Yem ve su', maddeler: [
        'İlk haftadan itibaren buzağı başlangıç yemi ve temiz su önünde bulunsun; işkembe yemle gelişir.',
        'Kaliteli, yumuşak kuru ot az miktarda verilebilir.',
      ] },
      { baslik: 'Sütten kesme', maddeler: [
        'Buzağı günde yaklaşık 1–1,5 kg başlangıç yemini birkaç gün üst üste yiyorsa sütten kesilebilir; bu genellikle 8. hafta civarıdır (uygulamada 56. gün hatırlatılır).',
        'Süt birden değil, 1–2 hafta içinde azaltılarak kesilir.',
      ] },
    ],
  },
  {
    id: 'buzagi-ishal', kat: 'buzagi', baslik: 'Buzağı ishali',
    ozet: 'İlk haftalarda en sık görülen ve en çok kayba yol açan sorundur; buzağıyı çoğunlukla mikrop değil su kaybı öldürür.',
    etiket: ['ishal', 'sürgün', 'elektrolit', 'su kaybı', 'yeni doğan'],
    sayfa: { to: '/saglik', ad: 'Aşı ve ilaç' },
    bolumler: [
      { baslik: 'İlk yapılacaklar', maddeler: [
        'Kaybedilen sıvı ağızdan elektrolit (buzağı için hazırlanmış toz) ile yerine konur; süt öğünlerinin arasında verilir.',
        'Sütün kesilip kesilmeyeceğine veterinerle karar verin; çoğu durumda buzağı enerji için süte devam eder.',
        'Hasta buzağıyı ayırın; kova ve biberonu her kullanımdan sonra yıkayın.',
      ] },
      { baslik: 'Hemen veteriner çağırın', uyari: true, maddeler: [
        'Buzağı ayağa kalkamıyor veya emmiyorsa.',
        'Gözler çukura kaçmış, çekilen deri yavaş düzeliyorsa.',
        'Ağız içi ve bacaklar soğuksa, dışkıda kan varsa.',
      ] },
      { baslik: 'Önlem', maddeler: [
        'Zamanında ve yeterli ağız sütü.',
        'Temiz, kuru, cereyansız bölme; buzağılar arasında mesafe.',
        'Veterinerinizin önerisiyle gebe ineklere doğumdan önce buzağı ishali aşısı.',
      ] },
    ],
  },
  // ---------- Sağlık ----------
  {
    id: 'mastitis', kat: 'saglik', baslik: 'Mastitis (meme iltihabı)',
    ozet: 'Süt sığırcılığında en pahalı hastalıktır: süt kaybı, atılan ilaçlı süt ve düşen süt fiyatı.',
    etiket: ['meme', 'iltihap', 'pıhtı', 'CMT', 'somatik hücre', 'mastit'],
    sayfa: { to: '/saglik', ad: 'Aşı ve ilaç' },
    bolumler: [
      { baslik: 'Belirtiler', maddeler: [
        'Sütte pıhtı, topak, sulanma veya renk değişikliği (ön sağımda görülür).',
        'Meme lobunda şişlik, sıcaklık, sertlik, ağrı.',
        'Ağır durumda ateş, iştahsızlık, halsizlik.',
        'Gizli (belirtisiz) mastitis gözle görülmez: CMT testi ile veya somatik hücre sayısının yükselmesiyle anlaşılır.',
      ] },
      { baslik: 'Önlem', maddeler: [
        'Her sağımda temiz sağım adımlarını uygulayın (bkz. "Temiz sağım adımları").',
        'Sağımdan sonra meme uçlarını daldırma solüsyonuna batırın.',
        'Sağımdan sonra ineklere taze yem verin; meme ucu kapanana kadar (yaklaşık 30 dakika) yatmasınlar.',
        'Altlığı kuru ve temiz tutun; sağım makinesinin bakımını düzenli yaptırın.',
      ] },
      { baslik: 'Tedavi', maddeler: [
        'Tedaviye veteriner karar verir; ilacı yarıda bırakmayın.',
        'İlaçlı sütü tanka katmayın; uygulamada tedavi girildiğinde bekleme süresi bitene kadar uyarı gösterilir.',
      ] },
    ],
  },
  {
    id: 'bekleme', kat: 'saglik', baslik: 'İlaç bekleme (arınma) süresi',
    ozet: 'İlaç verilen hayvanın sütü ve eti, ilaç kalıntısı temizlenene kadar satılamaz.',
    etiket: ['arınma', 'kalıntı', 'antibiyotik', 'ilaçlı süt', 'karantina', 'bekleme'],
    sayfa: { to: '/saglik', ad: 'Aşı ve ilaç' },
    bolumler: [
      { baslik: 'Neden önemli?', maddeler: [
        'Kooperatif ve mandıralar tank sütünde antibiyotik testi yapar; kalıntı çıkarsa bütün tank reddedilebilir ve ceza kesilebilir.',
        'Kalıntılı süt insan sağlığı için de risklidir ve ilaç direncine yol açar.',
      ] },
      { baslik: 'Nasıl uygulanır?', maddeler: [
        'Süt ve et için bekleme süreleri ilacın prospektüsünde ve veteriner reçetesinde yazar; ilaca göre farklıdır.',
        'Süre son ilaç uygulamasından itibaren sayılır.',
        'İlaçlı inek en son sağılır veya ayrı kaba sağılır; bu süt tanka katılmaz.',
        'İlaçlı sütün buzağılara içirilip içirilmeyeceğini veterinerinize sorun.',
        'Uygulamada "Tedavi / ilaç" kaydına süt ve et bekleme gününü yazdığınızda bitiş tarihi kendiliğinden hesaplanır.',
      ] },
    ],
  },
  {
    id: 'asi', kat: 'saglik', baslik: 'Aşılar: genel bilgi',
    ozet: 'Aşı, hastalık çıkmadan önce yapıldığında işe yarar. Takvim bölgeye ve işletmeye göre değişir.',
    etiket: ['aşı', 'şap', 'brusella', 'şarbon', 'LSD', 'nodüler', 'karma aşı', 'IBR', 'BVD', 'enterotoksemi'],
    sayfa: { to: '/saglik', ad: 'Aşı ve ilaç' },
    bolumler: [
      { baslik: 'Sık yapılan aşılar', maddeler: [
        'Şap: resmi aşılama kampanyalarıyla, genellikle yılda iki kez.',
        'Brusella: dişi buzağılara belirli yaşta, resmi program kapsamında yapılır.',
        'Sığır nodüler ekzantemi (LSD), şarbon, yanıkara ve enterotoksemi: bölgenin durumuna göre.',
        'Solunum ve üreme hastalıklarına karşı karma aşılar (IBR, BVD vb.) ile gebe ineklere buzağı ishali aşısı: veteriner önerisiyle.',
      ] },
      { baslik: 'Dikkat', maddeler: [
        'Kesin takvim için ilçe tarım ve orman müdürlüğüne ve veterinerinize danışın.',
        'Aşıyı soğuk zinciri bozmadan saklayın; aşı tarihini ve seri numarasını kaydedin.',
        'Uygulamada "Önerilen aşıları ekle" ile başlangıç listesi kurulur; tekrar aralığı girildiğinde sonraki aşı hatırlatılır.',
      ] },
    ],
  },
  {
    id: 'dogum-sonrasi', kat: 'saglik', baslik: 'Doğum sonrası sorunlar: süt humması ve ketozis',
    ozet: 'Doğumdan sonraki ilk haftalar ineğin en kırılgan dönemidir; erken fark etmek hayat kurtarır.',
    etiket: ['süt humması', 'kalsiyum', 'ketozis', 'aseton', 'yatıp kalkamama', 'eş düşmemesi', 'abomasum'],
    sayfa: { to: '/saglik', ad: 'Aşı ve ilaç' },
    bolumler: [
      { baslik: 'Süt humması (kan kalsiyumu düşüklüğü)', maddeler: [
        'Çoğunlukla yaşlı ve yüksek verimli ineklerde, doğumdan sonraki 1–3 günde görülür.',
        'Belirtiler: titreme, sendeleme, soğuk kulak, başını böğrüne dayayıp yatma, kalkamama.',
        'Acil durumdur; veteriner damardan kalsiyum verir.',
      ], uyari: true },
      { baslik: 'Ketozis (enerji açığı)', maddeler: [
        'Doğumdan sonraki ilk 2–6 haftada görülür.',
        'Belirtiler: kesif yemi bırakma, süt düşüşü, kilo kaybı; bazen nefeste aseton (meyvemsi) koku.',
        'Veteriner tedavi eder; erken fark edilirse kolay düzelir.',
      ] },
      { baslik: 'Önlem', maddeler: [
        'Kuru dönemde aşırı yağlanmayı önleyin, geçiş rasyonu uygulayın.',
        'Doğumdan sonraki ilk 10 gün ineğin iştahını, sütünü ve ateşini her gün izleyin.',
      ] },
    ],
  },
  {
    id: 'topallik', kat: 'saglik', baslik: 'Tırnak bakımı ve topallık',
    ozet: 'Topal inek az yer, az süt verir ve geç gebe kalır.',
    etiket: ['tırnak', 'topal', 'ayak', 'ayak banyosu', 'tırnak kesimi'],
    bolumler: [
      { baslik: 'Önlem', maddeler: [
        'Tırnakları yılda 1–2 kez (örneğin kuruya çıkarken) ehil kişiye kestirin.',
        'Zemin kuru ve temiz olsun; gübre birikmesin.',
        'Gerekirse veterinerin önerdiği solüsyonla ayak banyosu uygulayın.',
      ] },
      { baslik: 'Belirtiler', maddeler: [
        'Sırtını kamburlaştırarak yürüme, bir ayağına basmama, kısa adım.',
        'Tırnak arasında şişlik, kötü koku veya yara.',
        'Erken tedavi edilen topallık daha kısa sürede iyileşir.',
      ] },
    ],
  },
  // ---------- Süt ve sağım ----------
  {
    id: 'sagim', kat: 'sut', baslik: 'Temiz sağım adımları',
    ozet: 'Her sağımda aynı sırayı uygulamak hem mastitisi azaltır hem sütün daha hızlı ve tam sağılmasını sağlar.',
    etiket: ['sağım', 'makine', 'ön sağım', 'daldırma', 'hijyen', 'başlık'],
    sayfa: { to: '/sut', ad: 'Süt' },
    bolumler: [
      { baslik: 'Sıra', maddeler: [
        'Ellerinizi yıkayın, mümkünse eldiven giyin.',
        'Ön sağım: her meme ucundan ilk 2–3 çekimi ayrı bir kaba sağın, pıhtı ve renk değişikliğine bakın.',
        'Meme uçlarını temizleyin (gerekirse ön daldırma), her inek için ayrı temiz havluyla kurulayın.',
        'Sağım başlıklarını ön sağımdan sonra yaklaşık 1–1,5 dakika içinde takın; süt bu sürede iner.',
        'Süt akışı bitince başlıkları çıkarın; boşa sağım meme ucunu zedeler.',
        'Sağımdan sonra meme uçlarını daldırma solüsyonuna batırın.',
      ] },
      { baslik: 'İpuçları', maddeler: [
        'Sağımı her gün aynı saatlerde ve sakin bir ortamda yapın; korkan inek sütünü tam vermez.',
        'Mastitisli ve ilaçlı inekleri en son sağın.',
        'Sağım makinesinin lastik ve ayarlarını düzenli kontrol ettirin.',
      ] },
    ],
  },
  {
    id: 'sut-kalite', kat: 'sut', baslik: 'Süt kalitesi: yağ, protein, somatik hücre, bakteri',
    ozet: 'Kooperatif ve mandıralar süt fiyatını bu değerlere göre belirleyebilir; düşük kalite doğrudan para kaybıdır.',
    etiket: ['kalite', 'yağ', 'protein', 'somatik', 'bakteri', 'soğutma', 'tank', 'prim'],
    sayfa: { to: '/sut', ad: 'Süt' },
    bolumler: [
      { baslik: 'Ne anlama gelir?', maddeler: [
        'Somatik hücre yüksekse: memede (çoğu zaman gizli) mastitis var demektir.',
        'Bakteri sayısı yüksekse: sağım hijyeni, ekipman temizliği veya soğutma yetersizdir.',
        'Süt yağı düşükse: rasyonda kaba yem (lif) az, kesif yem fazla olabilir.',
      ] },
      { baslik: 'İyileştirmek için', maddeler: [
        'Sütü sağımdan sonra en kısa sürede soğutun ve tankta yaklaşık +4 °C\'de tutun.',
        'Tankı ve sağım ekipmanını her kullanımdan sonra yıkayın.',
        'Kooperatifin gönderdiği analiz sonuçlarını takip edin; yükselen somatik hücrede ineklere CMT testi yapın.',
      ] },
    ],
  },
  // ---------- Yem ve besleme ----------
  {
    id: 'rasyon', kat: 'yem', baslik: 'Rasyonun temelleri: kaba ve kesif yem',
    ozet: 'İnek önce işkembesindeki mikropları besler; işkembe sağlıklıysa süt ve sağlık gelir.',
    etiket: ['rasyon', 'kaba yem', 'kesif', 'fabrika yemi', 'saman', 'yonca', 'asidoz', 'su', 'tuz', 'mineral'],
    sayfa: { to: '/yem', ad: 'Yem ve rasyon' },
    bolumler: [
      { baslik: 'Temel kurallar', maddeler: [
        'Kaba yem (kuru ot, yonca, saman, silaj) rasyonun temelidir; kuru madde olarak yaklaşık yarısı kaba yem olmalıdır.',
        'Kesif (fabrika) yemi süt verimine göre verilir; fazlası işkembe asitlenmesine (asidoz), ishale ve topallığa yol açar.',
        'Yem değişikliği birden değil, 7–10 gün içinde yavaş yavaş yapılır.',
        'Tuz ve mineral (yalama taşı veya karışım) eksik edilmez.',
      ] },
      { baslik: 'Su', maddeler: [
        'Sağmal inek günde 60–100 litre ve daha fazla su içer; her litre süt için yaklaşık 3–4 litre su gerekir.',
        'Su temiz, sürekli ve rahat ulaşılır olmalı; yazın tüketim artar.',
      ] },
      { baslik: 'Uygulamada', maddeler: [
        'Yem ve rasyon sayfasında grup grup günlük yemi girersiniz; stok, kalan gün ve maliyet hesaplanır.',
      ] },
    ],
  },
  {
    id: 'silaj', kat: 'yem', baslik: 'Silaj kalitesi ve saklama',
    ozet: 'İyi silaj ucuz ve verimli yemdir; bozuk silaj ise hastalık ve düşük yapma sebebi olabilir.',
    etiket: ['silaj', 'mısır silajı', 'küf', 'koku', 'fermantasyon'],
    sayfa: { to: '/yem', ad: 'Yem ve rasyon' },
    bolumler: [
      { baslik: 'İyi silaj', maddeler: [
        'Hoş, hafif ekşi koku; sarımsı yeşil renk; küf yok.',
      ] },
      { baslik: 'Bozuk silaj', uyari: true, maddeler: [
        'Kokuşmuş, keskin sirke veya tereyağı acılığı gibi koku; koyu kahverengi-siyah renk; küflü veya ısınmış kısımlar.',
        'Küflü silaj hayvana verilmez; küfler zehirli madde (mikotoksin) üretebilir.',
      ] },
      { baslik: 'Saklama', maddeler: [
        'Silaj iyice sıkıştırılıp hava almayacak şekilde örtülür.',
        'Açılan yüzden her gün yeterince (en az bir karış) alın; açık yüz havayla bozulur.',
        'Örtüyü kesilen yüze kadar kapalı tutun.',
      ] },
    ],
  },
  {
    id: 'sicak-stresi', kat: 'yem', baslik: 'Sıcak stresi',
    ozet: 'Sıcak ve nemli havada inek az yer, az süt verir ve kızgınlığı zayıflar.',
    etiket: ['sıcak', 'yaz', 'nem', 'havalandırma', 'gölge', 'serinletme'],
    bolumler: [
      { baslik: 'Belirtiler', maddeler: [
        'Hızlı ve ağız açık soluma, salya, gölge arama, ayakta durma.',
        'Yem tüketiminde ve süt veriminde düşüş; kızgınlığın zor fark edilmesi.',
      ] },
      { baslik: 'Önlem', maddeler: [
        'Gölge, iyi havalandırma; mümkünse fan ve serinletme.',
        'Bol, serin ve temiz su; suluk sayısını artırın.',
        'Yemlemeyi serin saatlere (sabah erken, akşam) kaydırın.',
        'Uygulamadaki hava durumu kartı sıcak günleri önceden gösterir.',
      ] },
    ],
  },
  // ---------- Yem: enerji ve kuru madde (Sürüm 3.68) ----------
  {
    id: 'enerji-kuru-madde', kat: 'yem', baslik: 'Kuru madde, enerji ve protein nedir?',
    ozet: 'İnek yemin suyundan değil kuru maddesinden beslenir. Rasyonu kg ile değil kuru madde, enerji ve proteinle değerlendirmek gerekir.',
    etiket: ['kuru madde', 'KM', 'enerji', 'NEL', 'MJ', 'megajul', 'metabolik enerji', 'ME', 'kcal', 'ham protein', 'HP', 'besin değeri', 'etiket', 'NDF', 'lif', 'kalsiyum', 'fosfor', 'mermer tozu', 'dikalsiyum fosfat', 'DCP', 'mineral'],
    sayfa: { to: '/yem', ad: 'Yem ve rasyon' },
    bolumler: [
      { baslik: 'Kuru madde (KM)', maddeler: [
        'Yemden suyu çıkarınca kalan kısımdır. 10 kg mısır silajında yaklaşık 3,2 kg, 10 kg samanda yaklaşık 9 kg kuru madde vardır.',
        'İneğin işkembesi ancak belli miktarda kuru madde alabilir: sağmal inek günde canlı ağırlığının yaklaşık %3–3,5\'i (600 kg inekte 18–22 kg).',
        'Bu yüzden sulu yem (silaj, yaş posa) çok verilse de inek doymuş görünür ama yeterince beslenmemiş olabilir.',
      ] },
      { baslik: 'Enerji (NEL, MJ)', maddeler: [
        'Süt ineğinde enerji "net enerji laktasyon" (NEL) ile ölçülür; birimi megajuldür (MJ). Uygulama 1 kg kuru maddedeki enerjiyi gösterir (MJ/kg KM).',
        '600 kg bir inek yalnız yaşamak için günde yaklaşık 37 MJ ister; her 1 kg süt (%4 yağlı) için yaklaşık 3,2 MJ daha gerekir. 25 kg süt veren inek: 37 + 25 × 3,2 ≈ 117 MJ.',
        'Yem torbalarında genellikle "metabolik enerji (ME) kcal/kg" yazar. Uygulama bunu yaklaşık olarak NEL\'e çevirir (NEL ≈ 0,6 × ME).',
        'Enerji, sütün en çok yetmeyen besinidir; enerji açığı süt düşüşüne, zayıflamaya ve gebe kalmamaya yol açar.',
      ] },
      { baslik: 'Ham protein (HP)', maddeler: [
        'Kas, süt ve buzağı gelişimi için gereklidir. Etiketteki "%19 HP", yemin (yem hâlinde) %19\'unun ham protein olduğunu gösterir.',
        'Sağmal inek rasyonunda kuru maddenin %15–17,5\'i ham protein olmalıdır. Fazlası boşa gider, pahalıdır ve gebe kalmayı zorlaştırabilir.',
      ] },
      { baslik: 'Lif (NDF)', maddeler: [
        'NDF yemin lifidir; işkembenin çalışması, geviş getirme ve süt yağı için gereklidir. Samanda yaklaşık %78, mısır silajı ve yoncada %45, arpada %20 civarındadır (kuru maddede).',
        'Sağmal inek rasyonunda kuru maddenin yaklaşık %28–42\'si NDF olmalıdır. Az olursa işkembe asitlenir, süt yağı düşer; çok olursa inek doyar ama yeterince yiyemez.',
        'Uygulama rasyon önerisinde lifi bu aralıkta tutar; yem kartına analizdeki NDF\'yi girebilirsiniz.',
      ] },
      { baslik: 'Kalsiyum ve fosfor', maddeler: [
        'Kemik, süt ve doğurganlık için gereklidir. Sağmal inek rasyonunda kuru maddenin %0,6–1\'i kalsiyum, %0,32–0,45\'i fosfor olmalı; kalsiyum fosforun yaklaşık 1,5–2 katı olması iyidir (1,2–4 kat arası sorun sayılmaz).',
        'Yonca kalsiyumca zengin, arpa, kepek ve küspeler fosforca zengindir. Eksik kalırsa uygulama baş başına günde kaç gram mermer tozu (kireç taşı, ~%38 kalsiyum) ve dikalsiyum fosfat (DCP, ~%18 fosfor) ekleneceğini söyler.',
        'Kuru dönemde fazla kalsiyum doğumdan sonra süt hummasına yol açabilir; kuru inekte yoncayı ve kalsiyumlu minerali sınırlayın.',
        'Mineral karışım kullanıyorsanız etiketteki kalsiyum ve fosforu yem kartına girin; girilmezse hesaba katılmaz.',
      ] },
      { baslik: 'Uygulamada', maddeler: [
        'Yem ve rasyon sayfasında her grubun rasyonunun altında kuru madde, enerji ve protein görünür; yeşil önerilen aralıkta, turuncu dışında demektir.',
        '"Enerji, kuru madde ve protein hesabı" düğmesi grup grup ayrıntıyı, önerileri ve sağmal inekte "bu rasyon kaç litre süte yeter" tahminini gösterir.',
        'Yem kartında (Yem bilgilerini düzenle) torba etiketindeki değerleri girerseniz hesap daha doğru olur; boşsa tablo değerleri kullanılır.',
      ] },
      { baslik: 'Dikkat', uyari: true, maddeler: [
        'Tablo değerleri ortalamadır; özellikle kaba yemin (silaj, kuru ot) kalitesi çok değişir. Kesin rasyon için yem analizi yaptırın ve zooteknist veya veterinere danışın.',
      ] },
    ],
  },
  {
    id: 'gunluk-ihtiyac', kat: 'yem', baslik: 'Grup grup günlük ihtiyaç ve öğün önerisi',
    ozet: 'Sağmal inek, kuru inek, düve, besi ve buzağının günlük kuru madde, enerji ve protein ihtiyacı; kaç öğün ve nasıl yemlenmeli.',
    etiket: ['ihtiyaç', 'öğün', 'yemleme', 'kaç kg yem', 'günlük yem', 'tavsiye', 'norm', 'besi', 'düve', 'kuru dönem'],
    sayfa: { to: '/yem', ad: 'Yem ve rasyon' },
    bolumler: [
      { baslik: 'Tavsiye edilen değerler (baş başına, günlük)', maddeler: [
        'KM: kuru madde. Enerji: MJ NEL / kg kuru madde. Protein ve kaba yem payı kuru maddeye göredir.',
      ], tablo: { basliklar: ['Grup', 'Kuru madde', 'Enerji', 'Ham protein', 'Kaba yem payı'],
        satirlar: (Object.keys(HEDEF) as (keyof typeof HEDEF)[]).map((g) => { const h = HEDEF[g]; const n = (x: number) => x.toLocaleString('tr-TR');
          return [g, `${n(h.km[0])}–${n(h.km[1])} kg`, `${n(h.nel[0])}–${n(h.nel[1])} MJ`, `%${n(h.hp[0])}–${n(h.hp[1])}`, `%${n(h.kaba[0])}–${n(h.kaba[1])}`]; }) } },
      { baslik: 'Sağmal inekte süte göre enerji', maddeler: [
        'Yaşama payı (600 kg): yaklaşık 37 MJ NEL ve 450 g ham protein.',
        'Her 1 kg süt (%4 yağlı) için: yaklaşık 3,2 MJ NEL ve 90 g ham protein.',
      ], tablo: { basliklar: ['Günlük süt', 'Enerji ihtiyacı', 'Protein ihtiyacı', 'Kuru madde (yaklaşık)'],
        satirlar: [10, 15, 20, 25, 30, 35].map((k) => [`${k} kg`, `${Math.round(37 + k * 3.2)} MJ`, `${(450 + k * 90).toLocaleString('tr-TR')} g`, `${Math.round(11 + k * 0.3)} kg`]) } },
      ...(Object.keys(HEDEF) as (keyof typeof HEDEF)[]).map((g) => ({ baslik: `${g}: öğün`, maddeler: [HEDEF[g].ogun, HEDEF[g].not] })),
      { baslik: 'Unutmayın', uyari: true, maddeler: [
        'Bu değerler ortalama bir hayvan içindir. Irk, canlı ağırlık, verim, gebelik dönemi ve hava (sıcak / soğuk) ihtiyacı değiştirir.',
        'Rasyon değişikliği 7–10 günde yavaş yavaş yapılır.',
      ] },
    ],
  },
  {
    id: 'yem-degerleri', kat: 'yem', baslik: 'Yaygın yemlerin besin değerleri',
    ozet: 'Arpa, mısır, silaj, yonca, saman ve küspelerin ortalama kuru madde, enerji ve protein değerleri. Uygulama hesapta bu tabloyu kullanır.',
    etiket: ['arpa', 'mısır', 'yonca', 'saman', 'silaj', 'soya', 'küspe', 'kepek', 'posa', 'besin değeri', 'tablo'],
    sayfa: { to: '/yem', ad: 'Yem ve rasyon' },
    bolumler: [
      { baslik: 'Ortalama değerler', maddeler: [
        'KM: yemin yüzde kaçı kuru madde. Enerji ve protein kuru maddeye göredir; parantez içi yem hâlindeki ham proteindir (etikette yazan).',
      ], tablo: { basliklar: ['Yem', 'Kuru madde', 'Enerji (MJ NEL/kg KM)', 'Ham protein (% KM)'],
        satirlar: Object.values(BESIN_TABLO).filter((t) => t.nel > 0).map((t) => [t.ad, `%${t.km}`, t.nel.toLocaleString('tr-TR'), `%${t.hp.toLocaleString('tr-TR')} (yem hâlinde %${(Math.round(t.hp * t.km) / 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 })})`]) } },
      { baslik: 'Okurken', maddeler: [
        'Saman enerjisi düşük ama işkembe için gerekli lif kaynağıdır; tek başına sağmal ineğe yetmez.',
        'Mısır silajı enerji bakımından iyi, protein bakımından zayıftır; yanına yonca veya proteinli yem gerekir.',
        'Soya ve ayçiçeği küspesi protein kaynağıdır; az miktarda karıştırılır.',
        'Kendi yeminizin değerleri farklıysa yem kartına etiket değerlerini girin.',
      ] },
    ],
  },
  {
    id: 'ornek-rasyonlar', kat: 'yem', baslik: 'Örnek rasyonlar',
    ozet: 'Sağmal inek (silajlı, silajsız, yüksek verim), kuru inek, düve, besi tosunu, dana ve buzağı için yaygın yemlerle hazır başlangıç rasyonları.',
    etiket: ['örnek rasyon', 'rasyon örneği', 'hazır rasyon', 'ne kadar yem', 'kaç kg', 'silajsız', 'besi rasyonu', 'düve rasyonu', 'kuru dönem rasyonu'],
    sayfa: { to: '/yem', ad: 'Yem ve rasyon' },
    bolumler: [
      { baslik: 'Nasıl kullanılır?', maddeler: [
        'Miktarlar bir hayvanın günlük yediği yem hâlindeki kg\'dır (baş başına). Ortalama besin değerleriyle hesaplanmış ve uygulamanın önerdiği aralıklara uyar.',
        'Uygulamada: Yem → grubun rasyonunu düzenle → "Örnek rasyondan başla". Örnek sizin yemlerinize eşlenir; elinizde olmayan yem için benzeri kullanılır ya da eksik olarak söylenir.',
        'Sonra "En ucuz dengeli rasyonu hesapla" ile kendi fiyatlarınıza göre en ucuz karşılığını da görebilirsiniz.',
      ] },
      ...ORNEK_RASYON.map((o) => { const b = ornekBesin(o); const n = (x: number, k = 1) => x.toLocaleString('tr-TR', { maximumFractionDigits: k });
        return { baslik: o.ad, maddeler: [o.aciklama, `Baş başına: ${n(b.kmKg)} kg kuru madde, ${n(b.nelMJ, 0)} MJ enerji (${n(b.nelYog, 2)} MJ/kg KM), %${n(b.hpYuzde)} ham protein, kaba yem payı %${n(b.kabaPay * 100, 0)}.`],
          tablo: { basliklar: ['Yem', 'kg / gün', 'Kuru madde'], satirlar: [...o.kalem.map((x) => [BESIN_TABLO[x.k].ad, n(x.kg), `${n((x.kg * BESIN_TABLO[x.k].km) / 100, 2)} kg`]), ['Toplam', n(o.kalem.reduce((t, x) => t + x.kg, 0)), `${n(b.kmKg, 2)} kg`]] } }; }),
      { baslik: 'Unutmayın', uyari: true, maddeler: [
        'Mineral karışımı, tuz (yalama taşı) ve temiz su her rasyonda ayrıca bulunur.',
        'Yeminizin besin değeri tablodan farklı olabilir (özellikle silaj ve kuru ot); kesin rasyon için yem analizi ve zooteknist / veteriner görüşü alın.',
        'Rasyon değişikliği 7–10 günde yavaş yavaş yapılır; kesif yem bir öğünde 3–3,5 kg\'ı geçmesin.',
      ] },
    ],
  },
  {
    id: 'ogun-duzeni', kat: 'yem', baslik: 'Yemleme düzeni ve öğünler',
    ozet: 'Aynı yem, doğru sırayla ve doğru öğünle verildiğinde daha çok süt ve daha az hastalık demektir.',
    etiket: ['öğün', 'yemleme', 'sıra', 'TMR', 'karışık yem', 'yemlik', 'artık yem', 'saat'],
    sayfa: { to: '/yem', ad: 'Yem ve rasyon' },
    bolumler: [
      { baslik: 'Temel kurallar', maddeler: [
        'Yemleme her gün aynı saatlerde yapılır; düzen bozulursa yem tüketimi ve süt düşer.',
        'Kesif yem tek seferde çok verilmez: bir öğünde en çok 3–3,5 kg. Günlük kesif yem 6 kg ise en az 2, tercihen 3 öğüne bölünür.',
        'Mümkünse önce kaba yem (kuru ot, saman), sonra kesif yem verilir; işkembe asitlenmesi azalır.',
        'Kaba yem ve su önünde sürekli bulunmalıdır; yemlik hiç boş kalmamalı.',
      ] },
      { baslik: 'Karışık yemleme (TMR)', maddeler: [
        'Kaba ve kesif yemin karıştırılarak verilmesidir; hayvan seçerek yiyemez, işkembe daha dengeli çalışır.',
        'Karışım çok kuru (tozlu) ya da çok ıslak olmamalı; yaklaşık %40–50 kuru madde uygundur.',
      ] },
      { baslik: 'Artık yem', maddeler: [
        'Ertesi sabah yemlikte verilenin yaklaşık %3–5\'i kalmalıdır. Hiç kalmıyorsa yem yetmiyordur; çok kalıyorsa yem bozuk ya da fazladır.',
        'Artık yem her gün temizlenir; ısınmış, küflenmiş yem verilmez.',
      ] },
    ],
  },
  // ---------- Ahır ve genel ----------
  {
    id: 'kondisyon', kat: 'genel', baslik: 'Vücut kondisyonu (zayıflık–yağlılık)',
    ozet: 'İneğin ne zayıf ne yağlı olması; doğumu, sütü ve gebe kalmayı doğrudan etkiler.',
    etiket: ['kondisyon', 'BCS', 'zayıf', 'yağlı', 'kilo', 'puan'],
    bolumler: [
      { baslik: 'Nasıl bakılır?', maddeler: [
        'Kondisyon 1 (çok zayıf) ile 5 (çok yağlı) arasında puanlanır; bel kemiği, kalça kemikleri ve kuyruk sokumuna bakılır.',
        'Doğumda yaklaşık 3–3,5 puan hedeflenir.',
        'Doğumdan sonra ilk aylarda 1 puandan fazla kayıp, gebe kalmayı zorlaştırır.',
      ] },
      { baslik: 'Ne yapmalı?', maddeler: [
        'Ayda bir sürüye bu gözle bakın; çok zayıf veya çok yağlı inekler için rasyonu gözden geçirin.',
        'Kuru dönemde yağlanmayı önleyin.',
      ] },
    ],
  },
  {
    id: 'yeni-hayvan', kat: 'genel', baslik: 'Yeni hayvan alırken',
    ozet: 'Dışarıdan alınan hayvan, sürüye görünmeyen bir hastalık getirebilir.',
    etiket: ['satın alma', 'karantina', 'pazar', 'küpe', 'kulak küpesi', 'sağlık raporu', 'biyogüvenlik'],
    sayfa: { to: '/hayvanlar', ad: 'Hayvanlar' },
    bolumler: [
      { baslik: 'Almadan önce', maddeler: [
        'Küpe ve kayıtların resmi sistemle uyumlu olduğunu, hayvan pasaportunu kontrol edin.',
        'Aşı geçmişini ve sağlık durumunu (özellikle brusella ve tüberküloz) sorun; gerekiyorsa veterinere muayene ettirin.',
        'Gebe ise tohumlama tarihini öğrenin.',
      ] },
      { baslik: 'Getirdikten sonra', maddeler: [
        'İlk 2–3 hafta sürüden ayrı tutun ve izleyin.',
        'Uygulamada "Hayvan ekle"de "Satın alındı" seçip alış fiyatını yazarsanız gider olarak işlenir.',
      ] },
    ],
  },
];

export const bilgiBul = (id: string) => BILGI.find((m) => m.id === id);
export const bilgiKatAd = (k: BilgiKat) => BILGI_KAT.find((x) => x.id === k)?.ad ?? '';

const kucuk = (s: string) => s.toLocaleLowerCase('tr-TR');
/** Başlık, özet, eş anlamlı kelimeler ve metin içinde arar; başlıkta geçenler öne alınır */
export function bilgiAra(q: string, kat?: BilgiKat | null): BilgiMakale[] {
  const a = kucuk(q.trim());
  const L = BILGI.filter((m) => !kat || m.kat === kat);
  if (!a) return L;
  const puan = (m: BilgiMakale) => {
    if (kucuk(m.baslik).includes(a)) return 3;
    if (m.etiket.some((e) => kucuk(e).includes(a)) || kucuk(m.ozet).includes(a)) return 2;
    return m.bolumler.some((b) => kucuk(b.baslik + ' ' + b.maddeler.join(' ') + ' ' + (b.tablo?.satirlar.flat().join(' ') ?? '')).includes(a)) ? 1 : 0;
  };
  return L.map((m) => [m, puan(m)] as const).filter(([, p]) => p > 0).sort((x, y) => y[1] - x[1]).map(([m]) => m);
}

/** Bir uygulama sayfasıyla ilgili yazılar (? yardım panelinde gösterilir) */
export const sayfaBilgileri = (yol: string) => BILGI.filter((m) => m.sayfa && (m.sayfa.to === '/' ? yol === '/' : yol.startsWith(m.sayfa.to)));
