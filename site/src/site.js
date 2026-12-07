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
})();
