# Agrovia'yı öne çıkaracak fikirler – Claude ve Codex'in ortak değerlendirmesi

23 Aralık 2026. İkisi önce birbirinin listesini görmeden onar fikir yazdı, sonra birbirinin fikirlerini eleştirdi. Bu belge öneridir; sıra ve karar işletme sahibinindir.

## Ortak tez

Herkes aynı yapay zekâ modelini kiralayabilir; "daha iyi sohbet" kalıcı fark yaratmaz. Agrovia'nın farkı üç şeyin birleşimidir:

1. **Çiftliğin kendi kaydından doğru sayı.** Sayıyı hesap motoru bulur, dil modeli söylemez.
2. **Çiftçi ile kooperatifin aynı sistemde olması.** Tek taraflı uygulamada bu veri yoktur.
3. **Uydurmamak.** Bilmediğini ve eksik kaydı açıkça söyler.

## Ortak ilk beş

| Sıra | Fikir | Çiftçiye faydası | Neden biz | Durum |
|---|---|---|---|---|
| 1 | **Sütüm neden azaldı?** | Düşüşü litre litre ayırır: hangi inek, kuruya çıkan, ilaçlı, buzağıya giden | Kayıtlar zaten bizde; hesap kesin | Deneme çalışıyor |
| 2 | **Çiftliğime sor** | "Yemim kaç gün yeter?" Cevap kendi kaydından, internetsiz, ücretsiz | Veri telefondan çıkmaz | Deneme çalışıyor |
| 3 | **Bugünün üç işi** | Uyarı yığını yerine en önemli üç iş ve nedeni; kalan iş sayısı hep söylenir | Doğum, ilaç, yem, süt aynı yerde | Deneme çalışıyor |
| 4 | **Süt teslimi karşılaştırması** | Çiftlikte ölçülen ile kooperatifin yazdığı süt yan yana; fark kime ait demeden gösterilir | İki taraf da Agrovia'da | Deneme çalışıyor |
| 5 | **Yarınki süt tahmini** | Kooperatif araç ve tank kapasitesini önceden görür | Üyelerin geçmiş teslimi bizde | Deneme çalışıyor |

Hepsinin ortak eki: **tahmin karnesi** (tahminler sonradan ne kadar tuttu) ve "bu cevap işe yaradı mı" düğmesi. Altıncı sırada **veteriner dosyası** var: tek dokunuşla hayvanın son 90 günü, teşhissiz (deneme çalışıyor; metni kişi kendisi kopyalar, uygulama göndermez).

## Bilerek şimdi yapılmayacaklar

- Fotoğraftan hastalık teşhisi: yanlış güven verir, sorumluluk doğurur.
- Yapay zekânın kendiliğinden kayıt yazması ya da silmesi.
- Müşteri verisiyle kendi dil modelimizi eğitmek.
- Bölgesel hastalık uyarısı ve benzer çiftliklerle kıyas: yeterli çiftlik ve açık izin olunca.

## Bugünkü Agrovia AI'ın en zayıf beş yönü (Codex ve Claude aynı görüşte)

1. Kişinin kendi çiftliğini bilmez; en çok beklenen şey budur.
2. Türkçe anlam araması sınırlı.
3. Çok sayıda metin kuralına dayanır; bakımı zorlaşıyor.
4. Kaynak denetimi, cümlenin anlamca doğru olduğunu tam kanıtlayamaz.
5. Kısa sohbet hafızası, kullanıcı geri bildirimi yok.

Emek dağılımı önerisi: %50 çiftlik hesapları, %25 kooperatif ve süt toplama, %15 güvenlik, %10 sohbet.

## Anlaşamadığımız ve çözdüğümüz yerler

- **Süt teslimi:** Codex üç taraflı kanıt önermişti. Bağımsız üçüncü ölçüm olmadığı için iki taraflı karşılaştırmaya indirildi.
- **Para etkisi:** "Şunu yaparsan şu kadar kazanırsın" yerine yalnız kayıtla doğrulanan tutar yazılacak.
- **Cümle dili:** "Yem değişikliği yüzünden düştü" denmez. "Aynı günlerde yem değişti, bağlantı doğrulanamadı" denir.
- **Hesabın yeri:** Codex sunucuda araç önermişti; veri zaten telefonda olduğu için önce telefonda.

