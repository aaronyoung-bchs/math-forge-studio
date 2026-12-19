    /*
     * LEARNING TARGETS AND STANDARDS (roadmap Step 11.2c, designed with Aaron 2026-12-19)
     * A question can carry learning target codes (prob.targets: ['1.2', '1.2a']) and, only when it doesn't fit its
     * targets, its own standard codes (prob.standards). Otherwise its standards come from the worksheet's target list,
     * which says each target's standards once: { course, targets: [{ unit, code, name, standards }] }.
     * Codes are kept exactly as typed. Tags are set on Form A; every other form finds them through the question
     * mapping (core/forms.js), so they can't drift apart.
     * A target list comes from a CSV (the template: Unit, Target, Name, Standards), so a teacher can make one in a
     * spreadsheet, by hand, or with an AI chat (TARGET-LISTS.md has the template and a prompt). The app ships no lists:
     * target wording belongs to whoever wrote it.
     */
    const TAG_MAX = 8;            // codes per question
    const TAG_CODE_MAX = 32;      // characters per code
    let worksheetTargetList = null;   // the worksheet's target list, or null

    function normalizeTagList(v) {
      const list = Array.isArray(v) ? v : typeof v === 'string' ? v.split(/[;,]/) : [];
      const out = [];
      for (const x of list) {
        if (typeof x !== 'string' && typeof x !== 'number') continue;
        const c = String(x).trim().replace(/^LT\s*/i, '').slice(0, TAG_CODE_MAX);
        if (c && !out.includes(c)) out.push(c);
      }
      return out.slice(0, TAG_MAX);
    }

    // A target list from a file or a save. Bad rows are dropped; newer details are kept.
    function normalizeTargetList(t) {
      if (!t || typeof t !== 'object' || Array.isArray(t) || !Array.isArray(t.targets)) return null;
      const seen = new Set();
      const targets = [];
      for (const row of t.targets) {
        if (!row || typeof row !== 'object') continue;
        const code = normalizeTagList([row.code])[0];
        if (!code || seen.has(code)) continue;
        seen.add(code);
        targets.push({ ...row, code, unit: typeof row.unit === 'string' ? row.unit.trim().slice(0, 40) : '', name: typeof row.name === 'string' ? row.name.trim().slice(0, 200) : '', standards: normalizeTagList(row.standards) });
      }
      if (!targets.length) return null;
      return { ...t, course: typeof t.course === 'string' ? t.course.trim().slice(0, 80) : '', targets: targets.slice(0, 1000) };
    }

    // '1.2a' → '1.2' (a lesson's lettered skills roll up into the lesson); codes without a letter stay as they are
    function targetRollup(code) {
      return String(code).replace(/(\d)[a-z]$/, '$1');
    }

    function targetInfo(code) {
      const list = worksheetTargetList && worksheetTargetList.targets || [];
      return list.find(t => t.code === code) || list.find(t => t.code === targetRollup(code)) || null;
    }

    // A question's tags, read from its Form A question when it's a copy on another form
    function taggedQuestion(prob) {
      if (!prob) return prob;
      return formAList().find(p => p.id === prob.id) || prob;
    }
    function questionTargets(prob) {
      const q = taggedQuestion(prob);
      return q && Array.isArray(q.targets) ? q.targets : [];
    }
    // Its own standards if it has them, or else its targets' standards
    function questionStandards(prob) {
      const q = taggedQuestion(prob);
      if (q && Array.isArray(q.standards)) return q.standards;
      return autoStandards(questionTargets(prob));
    }
    function autoStandards(targets) {
      const out = [];
      targets.forEach(c => (targetInfo(c)?.standards || []).forEach(s => { if (!out.includes(s)) out.push(s); }));
      return out;
    }

    // One CSV line (quotes allowed) → cells. A line with tabs and no commas is read as pasted from a spreadsheet.
    function csvCells(line) {
      if (line.includes('\t') && !line.includes(',')) return line.split('\t').map(s => s.trim());
      const cells = [];
      let cur = '', q = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (q) {
          if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
          else if (ch === '"') q = false;
          else cur += ch;
        } else if (ch === '"') q = true;
        else if (ch === ',') { cells.push(cur.trim()); cur = ''; }
        else cur += ch;
      }
      cells.push(cur.trim());
      return cells;
    }

    // Read a target list from CSV text (the template). Returns { course, targets } or null.
    function parseTargetListCSV(text, fallbackCourse) {
      const lines = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/);
      let course = '';
      let cols = null;
      const rows = [];
      for (const raw of lines) {
        const line = raw.trim();
        if (!line) continue;
        const cm = /^#\s*course\s*:\s*(.+)$/i.exec(line);
        if (cm) { course = cm[1].trim(); continue; }
        if (line.startsWith('#') || /^```/.test(line)) continue;
        const cells = csvCells(line);
        if (!cols) {
          const h = cells.map(c => c.toLowerCase());
          const find = (...names) => h.findIndex(x => names.some(n => x === n || x.startsWith(n)));
          const target = find('target', 'code', 'lt');
          if (target !== -1) {
            cols = { unit: find('unit'), target, name: find('name', 'description', 'title'), standards: find('standard', 'kas') };
            continue;
          }
          cols = { unit: 0, target: 1, name: 2, standards: 3 };   // no header: the template's order
        }
        const at = i => (i >= 0 && i < cells.length ? cells[i] : '');
        rows.push({ unit: at(cols.unit), code: at(cols.target), name: at(cols.name), standards: at(cols.standards) });
      }
      return normalizeTargetList({ course: course || fallbackCourse || '', targets: rows });
    }

    // A target list as CSV (the same format the template uses)
    function targetListCSV(list) {
      const cell = s => (/[",\n]/.test(s) ? '"' + String(s).replace(/"/g, '""') + '"' : String(s));
      const lines = [`# Course: ${list.course || ''}`, 'Unit,Target,Name,Standards'];
      list.targets.forEach(t => lines.push([t.unit || '', t.code, t.name || '', (t.standards || []).join('; ')].map(cell).join(',')));
      return lines.join('\n') + '\n';
    }
