// Formulare: Prüfung im Browser, Versand über senden.php. Klappt der Versand nicht,
// bekommt der Besucher seinen Text als fertige E-Mail. Keine Eingabe geht verloren.
(() => {
  const EMPF = 'info@mh-me.de';
  const q = new URLSearchParams(location.search);
  for (const f of document.querySelectorAll('form[data-formular]')) {
    for (const [k, v] of q) { const e = f.elements[k]; if (e && 'value' in e && e.type !== 'hidden' && e.type !== 'checkbox' && k !== 'website') e.value = v.slice(0, 200); }
    f.noValidate = true;
    const status = f.querySelector('.form-status');
    const text = e => e.validity.valueMissing ? (e.type === 'checkbox' ? 'Bitte bestätigen Sie die Einwilligung.' : 'Bitte ausfüllen.')
      : e.validity.typeMismatch ? 'Bitte eine vollständige E-Mail-Adresse eingeben, zum Beispiel name@firma.de.'
      : e.validity.rangeUnderflow || e.validity.rangeOverflow || e.validity.badInput ? 'Bitte ein Jahr mit vier Ziffern eingeben.' : 'Bitte prüfen Sie diese Angabe.';
    const pruefe = e => {
      const m = document.getElementById(e.id + '-fehler'); if (!m) return true;
      const ok = e.checkValidity(); m.textContent = ok ? '' : text(e);
      ok ? e.removeAttribute('aria-invalid') : e.setAttribute('aria-invalid', 'true'); return ok;
    };
    const felder = [...f.elements].filter(e => e.name && e.type !== 'hidden' && e.name !== 'website');
    felder.forEach(e => e.addEventListener(e.type === 'checkbox' ? 'change' : 'blur', () => { if (e.value || e.hasAttribute('aria-invalid')) pruefe(e); }));
    const alsText = () => felder.filter(e => e.type !== 'checkbox' && e.value.trim()).map(e => {
      const l = f.querySelector(`label[for="${e.id}"]`); return (l ? l.firstChild.textContent.trim() : e.name) + ': ' + e.value.trim(); }).join('\n');
    const zeige = (art, titel, satz, notfall) => {
      status.className = 'form-status ' + art; status.replaceChildren();
      const h = document.createElement('strong'); h.textContent = titel; const p = document.createElement('p'); p.textContent = satz; status.append(h, p);
      if (notfall) {
        const worum = f.dataset.formular === 'ankauf' ? 'Ankauf' : 'Anfrage: ' + (f.elements.maschine?.value || 'Maschine');
        const a = document.createElement('a'); a.className = 'knopf'; a.textContent = 'Als E-Mail öffnen';
        a.href = `mailto:${EMPF}?subject=${encodeURIComponent(worum)}&body=${encodeURIComponent(alsText())}`;
        const b = document.createElement('button'); b.type = 'button'; b.className = 'knopf zweit'; b.textContent = 'Text kopieren';
        b.onclick = async () => { try { await navigator.clipboard.writeText(alsText()); b.textContent = 'Text kopiert'; } catch { b.textContent = 'Kopieren nicht möglich'; } };
        const d = document.createElement('div'); d.className = 'knopfreihe'; d.append(a, b); status.append(d);
      }
      status.focus();
    };
    f.addEventListener('submit', async ev => {
      ev.preventDefault();
      const falsch = felder.filter(e => !pruefe(e));
      if (falsch.length) { const d = falsch[0].closest('details'); if (d) d.open = true; falsch[0].focus(); return; }
      const k = f.querySelector('[type=submit]'); const alt = k.textContent; k.disabled = true; k.textContent = 'Wird gesendet …';
      let ok = false, grund = '';
      try {
        const r = await fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } });
        const a = await r.json(); ok = r.ok && a.ok === true; grund = a.grund || '';
      } catch { /* Netz- oder Serverfehler: unten wird der E-Mail-Weg angeboten */ }
      k.disabled = false; k.textContent = alt;
      if (ok) { zeige('gut', 'Ihre Nachricht ist angekommen.', 'Wir melden uns unverzüglich bei Ihnen.'); f.reset(); }
      else if (grund === 'wartezeit') zeige('schlecht', 'Einen Moment bitte.', 'Von Ihrem Anschluss kam gerade schon eine Nachricht. Bitte senden Sie in einer halben Minute noch einmal.');
      else zeige('schlecht', 'Das Senden hat nicht geklappt.', 'Ihre Angaben sind noch da. Schicken Sie uns den fertigen Text einfach per E-Mail oder rufen Sie an: +49 (0) 1520 9857925.', true);
    });
  }
  // Karte erst nach Klick laden
  const k = document.querySelector('[data-karte]');
  if (k) k.addEventListener('click', () => {
    const i = document.createElement('iframe'); i.title = 'Google-Karte: Klompenweg 8, 41363 Jüchen'; i.src = k.dataset.karte; i.loading = 'lazy'; i.referrerPolicy = 'no-referrer-when-downgrade';
    k.closest('.karte').replaceChildren(i); });
})();
