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


  var MSG = {
    name: 'Please enter your name.',
    phone: 'That mobile number does not look right. Use 11 digits, e.g. 01012345678.',
    address: 'Please write your full address so the delivery reaches you.',
    items: 'Pick at least one item.',
    item: 'One of the items is not available right now. Refresh the page and try again.',
    variant: 'One of the sizes is not available right now. Refresh the page and try again.',
    date: 'Please pick a valid date.',
    past: 'That date has already passed. Pick today or a later date.',
    time: 'That time is not valid. Pick a time between 12:00 and 23:59.',
    party: 'That party size is not valid. From 1 to 40 guests.',
    rate: 'We received too many requests from this number. Wait 10 minutes and try again.',
    timeout: 'The connection is slow and your request was not sent.',
    network: 'We could not reach the server just now.'
  };
  function fail(r) {
    var code = (r && r.error) || 'network';
    var msg = MSG[code] || 'We could not save your request just now.';
    var head = (code === 'network' || code === 'timeout') ? 'Your request was not sent' : 'Please check the form';
    show('<div style="font-weight:800;color:#ff9d9d;margin-bottom:6px">' + head + '</div>' +
      '<div>' + msg + '</div>' +
      '<div style="margin-top:12px;font-size:.85rem;color:#9c9a96">If it keeps happening, or you cannot fix it, message us on WhatsApp:</div>' +
      '<a href="https://wa.me/' + WA + '" style="display:inline-block;margin-top:8px;background:#1f9d55;color:#fff;text-decoration:none;font-weight:800;padding:12px 18px;border-radius:10px">Call us on WhatsApp</a>');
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
      fail({error:'timeout'});
      if (btn) { btn.disabled = false; btn.textContent = 'Request a table'; }
    }, 12000);

    fetch(API + '/api/booking', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); }).then(function (r) {
      if (done) return;
      done = true; clearTimeout(timer);
            if (r && r.ok && r.duplicate) {
        var dlink2 = r.track ? ('<a href="' + r.track + '" style="display:block;text-align:center;background:#da0f10;color:#fff;text-decoration:none;font-weight:800;font-size:1rem;padding:14px;border-radius:12px;margin-top:14px">Track your booking</a>') : '';
        show('<div style="font-size:1.02rem;font-weight:800;margin-bottom:8px">Booking already received</div>' +
          '<div>We already have this booking from you, so it was not saved twice. Booking number <b>#' + r.code + '</b>.</div>' + dlink2 +
          '<div style="margin-top:10px;font-size:.85rem;color:#9c9a96">We will confirm your table shortly.</div>');
        if (btn) { btn.disabled = false; btn.textContent = 'Sent'; }
      } else if (r && r.ok) {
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
        fail(r);
        if (btn) { btn.disabled = false; btn.textContent = 'Request a table'; }
      }
    }).catch(function () {
      if (done) return;
      done = true; clearTimeout(timer);
      sending = false;
      fail({error:'network'});
    });
  }, true);
})();
/* Keep the last booking visible after a refresh (localStorage) */
(function () {
  var API = 'https://sensei-sushi-api.sherifebrahim662.workers.dev';
  var KIND = 'booking';
  var FORM = 'bookform';
  var KEY = 'sensei_last_' + KIND + '_v1';
  var STATUS = { new: 'Received', confirmed: 'Confirmed', out: 'Out for delivery', done: 'Delivered', cancelled: 'Cancelled' };
  var form = document.getElementById(FORM);
  if (!form || !window.localStorage) return;

  function read() { try { var v = localStorage.getItem(KEY); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function st(s) { return STATUS[s] || 'Received'; }
  function tk(url) { var m = String(url || '').match(/\/t\/([^\/?#]+)/); return m ? m[1] : ''; }
  function when(iso) {
    try { return new Date(iso || Date.now()).toLocaleString('en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return ''; }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function fdate(ymd) {
    try {
      var p = String(ymd || '').split('-');
      if (p.length !== 3) return String(ymd || '');
      var d = new Date(Date.UTC(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10), 12));
      return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    } catch (e) { return String(ymd || ''); }
  }
  function ftime(t) {
    var m = String(t || '').match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return String(t || '');
    var h = parseInt(m[1], 10), ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12; if (h === 0) h = 12;
    return h + ':' + m[2] + ' ' + ap;
  }

  // the job is over: cancelled (by anyone) or delivered
  function finished(s) {
    if (KIND === 'order') return s === 'cancelled' || s === 'done';
    return s === 'cancelled';
  }
  // a booking card goes away two hours after the table time
  function over(o) {
    if (KIND !== 'booking' || !o || !o.date || !o.time) return false;
    var m = String(o.time).match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return false;
    var hh = m[1].length < 2 ? ('0' + m[1]) : m[1];
    var t = Date.parse(o.date + 'T' + hh + ':' + m[2] + ':00+02:00');
    if (isNaN(t)) return false;
    return Date.now() > (t + 2 * 3600 * 1000);
  }
  function drop() {
    var b = document.getElementById('lastCard');
    if (b && b.parentNode) b.parentNode.removeChild(b);
    try { localStorage.removeItem(KEY); } catch (e) {}
  }

  function render(o) {
    if (!o || !o.code) return;
    if (finished(o.status) || over(o)) { drop(); return; }
    var box = document.getElementById('lastCard');
    if (!box) {
      box = document.createElement('div');
      box.id = 'lastCard';
      box.style.cssText = 'margin:0 0 16px;padding:14px;border-radius:12px;border:1px solid #2a2a2e;background:#141416;color:#f4f2ee;font-size:.95rem;line-height:1.6';
      form.parentNode.insertBefore(box, form);
    }
    function row(k, v, last) {
      return '<div style="display:flex;justify-content:space-between;gap:10px;padding:4px 0' + (last ? '' : ';border-bottom:1px dotted #2a2a2e') + '"><span style="color:#9c9a96">' + k + '</span><b>' + v + '</b></div>';
    }
    var rows = '';
    if (KIND === 'order') {
      rows += row('Total', esc(o.total) + ' LE');
      rows += row('Status', '<span id="lastStatus">' + st(o.status) + '</span>', true);
    } else {
      rows += row('Guests', esc(o.party));
      rows += row('Date', esc(fdate(o.date)));
      rows += row('Time', esc(ftime(o.time)));
      rows += row('Status', '<span id="lastStatus">' + st(o.status) + '</span>', true);
    }
    var label = KIND === 'order' ? 'Track your order' : 'Track your booking';
    var title = KIND === 'order' ? 'Your last order #' : 'Your last booking #';
    var btn = o.track ? ('<a href="' + esc(o.track) + '" style="display:block;text-align:center;background:#da0f10;color:#fff;text-decoration:none;font-weight:800;font-size:1rem;padding:13px;border-radius:12px;margin-top:12px">' + label + '</a>') : '';
    box.innerHTML = '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">' +
        '<div style="font-weight:800;font-size:1.02rem;margin-bottom:6px">' + title + esc(o.code) + '</div>' +
        '<button type="button" id="lastHide" aria-label="Hide" title="Hide" style="background:transparent;border:0;color:#9c9a96;font-size:1.5rem;line-height:1;padding:0 4px;margin:-4px -4px 0 0;cursor:pointer">&times;</button>' +
      '</div>' + rows + btn +
      '<div style="margin-top:8px;font-size:.82rem;color:#9c9a96">Placed ' + when(o.at) + '. This stays here until you ' + (KIND === 'order' ? 'place a new order' : 'book another table') + '.</div>';
    var hb = document.getElementById('lastHide');
    if (hb) hb.onclick = function () { drop(); };
    var t = tk(o.track);
    if (t) {
      fetch(API + '/api/track?t=' + encodeURIComponent(t), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
        if (!d || !d.ok) return;
        if (finished(d.status) || over(o)) { drop(); return; }
        var s = document.getElementById('lastStatus');
        if (s) s.textContent = st(d.status);
        if (o.status !== d.status) { o.status = d.status; save(o); }
      }).catch(function () {});
    }
  }

  render(read());

  var of = window.fetch;
  window.fetch = function (u, opt) {
    var p = of.apply(this, arguments);
    try {
      if (String(u).indexOf('/api/' + KIND) >= 0) {
        p.then(function (r) {
          r.clone().json().then(function (d) {
            if (!d || !d.ok || !d.code) return;
            var body = {}; try { body = JSON.parse((opt && opt.body) || '{}'); } catch (e) {}
            var rec = { code: d.code, track: d.track || '', status: d.status || 'confirmed', at: new Date().toISOString() };
            if (KIND === 'order') { rec.total = d.total; rec.mode = d.mode || body.mode || 'delivery'; }
            else { rec.party = body.party; rec.date = body.date; rec.time = body.time; }
            save(rec);
            if (document.getElementById('lastCard')) render(rec);
          }).catch(function () {});
        }).catch(function () {});
      }
    } catch (e) {}
    return p;
  };
})();
