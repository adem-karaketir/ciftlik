/* Agrovia tanıtım sitesi – küçük yardımcılar. Sayfa bu dosya olmadan da okunur ve düğmeler çalışır (Bölüm 42.2). */
(function () {
  // Paket hesaplayıcısı: hayvan sayısına uygun en küçük paket (uygulamadaki onerilenPaket ile aynı kural)
  var f = document.getElementById('hesaplayici');
  if (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var n = parseInt(f.elements.hayvan.value, 10);
      var sonuc = document.getElementById('hes-sonuc');
      var kartlar = Array.prototype.slice.call(document.querySelectorAll('.paket'));
      kartlar.forEach(function (k) { k.classList.remove('uygun'); });
      if (!(n > 0)) { sonuc.textContent = 'Lütfen hayvan sayısını yazın.'; return; }
      var uygun = kartlar.filter(function (k) { var l = parseInt(k.getAttribute('data-limit'), 10); return !l || l > n; })[0] || kartlar[kartlar.length - 1];
      uygun.classList.add('uygun');
      sonuc.textContent = n + ' hayvan için önerilen paket: ' + uygun.getAttribute('data-ad') + '.';
      uygun.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }
  // Mobil menü: dışarı dokununca veya Esc ile kapansın
  var m = document.querySelector('.menu-dar');
  if (m) {
    document.addEventListener('click', function (e) { if (m.open && !m.contains(e.target)) m.open = false; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m.open) { m.open = false; m.querySelector('summary').focus(); } });
  }
  // Sürüm 4.19: WhatsApp destek hattı (numara yoksa veya istek başarısızsa kart gizli kalır)
  var wa = document.getElementById('wa-destek');
  if (wa && window.fetch) {
    var k = wa.getAttribute('data-anahtar');
    fetch(wa.getAttribute('data-api'), { method: 'POST', headers: { apikey: k, 'Content-Type': 'application/json' }, body: '{}' })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (d) {
        var n = d && String(d.whatsapp || '').replace(/[^0-9]/g, '');
        if (!n) return;
        wa.href = 'https://wa.me/' + n + '?text=' + encodeURIComponent('Merhaba, Agrovia hakkında bilgi almak istiyorum.');
        var g = n.length === 12 && n.indexOf('90') === 0 ? '+90 ' + n.slice(2, 5) + ' ' + n.slice(5, 8) + ' ' + n.slice(8, 10) + ' ' + n.slice(10) : '+' + n;
        wa.querySelector('.wa-no').textContent = g + (d.saatler ? ' • ' + d.saatler : '');
        wa.hidden = false;
      })
      .catch(function () {});
  }
})();
