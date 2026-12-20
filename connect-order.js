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

  document.addEventListener('submit', function (e) {
    if (e.target !== form) return;
    e.preventDefault();
    e.stopPropagation();
    if (sending) return;

    if (!form.reportValidity()) return;
    var items = collect();
    if (!items.length) return;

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
      show('This is taking longer than usual. If no confirmation appears, <a href="https://wa.me/' + WA + '" style="color:#fff">send your order on WhatsApp</a>.');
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
      if (r && r.ok) {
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
        if (btn) { btn.disabled = false; btn.textContent = 'Send order'; }
        fallbackWhatsApp();
      }
    }).catch(function () {
      if (done) return;
      done = true;
      clearTimeout(timer);
      sending = false;
      fallbackWhatsApp();
    });
  }, true);
})();

