/* Sensei Sushi - sends table bookings to the admin dashboard */
(function () {
  var API = 'https://sensei-sushi-api.sherifebrahim662.workers.dev';
  var WA = '201094996401';
  var form = document.getElementById('bookform');
  if (!form) return;
  var sending = false;

  function fallbackWhatsApp() {
    var name = form.elements.name.value.trim();
    var party = form.elements.party.value;
    var date = form.elements.date.value;
    var time = form.elements.time.value;
    var note = form.elements.note.value.trim();
    var phone = form.elements.phone ? form.elements.phone.value.trim() : '';
    var msg = 'Table request - Sensei Sushi\nName: ' + name + '\n' + (phone ? ('Phone: ' + phone + '\n') : '') + 'Party: ' + party + '\nDate: ' + date + '\nTime: ' + time + (note ? ('\nNote: ' + note) : '');
    window.location.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
  }

  function show(html) {
    var box = document.getElementById('bookSentBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'bookSentBox';
      box.style.cssText = 'margin-top:12px;padding:14px;border-radius:12px;border:1px solid #2a2a2e;background:#141416;color:#f4f2ee;font-size:.95rem;line-height:1.6';
      form.appendChild(box);
    }
    box.innerHTML = html;
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  document.addEventListener('submit', function (e) {
    if (e.target !== form) return;
    e.preventDefault();
    e.stopPropagation();
    if (sending) return;
    if (!form.reportValidity()) return;

    var payload = {
      name: form.elements.name.value.trim(),
      phone: form.elements.phone ? form.elements.phone.value.trim() : '',
      party: form.elements.party.value,
      date: form.elements.date.value,
      time: form.elements.time.value,
      note: form.elements.note.value.trim()
    };

    sending = true;
    var btn = form.querySelector('button[type=submit], .send');
    if (btn) { btn.disabled = true; btn.textContent = 'جاري الإرسال...'; }

    var done = false;
    var timer = setTimeout(function () {
      if (done) return;
      done = true; sending = false;
      show('الاتصال بطيء. لو مظهرش تأكيد، ابعت الحجز على واتساب من الزرار اللي تحت.');
    }, 12000);

    fetch(API + '/api/booking', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); }).then(function (r) {
      if (done) return;
      done = true; clearTimeout(timer);
      if (r && r.ok) {
        var blink = r.track ? ('<div style="margin-top:12px"><a href="' + r.track + '" style="display:inline-block;background:#da0f10;color:#fff;text-decoration:none;font-weight:800;padding:11px 18px;border-radius:10px">تابع حالة الحجز</a></div>') : '';
        show('تم استلام طلب الحجز <b>#' + r.code + '</b><br>' + payload.party + ' أفراد - ' + payload.date + ' الساعة ' + payload.time +
          '<br>هنأكدلك الحجز في أقرب وقت، ومش محتاج تكلم حد. الصفحة دي بتتحدث لوحدها أول ما الحجز يتأكد.' + blink);
        if (btn) { btn.disabled = false; btn.textContent = 'تم الإرسال'; }
      } else {
        sending = false;
        if (btn) { btn.disabled = false; btn.textContent = 'Request a table'; }
        fallbackWhatsApp();
      }
    }).catch(function () {
      if (done) return;
      done = true; clearTimeout(timer);
      sending = false;
      fallbackWhatsApp();
    });
  }, true);
})();