## Çalışan deneme

Dal: `claude/platform-plani`. Yalnız **örnek modda**: Diğer › Çiftliğime sor (deneme). Canlıda değil.

- `src/domain/cevap/sorgu.ts` soruyu anlar. **Bir kelimeyi bile anlamazsa cevap vermez**, hangi söz olduğunu söyler. İki anlama gelen soruda seçenek sunar.
- `src/domain/cevap/sorguOner.ts` anlaşılmayan soruda en çok üç açık soruyu düğme olarak önerir; rakam vermez. Başkasının kaydı, olumsuz soru, gelecek, sağlık ve varsayım içeren soruda öneri de yapmaz.
- `src/domain/cevap/cevap.ts` cevabı mevcut rapor hesaplarından alır; rakam raporla aynıdır.
- `src/domain/cevap/sutNeden.ts` süt farkını dağıtır; kalemlerin toplamı farka her zaman tam eşittir, açıklanamayan bölüm ayrı satırdır.
- `src/domain/cevap/cevapEk.ts`: aşı zamanı, kuruya çıkacaklar, gebelik kontrolü, beklenen kızgınlık, tohumlama tarihi, süt fiyatı, ağırlık.
- `src/domain/cevap/giderKalem.ts`: "mazota, veterinere, elektriğe ne kadar gitti"; belirsiz sözde ("bakım", "su") rakam vermez.
- `src/domain/cevap/bugununIsleri.ts` var olan hatırlatmaları sıralar; yeni uyarı üretmez, para sözü vermez.
- `src/domain/cevap/teslimKarsilastir.ts` çiftliğin "satışa ayrılan" sütü ile teslimatta "kabul edilen" sütü karşılaştırır. Bir günlük süt kadar fark, tankta bekleyen süt için bırakılmış bir paydır (varsayım). Çiftlikte yazılmamış gün varsa ve fark o günlerden gelebiliyorsa yön söylenmez; hangi kaydın yanlış olduğu **söylenmez**.
- `src/domain/cevap/sutTahmin.ts` kooperatif özetinde yarınki sütü tahmin eder ve karnesini gösterir: aynı hesap son 14 güne, o günden önceki tarihlere ait, bugün eldeki kayıtlarla geriye dönük uygulanır (o gün verilmiş gerçek tahmin değildir).
- `src/domain/veterinerDosya.ts`: hayvan kartında "Veteriner dosyası". Para yazmaz, yorum yapmaz; bekleme süresindeki hayvana "tedavi yok" demez. Elle yazılmış notlar kişi seçmedikçe metne girmez (kişi adı, ücret olabilir).
- `src/pages/CiftligimeSor.tsx` ve `src/components/KoopSutTahmin.tsx` ekranları.

### Deneme sonucu (dürüst hâliyle)

