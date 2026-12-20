/* Sensei Sushi - sends takeaway orders to the admin dashboard */
(function () {
  var API = 'https://sensei-sushi-api.sherifebrahim662.workers.dev';
  var WA = '201094996401';
  var form = document.getElementById('orderform');
  if (!form) return;
  var sending = false;
  var sbtn = form.querySelector('button[type=submit], .send');
  if (sbtn && /whatsapp/i.test(sbtn.textContent)) sbtn.textContent = 'Send order';

  function collect() {
    var items = [];
    var rows = document.querySelectorAll('.pick');
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var id = row.getAttribute('data-id');
      var sizes = row.querySelectorAll('.psizes .sz');
      if (sizes.length) {
        for (var j = 0; j < sizes.length; j++) {
          var b = sizes[j];
          var v = parseInt(b.getAttribute('data-v'), 10) || 0;
          var qc = b.querySelector('.qc');
          var n = parseInt((qc ? qc.textContent : '').replace(/[^0-9]/g, ''), 10) || 0;
          if (n > 0) items.push({ id: id, v: v, qty: n });
        }
      } else {
        var qn = row.querySelector('.qn');
        var k = parseInt(qn ? qn.textContent : '0', 10) || 0;
        if (k > 0) items.push({ id: id, v: 0, qty: k });
      }
    }
    return items;
  }

  function isPickup() {
    return !!(form.elements.mode && form.elements.mode.value === 'pickup');
  }

  function fallbackWhatsApp() {
    var name = form.elements.name.value.trim();
    var phone = form.elements.phone.value.trim();
    var addr = form.elements.address.value.replace(/\s*\n\s*/g, ', ').trim();
    var note = form.elements.note.value.trim();
    var pick = isPickup();
    var msg = 'Takeaway order - Sensei Sushi\nName: ' + name + '\nPhone: ' + phone + '\nDelivery or pickup: ' + (pick ? 'Pickup' : 'Delivery') + '\n' + (pick ? '' : ('Address: ' + addr + '\n')) + (note ? ('Note: ' + note + '\n') : '') + '\nSent from the order page.';
    window.location.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
  }

  function show(html) {
    var box = document.getElementById('sentBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'sentBox';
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
    var items = collect();
    if (!items.length) { fail({error:'items'}); return; }

    var payload = {
      name: form.elements.name.value.trim(),
      phone: form.elements.phone.value.trim(),
      address: isPickup() ? '' : form.elements.address.value,
      note: form.elements.note.value.trim(),
      mode: isPickup() ? 'pickup' : 'delivery',
      items: items
    };

    sending = true;
    var btn = form.querySelector('button[type=submit], .send');
    if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }

    var done = false;
    var timer = setTimeout(function () {
      if (done) return;
      done = true;
      sending = false;
      fail({error:'timeout'});
      if (btn) { btn.disabled = false; btn.textContent = 'Send order'; }
    }, 20000);

    fetch(API + '/api/order', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); }).then(function (r) {
      if (done) return;
      done = true;
      clearTimeout(timer);
            if (r && r.ok && r.duplicate) {
        var dlink = r.track ? ('<a href="' + r.track + '" style="display:block;text-align:center;background:#da0f10;color:#fff;text-decoration:none;font-weight:800;font-size:1rem;padding:14px;border-radius:12px;margin-top:14px">Track your order</a>') : '';
        show('<div style="font-size:1.02rem;font-weight:800;margin-bottom:8px">Order already received</div>' +
          '<div>We already have this order from you, so it was not placed twice. Order number <b>#' + r.code + '</b>, total <b>' + r.total + ' LE</b>.</div>' + dlink +
          '<div style="margin-top:10px;font-size:.85rem;color:#9c9a96">Nothing else to do, we are preparing it.</div>');
        if (btn) { btn.disabled = false; btn.textContent = 'Sent'; }
      } else if (r && r.ok) {
        var pick = (r.mode === 'pickup') || isPickup();
        var row = function (k, v, last) {
          return '<div style="display:flex;justify-content:space-between;gap:10px;padding:5px 0' + (last ? '' : ';border-bottom:1px dotted #2a2a2e') + '"><span style="color:#9c9a96">' + k + '</span><b>' + v + '</b></div>';
        };
        var link = r.track ? ('<a href="' + r.track + '" style="display:block;text-align:center;background:#da0f10;color:#fff;text-decoration:none;font-weight:800;font-size:1rem;padding:14px;border-radius:12px;margin-top:14px">Track your order</a>') : '';
        var feeNote = pick ? '' : '<div style="margin-top:12px;padding:11px 12px;border:1px solid rgba(218,15,16,.55);border-left:4px solid #da0f10;border-radius:11px;background:rgba(218,15,16,.14);font-size:.92rem;font-weight:700;line-height:1.5;color:#f4f2ee">The delivery fee is set by the delivery rep and paid with the delivery.</div>';
        show('<div style="font-size:1.02rem;font-weight:800;margin-bottom:8px">Order received</div>' +
          row('Order number', '#' + r.code) +
          row('Order type', pick ? 'Pickup' : 'Delivery') +
          row('Total', r.total + ' LE') +
          row('Status', '<span style="color:#1f9d55">Confirmed</span>', true) +
          feeNote +
          '<p style="margin:12px 0 0">' + (pick ? 'Your order is confirmed and we are preparing it now. You pick it up at the restaurant, nothing is delivered to your address.' : 'Your order is confirmed and we are preparing it now. Nothing else you need to do.') + '</p>' + link +
          '<div style="margin-top:10px;font-size:.85rem;color:#9c9a96">That link opens your order status page. Keep it and come back any time to see where your order is.</div>');
        if (btn) { btn.disabled = false; btn.textContent = 'Order sent'; }
      } else {
        sending = false;
        fail(r);
        if (btn) { btn.disabled = false; btn.textContent = 'Send order'; }
      }
    }).catch(function () {
      if (done) return;
      done = true;
      clearTimeout(timer);
      sending = false;
      fail({error:'network'});
    });
  }, true);
})();
/* Keep the last order visible after a refresh (localStorage) */
(function () {
  var API = 'https://sensei-sushi-api.sherifebrahim662.workers.dev';
  var KIND = 'order';
  var FORM = 'orderform';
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
