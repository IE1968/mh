// Galerie der Maschinenseiten: Vorschaubild anklicken, Hauptbild wechselt
document.querySelectorAll('[data-galerie]').forEach(g => {
  const gross = g.querySelector('.gross img'), text = g.querySelector('figcaption'), links = [...g.querySelectorAll('.streifen a')];
  links.forEach((a, i) => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey) return; e.preventDefault(); const k = a.querySelector('img');
    gross.removeAttribute('srcset'); gross.src = a.href; gross.alt = k.alt; gross.width = k.width; gross.height = k.height;
    text.textContent = `Bild ${i + 1} von ${links.length}: ${k.alt}`;
    links.forEach(l => l.removeAttribute('aria-current')); a.setAttribute('aria-current', 'true');
    g.dispatchEvent(new CustomEvent('bildwechsel'));
  }));
});
// Menü schließen, Datenblatt drucken, Maschinenliste filtern
(() => {
  const menue = document.querySelector('.menue');
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menue?.open) { menue.open = false; menue.querySelector('summary').focus(); } });
  document.addEventListener('click', e => { if (menue?.open && !menue.contains(e.target)) menue.open = false; });
  const druck = document.querySelector('.druck'); if (druck) { druck.hidden = false; druck.addEventListener('click', () => print()); }
  const f = document.querySelector('.filter'); if (!f) return;
  f.hidden = false;
  const ul = document.querySelector('.karten'), karten = [...ul.children], leer = document.querySelector('.leer'), treffer = document.querySelector('.treffer');
  const q = new URLSearchParams(location.search);
  for (const e of f.elements) if (e.name && q.has(e.name)) { e.value = q.get(e.name); if (e.selectedIndex === -1) e.value = ''; }
  const zeige = merken => {
    const woerter = f.elements.suche.value.toLowerCase().split(/\s+/).filter(Boolean), art = f.elements.art.value, her = f.elements.hersteller.value, sort = f.elements.sort.value;
    let n = 0;
    for (const k of karten) { const d = k.dataset; k.hidden = !((!art || d.art === art) && (!her || d.hersteller === her) && woerter.every(w => d.text.includes(w))); if (!k.hidden) n++; }
    ul.append(...(sort ? [...karten].sort((a, b) => (sort === 'neu' ? -1 : 1) * (a.dataset.jahr - b.dataset.jahr)) : karten));
    treffer.textContent = n === karten.length ? `${n} Maschinen` : `${n} von ${karten.length} Maschinen`; ul.hidden = !n; leer.hidden = !!n;
    if (merken) { const p = new URLSearchParams([...new FormData(f)].filter(([, v]) => v)); try { history.replaceState(null, '', p.size ? '?' + p : location.pathname); } catch {} }
  };
  f.addEventListener('input', () => zeige(true)); f.addEventListener('submit', e => { e.preventDefault(); zeige(true); });
  leer.querySelector('button').addEventListener('click', () => { f.reset(); for (const e of f.elements) if (e.name) e.value = ''; zeige(true); f.elements.suche.focus(); });
  zeige();
})();