| Deneme | Sonuç |
|---|---|
| Codex'in yanıltmaya çalışan 270 sorusu, ilk sürüm | 85 doğru, 95 dürüst "cevap veremem", **50 yanlış**, 40 gereksiz ret |
| Düzeltmeden sonra aynı 50 yanlış | Hepsi düzeldi; kalıcı teste bağlandı |
| Claude'un yazdığı 130 yeni soru | 1 yanlış, düzeltildi |
| Yeni konular için 60 soru | 3 kusur, düzeltildi |
| 14.000 rastgele kurulmuş soru (sahip, personel, kaydı boş çiftlik) | Çökme yok, bozuk sayı yok, personele para sızması yok |
| Codex'in ikinci turu: 282 yeni ve daha zor soru | 67 doğru, 129 dürüst ret, **36 yanlış**, 50 gereksiz ret |
| Düzeltmeden sonra aynı 36 yanlış | Hepsi düzeldi; ortak kökleri kalıcı teste bağlandı. 50 gereksiz retten 10'u dışında hepsi artık anlaşılıyor |
| Codex'in üçüncü turu: 200 yeni soru | 120 doğal soruda 53 doğru, **3 yanlış**, 42 gereksiz ret; 80 zorlama soruda **7 yanlış**. Hepsi düzeldi |
| Codex'in dördüncü turu: 150 **hiç görülmemiş** günlük konuşma sorusu | Yalnız **6'sı** doğrudan cevaplandı, 0 yanlış, 105 gereksiz ret. Kelime kuralı tek başına yetmiyor |
| Bunun üzerine eklenen "Şunlardan birini mi soruyorsunuz?" düğmeleri; beşinci tur, 120 yeni soru | 95 cevaplanabilir sorunun 65'i (%68) en çok bir dokunuşla doğru; 1 yanlış rakam; cevaplanamaz 25 sorunun 11'inde yersiz öneri. 40 zorlama sorunun 26'sında yanıltıcı öneri |
| Düzeltmelerden sonra **altıncı tur**, yeniden hiç görülmemiş sorular | **95 cevaplanabilir sorunun 76'sı (%80)** en çok bir dokunuşla doğru (25'i doğrudan), **0 yanlış rakam**; cevaplanamaz 25 sorunun 7'sinde yersiz öneri. 40 zorlama sorunun 7'sinde yanıltıcı öneri. Bu soruların kusurları sonradan düzeltildi; düzeltme sonrası yeni ölçüm yapılmadı |

**Bu sonuçlar gerçek çiftçi doğruluğu değildir.** Soruları iki yapay zekâ yazdı, veri örnek veridir. Gerçek ölçü, birkaç çiftçinin kendi sorularıyla yapılacak denemedir.

Kayıtla ilgisi kurulamayan soruda kişi isterse aynı soruyu Agrovia AI'a taşır. Yeni bir sohbet açılır (eski sorular birlikte gitmez), soru yalnız kutuya yazılır; göndermeye kişi karar verir.

Bilinen sınırlar: gerçek çiftçinin sorularıyla denenmedi; ırk ve geçmiş tarihteki hayvan sayısı sorulamaz. İnek ölçümleri telefona son 120 gün için iner.

### İkinci turdaki yanlışların kökleri

1. Yaklaşan tarih "zamanı geldi" sayılıyordu. Artık bugün, günü geçmiş ve yaklaşan ayrı söylenir.
2. "Kaç tane", "kaç baş" gibi sözler para ve litre sorusunda yok sayılıyordu. Artık reddedilir ya da seçenek sorulur.
3. Adı "Sabah" olan inek ile sabah sağımı karışıyordu. Artık sorulur.
4. İlk üç iş, toplam iş sayısı gibi okunuyordu. Artık önce gerçek sayı söylenir.
5. "İneklerin sütü neden düştü" sorusuna satışa ayrılan sütle cevap veriliyordu. Artık önce sağılan süt anlatılır.
6. "Kızgın inek var mı" sorusuna tarih tahminiyle cevap veriliyordu. Kayıt bunu bilemez; artık beklenen dönemi isteyip istemediği sorulur.

## Sıradaki büyük adım önerisi: dil modeli yalnız tercüman olsun

Codex ve Claude aynı görüşte. Kelime kuralları günlük konuşmanın tamamını yakalayamaz. Önerilen yol:

1. Model yalnız soruyu çevirir ("bu ay yeme kaç lira bayılmışık" → "bu ay yem gideri"). Çiftlik kaydını **görmez**, rakam söylemez.
2. Çeviri uygulamada denetlenir (`sorguDogrula`) ve başta yalnız düğme olarak sunulur; seçimi kişi yapar.
3. Hesap, yetki ve kayıt bugünkü yerinde, telefonda kalır.
4. Açılma şartı: yanlış rakam 0, ters yönlendirme 0, tek dokunuşla doğru en az %85, yersiz öneri en çok %5; aynı sorularda kurallardan en az 10 puan iyi olması; en az 1.000 bağımsız soru ve gerçek çiftçi denemesi.

Bu adımda soru metni dış hizmete gider. Bu yüzden **işletme sahibinin ayrı onayı**, hayvan ve kişi adlarının gönderilmeden çıkarılması ve KVKK metni gerekir. Başlanmadı.
