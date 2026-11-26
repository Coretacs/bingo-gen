/*
 * PDF-Ausgabe der Bingo-Karten mit jsPDF (Vektorgrafik, A4 hochkant).
 * Browser: window.BingoPdf.build(jsPDF, cards, options)
 */
(function (root) {
  'use strict';

  const PAGE_W = 210;
  const PAGE_H = 297;
  const MM_TO_PT = 2.835;

  const THEMES = {
    neutral: {
      defaultTitle5: '',
      defaultTitle: 'BINGO',
      pageBg: null,
      cardBg: [255, 255, 255],
      frame: [40, 40, 40],
      frameInner: null,
      headerFill: [40, 40, 40],
      headerText: [255, 255, 255],
      titleText: [30, 30, 30],
      grid: [60, 60, 60],
      cellFillA: [255, 255, 255],
      cellFillB: [255, 255, 255],
      number: [20, 20, 20],
      freeFill: [225, 225, 225],
      footer: [130, 130, 130],
    },
    christmas: {
      defaultTitle5: 'Weihnachts-Bingo',
      defaultTitle: 'Weihnachts-Bingo',
      cardBg: [255, 251, 242],
      frame: [178, 34, 34],
      frameInner: [212, 175, 55],
      headerFill: [178, 34, 34],
      headerText: [255, 255, 255],
      titleText: [22, 101, 52],
      grid: [22, 101, 52],
      cellFillA: [255, 255, 255],
      cellFillB: [238, 247, 240],
      number: [20, 60, 35],
      freeFill: [255, 255, 255],
      footer: [150, 110, 80],
    },
  };

  const HEADER_5 = ['B', 'I', 'N', 'G', 'O'];

  // ---------- Deko-Elemente ----------

  function star(doc, cx, cy, r, color) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r : r * 0.42;
      pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
    }
    const rel = [];
    for (let i = 1; i < pts.length; i++) rel.push([pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]]);
    doc.setFillColor(...color);
    doc.lines(rel, pts[0][0], pts[0][1], [1, 1], 'F', true);
  }

  function snowflake(doc, cx, cy, r, color) {
    doc.setDrawColor(...color);
    doc.setLineWidth(Math.max(0.2, r * 0.12));
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const ex = cx + r * Math.cos(a), ey = cy + r * Math.sin(a);
      doc.line(cx, cy, ex, ey);
      // kleine Äste
      const bx = cx + r * 0.6 * Math.cos(a), by = cy + r * 0.6 * Math.sin(a);
      for (const d of [-0.6, 0.6]) {
        doc.line(bx, by, bx + r * 0.3 * Math.cos(a + d), by + r * 0.3 * Math.sin(a + d));
      }
    }
  }

  function tree(doc, cx, cy, s) {
    // s = verfügbare Höhe
    const green = [22, 120, 60];
    doc.setFillColor(...green);
    const tiers = [
      { top: cy - s * 0.38, bottom: cy - s * 0.08, w: s * 0.42 },
      { top: cy - s * 0.22, bottom: cy + s * 0.12, w: s * 0.58 },
      { top: cy - s * 0.04, bottom: cy + s * 0.3, w: s * 0.74 },
    ];
    for (const t of tiers) {
      doc.triangle(cx, t.top, cx - t.w / 2, t.bottom, cx + t.w / 2, t.bottom, 'F');
    }
    doc.setFillColor(120, 72, 40);
    doc.rect(cx - s * 0.06, cy + s * 0.3, s * 0.12, s * 0.12, 'F');
    // Kugeln
    const balls = [[-0.12, 0.0, [212, 175, 55]], [0.14, 0.08, [178, 34, 34]], [-0.18, 0.22, [178, 34, 34]], [0.2, 0.24, [212, 175, 55]], [0.02, 0.18, [255, 255, 255]]];
    for (const [dx, dy, c] of balls) {
      doc.setFillColor(...c);
      doc.circle(cx + dx * s, cy + dy * s, s * 0.035, 'F');
    }
    star(doc, cx, cy - s * 0.4, s * 0.1, [212, 175, 55]);
  }

  // ---------- Karte ----------

  function drawCard(doc, card, box, opts, theme) {
    const size = card.cells.length;
    const title = opts.title !== undefined && opts.title !== ''
      ? opts.title
      : (size === 5 ? theme.defaultTitle5 : theme.defaultTitle);
    const showHeader = size === 5;

    const pad = Math.min(box.w, box.h) * 0.05;
    const titleU = title ? 0.85 : 0;
    const headerU = showHeader ? 0.85 : 0;
    const footerU = 0.4;
    const totalU = titleU + headerU + size + footerU;
    const cell = Math.min((box.w - 2 * pad) / size, (box.h - 2 * pad) / totalU);

    const gridW = cell * size;
    const contentH = cell * totalU;
    const x0 = box.x + (box.w - gridW) / 2;
    const y0 = box.y + (box.h - contentH) / 2;

    // Rahmen / Hintergrund
    const fx = x0 - pad * 0.6, fy = y0 - pad * 0.6;
    const fw = gridW + pad * 1.2, fh = contentH + pad * 1.2;
    const radius = cell * 0.18;
    doc.setFillColor(...theme.cardBg);
    doc.setDrawColor(...theme.frame);
    doc.setLineWidth(cell * 0.06);
    doc.roundedRect(fx, fy, fw, fh, radius, radius, 'FD');
    if (theme.frameInner) {
      doc.setDrawColor(...theme.frameInner);
      doc.setLineWidth(cell * 0.025);
      const ins = cell * 0.09;
      doc.roundedRect(fx + ins, fy + ins, fw - 2 * ins, fh - 2 * ins, radius * 0.7, radius * 0.7, 'S');
    }

    let y = y0;

    // Titel
    if (title) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...theme.titleText);
      let fs = cell * titleU * 0.62 * MM_TO_PT;
      doc.setFontSize(fs);
      const maxW = gridW - (opts.design === 'christmas' ? cell * 1.4 : 0);
      while (doc.getTextWidth(title) > maxW && fs > 6) { fs -= 0.5; doc.setFontSize(fs); }
      const cy = y + cell * titleU / 2;
      doc.text(title, x0 + gridW / 2, cy, { align: 'center', baseline: 'middle' });
      if (opts.design === 'christmas') {
        const tw = doc.getTextWidth(title);
        const off = Math.min(gridW / 2 - cell * 0.35, tw / 2 + cell * 0.4);
        snowflake(doc, x0 + gridW / 2 - off, cy, cell * 0.25, [70, 130, 180]);
        snowflake(doc, x0 + gridW / 2 + off, cy, cell * 0.25, [70, 130, 180]);
      }
      y += cell * titleU;
    }

    // Kopfzeile B I N G O
    if (showHeader) {
      const hh = cell * headerU;
      doc.setFillColor(...theme.headerFill);
      doc.rect(x0, y, gridW, hh, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...theme.headerText);
      doc.setFontSize(hh * 0.7 * MM_TO_PT);
      HEADER_5.forEach((ch, i) => {
        doc.text(ch, x0 + cell * i + cell / 2, y + hh / 2, { align: 'center', baseline: 'middle' });
      });
      y += hh;
    }

    // Zellen
    const longest = Math.max(...card.cells.flat().filter((v) => v !== null).map((v) => String(v).length));
    const numFs = cell * (longest >= 4 ? 0.34 : longest === 3 ? 0.42 : 0.5) * MM_TO_PT;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cx = x0 + c * cell, cy = y + r * cell;
        const v = card.cells[r][c];
        doc.setFillColor(...(v === null ? theme.freeFill : ((r + c) % 2 ? theme.cellFillB : theme.cellFillA)));
        doc.rect(cx, cy, cell, cell, 'F');
        if (v === null) {
          if (opts.design === 'christmas') {
            tree(doc, cx + cell / 2, cy + cell * 0.46, cell * 0.9);
          } else {
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(...theme.number);
            doc.setFontSize(cell * 0.28 * MM_TO_PT);
            doc.text('FREI', cx + cell / 2, cy + cell / 2, { align: 'center', baseline: 'middle' });
          }
        } else {
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(...theme.number);
          doc.setFontSize(numFs);
          doc.text(String(v), cx + cell / 2, cy + cell / 2, { align: 'center', baseline: 'middle' });
        }
      }
    }
    // Gitterlinien
    doc.setDrawColor(...theme.grid);
    doc.setLineWidth(cell * 0.02);
    for (let i = 0; i <= size; i++) {
      doc.line(x0 + i * cell, y, x0 + i * cell, y + gridW);
      doc.line(x0, y + i * cell, x0 + gridW, y + i * cell);
    }
    doc.setLineWidth(cell * 0.04);
    doc.rect(x0, y, gridW, gridW, 'S');
    y += gridW;

    // Fußzeile: Kartennummer
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...theme.footer);
    doc.setFontSize(Math.max(6, cell * footerU * 0.55 * MM_TO_PT));
    doc.text(`Karte Nr. ${card.number}`, x0 + gridW, y + cell * footerU * 0.6, { align: 'right', baseline: 'middle' });
    if (opts.design === 'christmas') {
      star(doc, x0 + cell * 0.12, y + cell * footerU * 0.6, cell * 0.1, [212, 175, 55]);
      star(doc, x0 + cell * 0.38, y + cell * footerU * 0.6, cell * 0.07, [178, 34, 34]);
      star(doc, x0 + cell * 0.6, y + cell * footerU * 0.6, cell * 0.1, [22, 101, 52]);
    }
  }

  // ---------- Seitenlayout ----------

  function slots(perPage) {
    const m = 8; // Rand innerhalb jedes Feldes
    const grid = perPage === 1 ? [1, 1] : perPage === 2 ? [1, 2] : [2, 2];
    const [cols, rows] = grid;
    const w = PAGE_W / cols, h = PAGE_H / rows;
    const out = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) out.push({ x: c * w + m, y: r * h + m, w: w - 2 * m, h: h - 2 * m });
    }
    return { boxes: out, cols, rows };
  }

  function cutLines(doc, cols, rows) {
    doc.setDrawColor(180, 180, 180);
    doc.setLineWidth(0.2);
    doc.setLineDashPattern([2, 2], 0);
    for (let c = 1; c < cols; c++) doc.line((PAGE_W / cols) * c, 0, (PAGE_W / cols) * c, PAGE_H);
    for (let r = 1; r < rows; r++) doc.line(0, (PAGE_H / rows) * r, PAGE_W, (PAGE_H / rows) * r);
    doc.setLineDashPattern([], 0);
  }

  /**
   * @param jsPDF   Konstruktor
   * @param cards   Ergebnis von Bingo.generateCards
   * @param opts    { design: 'neutral'|'christmas', perPage: 1|2|4, title?: string }
   */
  function build(jsPDF, cards, opts) {
    const theme = THEMES[opts.design] || THEMES.neutral;
    const perPage = [1, 2, 4].includes(opts.perPage) ? opts.perPage : 2;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const { boxes, cols, rows } = slots(perPage);
    cards.forEach((card, i) => {
      const slot = i % perPage;
      if (slot === 0) {
        if (i > 0) doc.addPage();
        if (perPage > 1) cutLines(doc, cols, rows);
      }
      drawCard(doc, card, boxes[slot], opts, theme);
    });
    doc.setProperties({ title: 'Bingo-Karten', creator: 'Bingo-Generator' });
    return doc;
  }

  const api = { build, THEMES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BingoPdf = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
