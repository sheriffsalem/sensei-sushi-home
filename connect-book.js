/* Sensei Sushi - sends table bookings to the admin dashboard */
(function () {
  var API = 'https://sensei-sushi-api.sherifebrahim662.workers.dev';
  var WA = '201094996401';
  var form = document.getElementById('bookform');
  if (!form) return;
  var sending = false;

  function prettyDate(ymd) {
    try {
      var p = String(ymd || '').split('-');
      if (p.length !== 3) return String(ymd || '');
      var d = new Date(Date.UTC(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10), 12));
      return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    } catch (e) { return String(ymd || ''); }
  }

  function prettyTime(t) {
    var m = String(t || '').match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return String(t || '');
    var h = parseInt(m[1], 10);
    var ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12; if (h === 0) h = 12;
    return h + ':' + m[2] + ' ' + ap;
  }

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
    if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }

    var done = false;
    var timer = setTimeout(function () {
      if (done) return;
      done = true; sending = false;
      show('This is taking longer than usual. If no confirmation appears, send your booking on WhatsApp from the button below.');
      if (btn) { btn.disabled = false; btn.textContent = 'Request a table'; }
    }, 12000);

    fetch(API + '/api/booking', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); }).then(function (r) {
      if (done) return;
      done = true; clearTimeout(timer);
      if (r && r.ok) {
        var blink = r.track ? ('<a href="' + r.track + '" style="display:block;text-align:center;background:#da0f10;color:#fff;text-decoration:none;font-weight:800;font-size:1rem;padding:14px;border-radius:12px;margin-top:14px">Track your booking</a>') : '';
        show('<div style="font-size:1.02rem;font-weight:800;margin-bottom:8px">Table request received</div>' +
          '<div style="display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px dotted #2a2a2e"><span style="color:#9c9a96">Booking number</span><b>#' + r.code + '</b></div>' +
          '<div style="display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px dotted #2a2a2e"><span style="color:#9c9a96">Guests</span><b>' + payload.party + '</b></div>' +
          '<div style="display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px dotted #2a2a2e"><span style="color:#9c9a96">Date</span><b>' + prettyDate(payload.date) + '</b></div>' +
          '<div style="display:flex;justify-content:space-between;gap:10px;padding:5px 0"><span style="color:#9c9a96">Time</span><b>' + prettyTime(payload.time) + '</b></div>' +
          '<p style="margin:12px 0 0">We will confirm your table shortly, no need to call. This page updates itself the moment your table is confirmed.</p>' + blink +
          '<div style="margin-top:10px;font-size:.85rem;color:#9c9a96">That link opens your booking status page. Keep it and come back any time.</div>');
        if (btn) { btn.disabled = false; btn.textContent = 'Request sent'; }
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
