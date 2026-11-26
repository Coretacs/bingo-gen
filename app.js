/* UI: Formular lesen, Vorschau anzeigen, PDF erzeugen. */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const els = {
    form: $('settings'), min: $('min'), max: $('max'), size: $('size'), count: $('count'),
    freeCenter: $('freeCenter'), sayings: $('sayings'), design: $('design'), title: $('title'), perPage: $('perPage'),
    error: $('error'), status: $('status'), rangeInfo: $('rangeInfo'), preview: $('preview'),
    generate: $('generate'), shuffle: $('shuffle'),
  };

  function readSettings() {
    const num = (el) => (el.value.trim() === '' ? NaN : Number(el.value));
    return {
      min: num(els.min), max: num(els.max), size: Number(els.size.value), count: num(els.count),
      freeCenter: els.freeCenter.checked, sayings: els.sayings.checked, design: els.design.value,
      title: els.title.value.trim(), perPage: Number(els.perPage.value),
    };
  }

  function showError(msg) {
    els.error.textContent = msg || '';
    els.error.hidden = !msg;
    els.generate.disabled = !!msg;
  }

  function updateRangeInfo(s) {
    if (!Number.isInteger(s.min) || !Number.isInteger(s.max) || s.min >= s.max) { els.rangeInfo.textContent = ''; return; }
    const ranges = Bingo.columnRanges(s.min, s.max, s.size);
    const labels = s.size === 5 ? ['B', 'I', 'N', 'G', 'O'] : ranges.map((_, i) => `Sp. ${i + 1}`);
    els.rangeInfo.textContent = ranges.map((r, i) => `${labels[i]}: ${r.from}–${r.to}`).join(' · ');
  }

  function renderPreview(s) {
    const theme = BingoPdf.THEMES[s.design] || BingoPdf.THEMES.neutral;
    const card = Bingo.generateCard(s);
    const title = s.title || (s.size === 5 ? theme.defaultTitle5 : theme.defaultTitle);

    const root = document.createElement('div');
    root.className = 'card ' + s.design;
    if (title) {
      const t = document.createElement('div');
      t.className = 'card-title';
      t.textContent = title;
      root.appendChild(t);
    }
    const grid = document.createElement('div');
    grid.className = 'card-grid';
    grid.style.gridTemplateColumns = `repeat(${s.size}, 1fr)`;
    if (s.size === 5) {
      for (const ch of 'BINGO') {
        const h = document.createElement('div');
        h.className = 'head';
        h.textContent = ch;
        grid.appendChild(h);
      }
    }
    card.cells.forEach((row, r) => row.forEach((v, c) => {
      const d = document.createElement('div');
      if ((r + c) % 2) d.classList.add('alt');
      if (v === null) {
        d.classList.add('free');
        d.textContent = s.design === 'christmas' ? '🎄' : 'FREI';
      } else {
        d.textContent = v;
      }
      grid.appendChild(d);
    }));
    root.appendChild(grid);
    if (s.sayings) {
      const say = document.createElement('div');
      say.className = 'card-saying';
      say.textContent = window.SPRUECHE[Math.floor(Math.random() * window.SPRUECHE.length)];
      root.appendChild(say);
    }
    const foot = document.createElement('div');
    foot.className = 'card-foot';
    foot.textContent = 'Karte Nr. 1';
    root.appendChild(foot);

    els.preview.replaceChildren(root);
  }

  /** Verteilt die Sprüche gemischt; Wiederholung erst, wenn alle einmal dran waren. */
  function assignSayings(cards) {
    let pool = [];
    cards.forEach((card) => {
      if (pool.length === 0) {
        pool = window.SPRUECHE.slice();
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
      }
      card.saying = pool.pop();
    });
  }

  function refresh() {
    const s = readSettings();
    updateRangeInfo(s);
    const err = Bingo.validate(s);
    showError(err);
    els.status.textContent = '';
    if (!err) renderPreview(s);
  }

  function generatePdf(e) {
    e.preventDefault();
    const s = readSettings();
    const err = Bingo.validate(s);
    if (err) { showError(err); return; }
    if (!window.jspdf || !window.jspdf.jsPDF) {
      showError('Die PDF-Bibliothek konnte nicht geladen werden. Bitte Internetverbindung prüfen und Seite neu laden.');
      return;
    }
    els.generate.disabled = true;
    els.status.textContent = 'PDF wird erstellt …';
    // kurz warten, damit der Statustext angezeigt wird
    setTimeout(() => {
      try {
        const cards = Bingo.generateCards(s);
        if (s.sayings) assignSayings(cards);
        const doc = BingoPdf.build(window.jspdf.jsPDF, cards, s);
        doc.save(`bingo-${s.count}-karten-${s.size}x${s.size}.pdf`);
        const pages = Math.ceil(s.count / s.perPage);
        els.status.textContent = `Fertig: ${s.count} unterschiedliche Karten auf ${pages} Seite${pages === 1 ? '' : 'n'}.`;
      } catch (ex) {
        showError(ex.message);
        els.status.textContent = '';
      } finally {
        els.generate.disabled = !!Bingo.validate(readSettings());
      }
    }, 30);
  }

  els.form.addEventListener('input', refresh);
  els.form.addEventListener('change', refresh);
  els.form.addEventListener('submit', generatePdf);
  els.shuffle.addEventListener('click', refresh);
  refresh();
})();
