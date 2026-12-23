// Turns finished playthroughs into CSV files, PDF reports and skill averages.
// A run: { id, g, who, t0, t1, act, sc: {scenario: [[score, answer index, seconds, feedback seconds], ...]}, ck: {station: [tries, first answer index, seconds]} }
window.REPORTS = (() => {
  const LV = () => ({ k: window.KINDER, ...window.LEVELS_DATA });
  const gname = g => window.GRADES.find(x => x.id === g)?.name || g;
  const pad = n => String(n).padStart(2, '0');
  const stamp = t => { if (!t) return ''; const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };

  const decisions = r => (LV()[r.g]?.scenarios || []).flatMap(s => (r.sc[s.id] || []).map((a, n) => { const q = s.qs[n]; return { s, n, q, score: a[0], pick: q.o[a[1]]?.t ?? '', best: q.o.find(o => o.s === 4).t, sec: a[2], fb: a[3] }; }));
  const checks = r => (LV()[r.g]?.stations || []).filter(s => s.check && r.ck[s.id]).map(s => { const [n, first, sec] = r.ck[s.id]; return { s, tries: n, first: first == null ? '' : s.check.o[first], right: s.check.o[s.check.a], sec }; });
  const sum = r => { const d = decisions(r), c = checks(r); const cu = Object.values(r.cu || {}); return { cues: cu.length, cuesOk: cu.filter(x => x[1]).length, score: d.reduce((a, x) => a + x.score, 0), max: d.length * 4, first: c.filter(x => x.tries === 1).length, checks: c.length, min: r.act ? Math.max(1, Math.round(r.act / 60)) : null }; };
  const skills = runs => { const m = {}; runs.flatMap(decisions).forEach(d => { (m[d.q.tag] ||= []).push(d.score); }); return Object.entries(m).map(([tag, v]) => ({ tag, n: v.length, avg: v.reduce((a, b) => a + b, 0) / v.length })).sort((a, b) => a.avg - b.avg); };

  // ---- CSV ----
  const cell = v => { v = v == null ? '' : v; if (typeof v === 'string') { if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; if (/[",\n\r]/.test(v)) v = `"${v.replace(/"/g, '""')}"`; } return v; };
  const csv = rows => '\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
  const summaryCSV = runs => { const tags = skills(runs).map(s => s.tag).sort();
    return csv([['run_id', 'name_or_id', 'school', 'grade_level', 'started', 'finished', 'active_minutes', 'scenario_score', 'scenario_max', 'scenario_percent', 'checks_right_first_try', 'checks_total', 'cues_read_right', 'cues_total', 'rushed_prompts', ...tags.map(t => 'avg_' + t.toLowerCase().replace(/\W+/g, '_'))],
      ...runs.map(r => { const s = sum(r), k = Object.fromEntries(skills([r]).map(x => [x.tag, x.avg])); return [r.id, r.who || 'Unnamed', r.school || '', gname(r.g), stamp(r.t0), stamp(r.t1), s.min, s.score, s.max, Math.round(s.score / s.max * 1000) / 10, s.first, s.checks, s.cues ? s.cuesOk : '', s.cues || '', r.rush ?? '', ...tags.map(t => k[t] == null ? '' : Math.round(k[t] * 100) / 100)]; })]); };
  const detail = runs => [['run_id', 'name_or_id', 'school', 'grade_level', 'finished', 'item_type', 'item', 'item_number', 'skill', 'handbook_section', 'question', 'answer_chosen', 'score', 'max_score', 'best_answer', 'attempts', 'seconds_to_answer', 'seconds_on_feedback'],
    ...runs.flatMap(r => { const h = [r.id, r.who || 'Unnamed', r.school || '', gname(r.g), stamp(r.t1)];
      return [...checks(r).map(c => [...h, 'handbook_check', c.s.name, 1, 'Handbook knowledge', c.s.check.ref, c.s.check.q, c.first, c.tries === 1 ? 1 : 0, 1, c.right, c.tries, c.sec, '']),
        ...Object.entries(r.cu || {}).filter(([, c]) => window.CUES[c[0]]).map(([id, c]) => { const q = window.CUES[c[0]], L = { wait: 'Keep waiting', help: 'Help now' }, st = LV()[r.g].stations.find(s => s.id === id); return [...h, 'student_cue', st?.name || id, 1, 'Reading the student', q[3], q[1].replaceAll('{kid}', st?.kid || 'The student'), c[1] ? L[q[0]] : L[q[0] === 'wait' ? 'help' : 'wait'], c[1], 1, L[q[0]], 1, c[2], '']; }),
        ...decisions(r).map(d => [...h, 'scenario', d.s.title, d.n + 1, d.q.tag, d.q.ref, d.q.q, d.pick, d.score, 4, d.best, 1, d.sec, d.fb])]; })];
  const detailCSV = runs => csv(detail(runs));

  const openCSV = list => csv([['name_or_id', 'school', 'grade_level', 'last_played', 'students_independent', 'students_total', 'scenarios_done', 'scenarios_total', 'stations_open', 'newest_station', 'active_minutes', 'rushed_prompts'], ...list.map(o => [o.who || 'Unnamed', o.school || '', gname(o.g), stamp(o.t1), o.ind, 8, o.sc, 3, o.open, LV()[o.g].stations[o.open - 1]?.name || '', o.act, o.rush])]);

  // ---- Excel ----
  let xl;
  const excel = () => xl ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js'; s.onload = () => ok(window.ExcelJS); s.onerror = () => { xl = null; no(new Error('Excel library did not load')); }; document.head.append(s); });
  const when = t => { if (!t) return ''; const d = new Date(t); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes())); };   // Excel has no time zones, so keep local clock time
  async function workbook(runs, opn, scope) {
    const X = await excel(), wb = new X.Workbook(); wb.creator = 'Para Elementary'; wb.created = new Date();
    const P = '0%', D = 'mmm d, yyyy h:mm AM/PM', NAVY = 'FF16365F', RED = 'FFF8D9D2', wrap = { wrapText: true, vertical: 'top' };
    // cols: [heading, width, number format, wrap text]
    const sheet = (name, cols, rows) => {
      const ws = wb.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }], pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
      ws.columns = cols.map(([header, width, numFmt, w]) => ({ header, width, style: { ...(numFmt ? { numFmt } : {}), alignment: w ? wrap : { vertical: 'top' } } }));
      rows.forEach(r => ws.addRow(r.map(v => v === '' || v === undefined ? null : v)));
      const h = ws.getRow(1); h.height = 48; h.eachCell(c => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; c.alignment = { wrapText: true, vertical: 'middle' }; });
      if (rows.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: rows.length + 1, column: cols.length } };
      return ws;
    };
    const S = runs.map(sum), sk = skills(runs), tot = (a, f) => a.reduce((x, y) => x + f(y), 0), frac = (a, b) => b ? a / b : '';
    const ppl = {}, person = r => ppl[`${r.school}|${(r.who || '').toLowerCase()}`] ||= { who: r.who || 'Unnamed', school: r.school || '', s: [], runs: [], open: 0, last: 0 };
    runs.forEach((r, i) => { const p = person(r); p.s.push(S[i]); p.runs.push(r); p.last = Math.max(p.last, r.t1); });
    opn.forEach(o => { const p = person(o); p.open++; p.last = Math.max(p.last, o.t1); });
    const people = Object.values(ppl).sort((a, b) => a.school.localeCompare(b.school) || a.who.localeCompare(b.who, undefined, { numeric: true }));

    const o = wb.addWorksheet('Overview', { pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } }); o.columns = [{ width: 38 }, { width: 24 }, { width: 60 }];
    o.addRow(['Para Elementary results']).font = { bold: true, size: 18, color: { argb: NAVY } };
    o.addRow([scope[0].toUpperCase() + scope.slice(1)]); o.addRow([`Made ${stamp(Date.now())}`]); o.addRow([]);
    const line = (a, b, f, c) => { const r = o.addRow([a, b === '' ? 'No data yet' : b, c || null]); r.getCell(1).font = { bold: true }; r.getCell(2).alignment = { horizontal: 'left' }; if (f) r.getCell(2).numFmt = f; r.getCell(3).alignment = wrap; };
    line('People', people.length); line('Classrooms finished', runs.length); line('Classrooms in progress', opn.length);
    line('Average scenario score', frac(tot(S, s => s.score), tot(S, s => s.max)), P, 'Special scenarios, scored 1 to 4 on each decision');
    line('Handbook checks right first time', frac(tot(S, s => s.first), tot(S, s => s.checks)), P);
    line('Student cues read correctly', frac(tot(S, s => s.cuesOk), tot(S, s => s.cues)), P, 'Knowing when to wait and when to step in');
    line('Rushed prompts per finished classroom', frac(tot(runs, r => r.rush || 0), runs.length), '0.0');
    if (sk[0]) line('Lowest-scoring skill', sk[0].tag, '', `Average ${sk[0].avg.toFixed(1)} of 4, from ${sk[0].n} answer${sk[0].n === 1 ? '' : 's'}`);
    o.addRow([]); o.addRow(['Please read']).font = { bold: true, color: { argb: NAVY } };
    ['These are training results, not a formal evaluation. The scores have not been validated for judging staff.', 'Averages based on only a few answers can swing widely. Check the number of answers before drawing conclusions.', 'Contains staff information. Share it only with people who need it. In a small group, people may be recognizable even without names.'].forEach(s => { const r = o.addRow([s]); o.mergeCells(r.number, 1, r.number, 3); r.getCell(1).alignment = wrap; r.height = 32; });

    const ks = sheet('Skills', [['Skill', 28], ['Average score (of 4)', 16, '0.00'], ['Answers', 12], ['Best practice answers', 16, P]], sk.map(k => { const v = runs.flatMap(decisions).filter(d => d.q.tag === k.tag); return [k.tag, k.avg, k.n, v.filter(d => d.score === 4).length / v.length]; }));
    ks.eachRow((r, i) => { if (i > 1 && r.getCell(2).value < 3) r.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: RED } }; });
    if (sk.length) { ks.addRow([]); ks.addRow(['Shaded averages are under 3.']); }
    sheet('People', [['Name or ID', 26], ['School', 26], ['Classrooms finished', 13], ['In progress', 11], ['Grades finished', 34, '', 1], ['Average scenario score', 14, P], ['Checks right first time', 14, P], ['Cues read correctly', 13, P], ['Rushed prompts', 12], ['Active minutes', 11], ['Last played', 22, D]],
      people.map(p => [p.who, p.school, p.s.length, p.open, [...new Set(p.runs.map(r => gname(r.g)))].join(', '), frac(tot(p.s, s => s.score), tot(p.s, s => s.max)), frac(tot(p.s, s => s.first), tot(p.s, s => s.checks)), frac(tot(p.s, s => s.cuesOk), tot(p.s, s => s.cues)), p.runs.length ? tot(p.runs, r => r.rush || 0) : '', p.s.length ? tot(p.s, s => s.min || 0) : '', when(p.last)]));
    sheet('Finished classrooms', [['Name or ID', 26], ['School', 26], ['Grade', 18], ['Finished', 22, D], ['Active minutes', 11], ['Scenario points', 11], ['Points possible', 11], ['Scenario score', 11, P], ['Checks right first time', 13], ['Checks total', 10], ['Cues read correctly', 12], ['Cues total', 10], ['Rushed prompts', 11]],
      runs.map((r, i) => { const s = S[i]; return [r.who || 'Unnamed', r.school, gname(r.g), when(r.t1), s.min ?? '', s.score, s.max, frac(s.score, s.max), s.first, s.checks, s.cues ? s.cuesOk : '', s.cues || '', r.rush ?? '']; }));
    const kind = { handbook_check: 'Handbook check', student_cue: 'Student cue', scenario: 'Special scenario' };
    sheet('Every answer', [['Name or ID', 22], ['School', 22], ['Grade', 16], ['Type', 16], ['Station or scenario', 24, '', 1], ['Question number', 10], ['Skill', 22], ['Handbook section', 10], ['Question', 55, '', 1], ['Answer chosen', 45, '', 1], ['Score', 8], ['Out of', 8], ['Best answer', 45, '', 1], ['Tries', 7], ['Seconds to answer', 10], ['Seconds on feedback', 10]],
      detail(runs).slice(1).map(d => [d[1], d[2], d[3], kind[d[5]], ...d.slice(6)]));
    sheet('In progress', [['Name or ID', 26], ['School', 26], ['Grade', 18], ['Last played', 22, D], ['Students independent (of 8)', 14], ['Scenarios done (of 3)', 13], ['Newest station', 22], ['Active minutes', 11], ['Rushed prompts', 11]],
      opn.map(x => [x.who || 'Unnamed', x.school, gname(x.g), when(x.t1), +x.ind, +x.sc, LV()[x.g].stations[x.open - 1]?.name || '', +x.act, x.rush ?? '']));
    return new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  // ---- PDF ----
  let lib;
  const jspdf = () => lib ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; s.onload = () => ok(window.jspdf.jsPDF); s.onerror = () => { lib = null; no(new Error('PDF library did not load')); }; document.head.append(s); });
  const plain = s => String(s).replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[^\x20-\x7e\u00a0-\u00ff]/g, '?');
  const NAVY = [22, 54, 95], BLUE = [47, 109, 181], RED = [181, 83, 58], INK = [29, 42, 61], SOFT = [83, 97, 122];
  function page(PDF) {
    const d = new PDF({ unit: 'pt', format: 'letter' }), L = 54, R = 558; let y = 0;
    const room = h => { if (y + h > 738) { d.addPage(); y = 60; } };
    const text = (s, { size = 11, bold, color = INK, x = L, w = R - x, gap = 5 } = {}) => { d.setFont('helvetica', bold ? 'bold' : 'normal'); d.setFontSize(size); const ls = d.splitTextToSize(plain(s), w), lh = size * 1.32; ls.forEach(l => { room(lh); d.setFont('helvetica', bold ? 'bold' : 'normal'); d.setFontSize(size); d.setTextColor(...color); y += lh; d.text(l, x, y); }); y += gap; };
    const head = (t, s) => { d.setFillColor(...NAVY); d.rect(0, 0, 612, 92, 'F'); d.setTextColor(255, 255, 255); d.setFont('helvetica', 'bold'); d.setFontSize(23); d.text(plain(t), L, 44); d.setFont('helvetica', 'normal'); d.setFontSize(11.5); d.text(plain(s), L, 67); y = 108; };
    const bar = (label, v, note) => { room(23); d.setFont('helvetica', 'normal'); d.setFontSize(11); d.setTextColor(...INK); d.text(plain(label), L, y + 13); d.setFillColor(230, 235, 242); d.rect(210, y + 3, 250, 13, 'F'); d.setFillColor(...(v < 3 ? RED : BLUE)); d.rect(210, y + 3, 250 * v / 4, 13, 'F'); d.text(plain(note), 472, y + 13); y += 21; };
    const foot = () => { const n = d.getNumberOfPages(); for (let i = 1; i <= n; i++) { d.setPage(i); d.setFontSize(9); d.setFont('helvetica', 'normal'); d.setTextColor(...SOFT); d.text('Para Elementary. Training results, not a formal evaluation. Contains staff information: share with care.', L, 770); d.text(`${i} of ${n}`, R, 770, { align: 'right' }); } };
    return { d, text, head, bar, foot, room, L, R, get y() { return y; }, set y(v) { y = v; } };
  }
  async function runPDF(r) {
    const p = page(await jspdf()), s = sum(r), dec = decisions(r), ch = checks(r);
    p.head(`${r.who || 'Unnamed'}: ${gname(r.g)}`, `Para Elementary training results${r.school && r.school !== 'No school' ? ', ' + r.school : ''}, finished ${stamp(r.t1)}`);
    p.text(`Special scenarios: ${s.score} of ${s.max}`, { size: 17, bold: true, color: NAVY, gap: 2 });
    p.text(`Handbook checks right the first time: ${s.first} of ${s.checks}${s.cues ? `. Student cues read correctly: ${s.cuesOk} of ${s.cues}` : ''}${r.rush != null ? `. Rushed prompts: ${r.rush}` : ''}${s.min ? `. Active time: about ${s.min} minute${s.min === 1 ? '' : 's'}` : ''}.`, { gap: 12 });
    p.text('Score by skill (average, out of 4)', { size: 13, bold: true, color: NAVY });
    skills([r]).forEach(k => p.bar(k.tag, k.avg, `${k.avg.toFixed(1)} of 4`));
    p.y += 12; p.text('Decisions', { size: 15, bold: true, color: NAVY });
    dec.forEach(x => { p.room(96); p.text(`${x.s.title}, decision ${x.n + 1}: ${x.q.tag} (${x.score} of 4)`, { bold: true, color: x.score < 3 ? RED : NAVY, gap: 1 }); p.text(x.q.q, { size: 10, gap: 1 }); if (x.pick) p.text(`Chose: ${x.pick}`, { size: 10, gap: 1 }); if (x.score < 4) p.text(`Best practice: ${x.best}`, { size: 10, gap: 1 }); p.text(`Handbook ${x.q.ref}${x.sec != null ? `. Answered in ${x.sec} seconds` : ''}`, { size: 9, color: SOFT, gap: 9 }); });
    const miss = ch.filter(c => c.tries > 1);
    if (miss.length) { p.room(90); p.text('Handbook checks to review', { size: 15, bold: true, color: NAVY }); miss.forEach(c => { p.room(70); p.text(`${c.s.name} (handbook ${c.s.check.ref}), ${c.tries} tries`, { bold: true, gap: 1 }); p.text(c.s.check.q, { size: 10, gap: 1 }); p.text(`Answer: ${c.right}`, { size: 10, gap: 8 }); }); }
    p.foot(); return p.d.output('blob');
  }
  async function teamPDF(runs, scope, opn = []) {
    const p = page(await jspdf()), sk = skills(runs), all = runs.map(sum), pct = all.reduce((a, s) => a + s.score, 0) / all.reduce((a, s) => a + s.max, 0) * 100, people = new Set(runs.map(r => r.who || 'Unnamed')).size;
    p.head('Training results summary', `Para Elementary, ${scope}, ${stamp(Date.now()).slice(0, 10)}`);
    p.text(`${runs.length} completed level${runs.length === 1 ? '' : 's'} by ${people} ${people === 1 ? 'person' : 'people'}, averaging ${pct.toFixed(0)}% on special scenarios`, { size: 16, bold: true, color: NAVY, gap: 6 });
    p.text('Score by skill, lowest first (average, out of 4)', { size: 13, bold: true, color: NAVY });
    sk.forEach(k => p.bar(k.tag, k.avg, `${k.avg.toFixed(1)} (${k.n} answer${k.n === 1 ? '' : 's'})`));
    p.y += 4; p.text('Red marks an average under 3. Averages from only a few answers can swing widely.', { size: 9, color: SOFT, gap: 12 });
    p.text('Completed levels', { size: 13, bold: true, color: NAVY, gap: 2 });
    const X = [54, 130, 290, 392, 462, 520], row = (c, b) => { p.room(19); p.y += 17; p.d.setFont('helvetica', b ? 'bold' : 'normal'); p.d.setFontSize(10); p.d.setTextColor(...INK); c.forEach((t, i) => p.d.text(p.d.splitTextToSize(plain(t), (X[i + 1] || 560) - X[i] - 6)[0] || '', X[i], p.y)); };
    row(['Finished', 'Name or ID', 'Grade', 'Scenarios', 'Checks', 'Min'], true);
    runs.forEach((r, i) => row([stamp(r.t1).slice(0, 10), r.who || 'Unnamed', gname(r.g), `${all[i].score}/${all[i].max}`, `${all[i].first}/${all[i].checks}`, all[i].min ?? '']));
    if (opn.length) { p.y += 18; p.room(70); p.text('In progress (not in the averages)', { size: 13, bold: true, color: NAVY, gap: 2 }); row(['Last played', 'Name or ID', 'Grade', 'Independent', 'Scenes', 'Min'], true); opn.forEach(o => row([stamp(o.t1).slice(0, 10), o.who || 'Unnamed', gname(o.g), `${o.ind} of 8`, `${o.sc}/3`, o.act])); }
    p.foot(); return p.d.output('blob');
  }
  return { sum, skills, decisions, gname, stamp, summaryCSV, detailCSV, openCSV, workbook, runPDF, teamPDF };
})();
