// Çiftliğime sor (deneme): örnek modda açılır, cevap verir, anlamadığını söyler; gerçek modda yoktur
const { chromium } = require('playwright');
const A = process.env.AGROVIA_DEMO || 'http://localhost:5199', G = process.env.AGROVIA_SAHTE || 'http://localhost:5299';
let ok = 0, kotu = 0; const say = (d, ad) => { if (d) { ok++; console.log('✓', ad); } else { kotu++; console.log('✗', ad); } };
(async () => {
  const b = await chromium.launch();
  for (const [ad, w, h] of [['telefon', 360, 740], ['masaüstü', 1280, 900]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), hata = [], istek = []; p.on('pageerror', (e) => hata.push(e.message));
    await p.goto(A + '/'); await p.getByText('Örnek verilerle incele').first().click(); await p.waitForURL('**/hub'); await p.goto(A + '/diger');
    await p.getByRole('button', { name: 'Çiftliğime sor (deneme)' }).click(); await p.getByRole('heading', { name: 'Çiftliğime sor' }).waitFor();
    p.on('request', (r) => { if (!r.url().startsWith(A)) istek.push(r.url()); });
    const kutu = p.getByLabel('Sorunuz'), sor = async (s) => { await kutu.fill(s); await kutu.press('Enter'); }, son = () => p.locator('.sor-tur').last();
    await p.getByRole('button', { name: 'Sütüm neden azaldı?' }).click();
    say(/Satışa ayrılan süt|Belirgin değişim yok/.test(await son().innerText()), ad + ': süt nedeni cevabı'); say(await son().locator('.sor-cubuk').count() > 0, ad + ': kalem çubukları');
    await sor('kaç Holstein ineğim var'); say(/"Holstein" sözünü anlamadım/.test(await son().innerText()), ad + ': anlamadığı sözü söyler, rakam vermez');
    say(await son().getByRole('button', { name: "Genel bilgi için Agrovia AI'a taşı" }).count() === 1, ad + ': anlaşılmayan soru istenirse Agrovia AI\'a taşınır');
    await sor('bu ay yeme kaç lira bayılmışık'); say(/bayılmışık.*anlamadım[\s\S]*Şunlardan birini mi/.test(await son().innerText()) && !/₺/.test(await son().innerText()), ad + ': anlamayınca en yakın soruları önerir, rakam vermez'); await son().getByRole('button', { name: 'Bu ay yem gideri ne kadar?' }).click(); say(/yem gideri ₺/.test(await son().innerText()), ad + ': öneriye dokununca cevap gelir');
    await sor('kaç gün yeter'); await son().getByRole('button', { name: 'Yemim kaç gün yeter?' }).click(); say(/İlk bitecek yem/.test(await son().innerText()), ad + ': belirsiz soruda seçenek sunar');
    await sor('bugün ne yapmalıyım'); say(/hatırlatma/.test(await son().innerText()) && await son().locator('.sor-satirlar > li:not(.alt)').count() > 0, ad + ': bugünün işleri');
    await sor('kooperatif sütümü eksik mi yazıyor'); say(/hangi kaydın yanlış olduğu söylenemez/.test(await son().textContent()), ad + ': iki kayıt yan yana, kimse suçlanmaz');
    await sor('en çok süt veren 3 inek'); say(await son().locator('.sor-satirlar li').count() === 3, ad + ': istenen kadar satır');
    say(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), ad + ': yatay taşma yok');
    await son().locator('.sor-satirlar button').first().click(); await p.waitForURL('**/hayvanlar/*'); say(true, ad + ': satır hayvan kartını açar');
    say(!istek.length, ad + ': soru dışarı gönderilmez ' + istek.join()); say(!hata.length, ad + ': sayfa hatası yok ' + hata.join());
  }
  { // Kooperatif özeti: yarınki süt tahmini, yalnız örnek modda ve yöneticide
    const p = await (await b.newContext({ viewport: { width: 360, height: 740 } })).newPage(); await p.goto(A + '/'); await p.getByText('Örnek verilerle incele').first().click(); await p.waitForURL('**/hub'); await p.goto(A + '/kooperatif');
    const k = p.locator('.card', { hasText: 'Yarın beklenen süt' }).first(); await k.waitFor(); await k.locator('summary').click(); const m = await k.innerText();
    say(/yaklaşık [\d.]+ L/.test(m) && /ortalama yanılma %/.test(m), 'kooperatif: tahmin, karnesiyle birlikte gösterilir'); say(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'kooperatif: yatay taşma yok');
  }
  { // Taşınan soru yalnız kutuya yazılır, kendiliğinden gönderilmez
    const p = await (await b.newContext({ viewport: { width: 360, height: 740 } })).newPage(); await p.goto(A + '/'); await p.getByText('Örnek verilerle incele').first().click(); await p.waitForURL('**/hub'); await p.goto(A + '/sor');
    // Önce eski bir sohbet olsun: taşınan soru yeni sohbetle başlar, eski sorular birlikte gitmez
    await p.evaluate(() => { history.pushState({}, '', '/asistan'); dispatchEvent(new PopStateEvent('popstate')); }); const eski = p.locator('.ai-yaz textarea, .ai-yaz input').first(); await eski.waitFor(); await eski.fill('küpe nasıl takılır'); await p.getByRole('button', { name: /Gönder/ }).click(); await p.locator('.ai-msj.ben').first().waitFor(); await p.waitForTimeout(1500);
    await p.evaluate(() => { history.pushState({}, '', '/sor'); dispatchEvent(new PopStateEvent('popstate')); }); await p.getByLabel('Sorunuz').waitFor();
    await p.getByLabel('Sorunuz').fill('ketozis nedir'); await p.keyboard.press('Enter'); await p.getByRole('button', { name: "Genel bilgi için Agrovia AI'a taşı" }).click(); await p.waitForURL('**/asistan');
    const kutu = p.locator('.ai-yaz textarea, .ai-yaz input').first(); await kutu.waitFor(); await p.waitForTimeout(300); say(await kutu.inputValue() === 'ketozis nedir' && await p.locator('.ai-msj.ben').count() === 0, 'taşınan soru kutuda bekler, gönderilmez');
    await kutu.fill(''); await p.reload(); await kutu.waitFor(); await p.waitForTimeout(300); say(await kutu.inputValue() === '', 'silinen soru sayfa yenilenince geri gelmez');
    await p.goBack(); await p.goForward(); await kutu.waitFor(); await p.waitForTimeout(300); say(await kutu.inputValue() === '', 'silinen soru geri-ileri gidince de geri gelmez');
  }
  { // Veteriner dosyası: bekleme süresindeki inekte "tedavi yok" demez, metin kopyalanır
    const c = await b.newContext({ viewport: { width: 360, height: 740 }, permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage(); await p.goto(A + '/'); await p.getByText('Örnek verilerle incele').first().click(); await p.waitForURL('**/hub'); await p.goto(A + '/hayvanlar');
    await p.getByText('Pamuk').first().click(); await p.getByRole('button', { name: 'Veteriner dosyası' }).click(); const m = await p.getByRole('dialog').innerText();
    say(/İlaç bekleme süresinde/.test(m) && !/tedavi kaydı yok/.test(m) && !/₺/.test(m) && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'veteriner dosyası bekleme süresini yazar, para yazmaz, taşmaz');
    await p.getByRole('button', { name: 'Metni kopyala' }).click(); await p.waitForTimeout(200); say(/teşhis içermez/.test(await p.evaluate(() => navigator.clipboard.readText())), 'veteriner dosyası kopyalanır');
  }
  const kod = await (await fetch(A + '/src/App.tsx')).text(); say(/demoMode && /.test(kod), 'yol yalnız örnek modda tanımlı');
  await b.close(); console.log(`\n${ok} geçti, ${kotu} kaldı`); process.exit(kotu ? 1 : 0);
})();
