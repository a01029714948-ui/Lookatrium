/* ------------------------------------------------------------------
   Lookatrium — free quality-check request ("Send 1 product photo →
   get 3 free custom renders").

   Works on the landing page (/index.html) and inside the demo
   (/demo/index.html). Every element with [data-render-form] becomes a
   working form: it validates, then either POSTs to a form endpoint or
   falls back to opening the visitor's email app with the request
   already written (mailto:).

   ── TO SWITCH ON A REAL FORM BACKEND ──────────────────────────────
   Create a form at https://formspree.io (free tier is enough), then
   paste its endpoint below. Nothing else has to change.
       formEndpoint: 'https://formspree.io/f/xxxxxxxx'
   While it is empty, the form stays on the mailto: fallback.
   ------------------------------------------------------------------ */
(function () {
  'use strict';

  var CONFIG = {
    formEndpoint: '',                          // e.g. 'https://formspree.io/f/xxxxxxxx'
    fallbackEmail: 'a01029714948@gmail.com',   // where requests go while formEndpoint is empty
    subjectPrefix: 'Lookatrium — 3 free renders',
    replyWindow: 'within one business day'
  };
  window.LOOKATRIUM_CONFIG = CONFIG;

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function clean(value) { return (value || '').replace(/\s+/g, ' ').trim(); }

  function setError(form, message, field) {
    var box = form.querySelector('[data-rf-error]');
    if (box) {
      box.textContent = message;
      box.hidden = !message;
    }
    Array.prototype.forEach.call(form.querySelectorAll('.rf-input'), function (el) {
      el.classList.toggle('invalid', !!field && el === field);
    });
    if (field) field.focus();
  }

  function showSuccess(form, headline, message) {
    var body = form.querySelector('.rf-body');
    var done = form.querySelector('[data-rf-success]');
    if (body) body.hidden = true;
    if (done) {
      var h = done.querySelector('h4');
      var p = done.querySelector('p');
      if (h) h.textContent = headline;
      if (p) p.textContent = message;
      done.hidden = false;
    }
    var toast = form.getAttribute('data-rf-toast');
    if (toast && typeof window.lookatriumToast === 'function') window.lookatriumToast(toast);
  }

  function mailtoHref(payload) {
    var lines = [
      'Email: ' + payload.email,
      'Product photo link: ' + (payload.link || '(not added — see description)'),
      'Product description: ' + (payload.note || '(not added)'),
      'Sent from: ' + payload.page
    ];
    var subject = CONFIG.subjectPrefix + (payload.product ? ' · ' + payload.product : '');
    return 'mailto:' + CONFIG.fallbackEmail +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(lines.join('\r\n'));
  }

  function handleSubmit(form, event) {
    event.preventDefault();
    var emailEl = form.querySelector('[name="email"]');
    var linkEl = form.querySelector('[name="link"]');
    var noteEl = form.querySelector('[name="note"]');
    var submit = form.querySelector('.rf-submit');

    var email = clean(emailEl && emailEl.value);
    var link = clean(linkEl && linkEl.value);
    var note = clean(noteEl && noteEl.value);

    if (!EMAIL_RE.test(email)) {
      setError(form, 'Please add a valid email so we can send the renders back.', emailEl);
      return;
    }
    if (!link && !note) {
      setError(form, 'Add a link to the product photo, or describe the item — either one is enough.', linkEl || noteEl);
      return;
    }
    if (link && !/^https?:\/\/.+/i.test(link) && !/^[\w.\-]+\.[a-z]{2,}\//i.test(link)) {
      setError(form, 'That photo link looks incomplete — paste the full address, starting with https://', linkEl);
      return;
    }
    setError(form, '');

    var payload = {
      email: email,
      link: link,
      note: note,
      page: form.getAttribute('data-source') || location.pathname,
      product: form.getAttribute('data-product') || ''
    };

    if (!CONFIG.formEndpoint) {
      // mailto: fallback — the visitor's own email app sends it.
      window.location.href = mailtoHref(payload);
      showSuccess(
        form,
        'Almost there — press send.',
        'Your email app should now be open with the request filled in. Send it and we will reply to ' +
        email + ' with 3 custom renders ' + CONFIG.replyWindow + '. Nothing opened? Email ' +
        CONFIG.fallbackEmail + ' directly.'
      );
      return;
    }

    if (submit) { submit.disabled = true; }
    fetch(CONFIG.formEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      showSuccess(
        form,
        'Photo request received.',
        'We will email 3 custom renders to ' + email + ' ' + CONFIG.replyWindow +
        '. No account or payment is involved — just reply to that email if anything changes.'
      );
    }).catch(function () {
      if (submit) { submit.disabled = false; }
      setError(
        form,
        'The form could not send just now. Email ' + CONFIG.fallbackEmail +
        ' with your photo link and we will pick it up from there.'
      );
    });
  }

  function wire(form) {
    form.addEventListener('submit', function (event) { handleSubmit(form, event); });

    var reset = form.querySelector('.rf-reset');
    if (reset) {
      reset.addEventListener('click', function () {
        var body = form.querySelector('.rf-body');
        var done = form.querySelector('[data-rf-success]');
        if (body) body.hidden = false;
        if (done) done.hidden = true;
        form.reset();
        setError(form, '');
      });
    }

    Array.prototype.forEach.call(form.querySelectorAll('.rf-input'), function (el) {
      el.addEventListener('input', function () {
        if (el.classList.contains('invalid')) setError(form, '');
      });
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-render-form]'), wire);

  /* ---- Optional modal wrapper ([data-open-render]) ------------------ */
  function openRenderModal(trigger) {
    var modal = document.getElementById('renderModal');
    if (!modal) return;
    modal.hidden = false;
    if (modal.animate) { modal.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 }); }
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';

    var prefill = trigger && trigger.getAttribute('data-prefill');
    var product = trigger && trigger.getAttribute('data-product');
    if (prefill) {
      var form = modal.querySelector('[data-render-form]');
      var note = form && form.querySelector('[name="note"]');
      if (note && !note.value.trim()) note.value = prefill;
      if (form && product) form.setAttribute('data-product', product);
    }
    var first = modal.querySelector('.rf-input');
    if (first) window.setTimeout(function () { first.focus(); }, 60);
  }

  function closeRenderModal() {
    var modal = document.getElementById('renderModal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.hidden = true;
    document.body.style.overflow = '';
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-open-render]'), function (btn) {
    btn.addEventListener('click', function (event) {
      event.preventDefault();
      openRenderModal(btn);
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-close-render]'), function (btn) {
    btn.addEventListener('click', closeRenderModal);
  });
  var renderModal = document.getElementById('renderModal');
  if (renderModal) {
    renderModal.addEventListener('click', function (event) {
      if (event.target === renderModal) closeRenderModal();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !renderModal.hidden) closeRenderModal();
    });
  }
})();
