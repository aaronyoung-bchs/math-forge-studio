    /**
     * ============================================================================
     * QUESTIONS AND THEIR FIGURES (roadmap Step 2.2, audit D1 and D2)
     * ============================================================================
     * Each question keeps a list of figures: prob.figures = [{ id, open, diagram }].
     * A figure's id (not the question's) is what the figure editor, drawing, dragging
     * and PNG copy use, so one question can later hold several figures.
     * In memory a figure's diagram has every setting filled in. Saves, files and undo
     * snapshots keep only the settings that differ from the defaults (D2), and loading
     * fills the rest back in. Worksheets saved before Build 2026-12-15j (one `diagram`
     * per question) are upgraded when they load.
     */

    // D1: the one place a new question is made
    // Step 8.5: A…Z, then AA, AB… (letters past Z used to come out as [ \ ] and so on)
    function seqLetter(i) {
      let n = Math.max(0, Math.floor(Number(i) || 0)), s = '';
      do { s = String.fromCharCode(65 + (n % 26)) + s; n = Math.floor(n / 26) - 1; } while (n >= 0);
      return s;
    }

    function createProblem(id) {
      return {
        id,
        qType: 'open',
        workspaceSize: 'medium',
        questionHTML: '',
        answerHTML: '',
        figures: [],
        figPlace: 'below',     // Aaron 2026-12-18: 'beside' puts a question's one figure to the right of its text
        images: [],
        mcLayout: 'auto',      // Aaron 2026-12-18: new questions pick their choice layout (files keep theirs)
        mcCorrect: 0,
        mcSelectAll: false,     // Step 4.2: "Select all that apply" (square boxes, several correct answers)
        mcCorrectList: [],      // the correct choices when mcSelectAll is on
        mcChoices: ['', '', '', ''],
        matchStyle: 'blank',
        matchPairs: [
          { left: '', right: '', answerLetter: 'A' },
          { left: '', right: '', answerLetter: 'B' },
          { left: '', right: '', answerLetter: 'C' }
        ],
        graphKind: 'coordplane',
        multiParts: [
          { prompt: '', answer: '' },
          { prompt: '', answer: '' }
        ],
        mpSpace: 'compact',   // Step 4.4: student space under each part: compact (1 line), medium, large (work box)
        proofGiven: '',
        proofProve: '',
        proofRows: [
          { statement: '', reason: '', hideStatement: false, hideReason: true },
          { statement: '', reason: '', hideStatement: true, hideReason: false }
        ]
      };
    }

    // Tester feedback 2026-12-17: a section header sits in the question list as qType 'section'. It holds a heading
    // (questionHTML) and directions (directionsHTML), takes no number, and questions keep counting across it.
    function isSection(p) {
      return !!p && p.qType === 'section';
    }

    function createSection(id) {
      return { ...createProblem(id), qType: 'section', directionsHTML: '', figures: [], images: [] };
    }

    // A question's printed number: sections are skipped
    function questionNumber(prob) {
      let n = 0;
      for (const p of problems) {
        if (!isSection(p)) n++;
        if (p === prob) return isSection(p) ? 0 : n;
      }
      return 0;
    }

    // Where a figure, picture or template aimed at this item goes: the item itself if it's a question; for a section,
    // the first question after it (or before it). Unknown ids get the first question.
    function questionFor(probId) {
      const i = problems.findIndex(p => p.id === probId);
      if (i >= 0 && !isSection(problems[i])) return problems[i];
      if (i >= 0) {
        const after = problems.slice(i + 1).find(p => !isSection(p));
        if (after) return after;
        const before = problems.slice(0, i).reverse().find(p => !isSection(p));
        if (before) return before;
      }
      return problems.find(p => !isSection(p)) || null;
    }

    // True when rich text has something to print (not just tags, spaces or line breaks)
    function richHasContent(html) {
      const s = String(html || '');
      if (/<(img|svg)\b/i.test(s)) return true;
      return s.replace(/<[^>]*>/g, '').replace(/&nbsp;| |​/g, '').trim() !== '';
    }

    function newFigureId() {
      return 'fig-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    }

    function makeFigure(shapeType, existingDiagram) {
      return { id: newFigureId(), open: true, diagram: switchDiagramType(existingDiagram, shapeType) };
    }

    // Every figure list in a question: the question's own, one per multi-part part (Step 3.2),
    // and one per side of each matching row (Step 3.3: pair.leftFigures / pair.rightFigures).
    // label says where the list is ('' for the question, '(b)', 'item b', 'choice C'); partIndex is -1 unless it's a part.
    function figureLists(prob) {
      const lists = [{ list: prob.figures || [], label: '', part: null, partIndex: -1 }];
      (prob.multiParts || []).forEach((part, i) => {
        if (!Array.isArray(part.figures)) part.figures = [];
        lists.push({ list: part.figures, label: `(${seqLetter(i).toLowerCase()})`, part, partIndex: i });
      });
      (prob.matchPairs || []).forEach((pair, i) => {
        ['left', 'right'].forEach(side => {
          const key = side + 'Figures';
          if (!Array.isArray(pair[key])) pair[key] = [];
          lists.push({ list: pair[key], label: side === 'left' ? `item ${seqLetter(i).toLowerCase()}` : `choice ${seqLetter(i)}`, part: null, partIndex: -1, pair, side });
        });
      });
      return lists;
    }

    // Look up a figure by its id: { prob, fig, index, list, label, part, partIndex, pair, side }, or null
    function findFigure(figId) {
      for (const prob of problems) {
        for (const owner of figureLists(prob)) {
          const i = owner.list.findIndex(f => f.id === figId);
          if (i !== -1) return { ...owner, prob, fig: owner.list[i], index: i };
        }
      }
      return null;
    }

    // Close every figure editor in one question (its own figures and its parts')
    function closeFiguresInProblem(prob) {
      figureLists(prob).forEach(o => o.list.forEach(f => { f.open = false; }));
    }

    // Used by figure-editor boxes that write straight into a setting
    function figState(figId) {
      const ref = findFigure(figId);
      return ref ? ref.fig.diagram : {};
    }

    // D2: keep only what differs from the defaults
    function compactDiagram(d) {
      if (!d || typeof d !== 'object') return d;
      const base = getDefaultDiagramState(d.shapeType || 'triangle');
      const out = { shapeType: d.shapeType || 'triangle' };
      for (const k of Object.keys(d)) {
        if (k === 'shapeType') continue;
        if (JSON.stringify(d[k]) !== JSON.stringify(base[k])) out[k] = d[k];
      }
      return out;
    }

    function expandDiagram(d) {
      return repairDiagram(switchDiagramType(d && typeof d === 'object' ? d : null, (d && d.shapeType) || 'triangle'));
    }

    // Step 8.5: a damaged or hand-edited file can hold a setting of the wrong kind: text where a list of points belongs,
    // null where a point belongs, an object where a label belongs. One such setting used to stop the whole worksheet
    // from drawing, on every visit (the app reopens the last worksheet). Each setting must be the same kind as its
    // starting value, or it goes back to it. Typed text in a number box (even blank) is kept: the app reads it as typed.
    const isPlainObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
    const OBJECT_LISTS = new Set(['cpPoints', 'cpCurves', 'bpPlots', 'nlSignPoints', 'irrVertices', 'quadPts']);
    function repairDiagram(d) {
      const def = getDefaultDiagramState(d.shapeType);
      for (const k of Object.keys(def)) {
        const dv = def[k], v = d[k];
        if (v === undefined) continue;
        if (Array.isArray(dv)) {
          if (!Array.isArray(v)) { d[k] = structuredClone(dv); continue; }
          if (/Blanks$/.test(k)) d[k] = v.filter(x => typeof x === 'string');   // blank-cell keys like "1,2"
          else if (dv.some(isPlainObj) || OBJECT_LISTS.has(k) || (!dv.length && v.some(isPlainObj))) {
            // Lists of points, curves, plots. A point (anything with x and y, or any entry of a point list) needs numbers for both.
            const isPt = o => k === 'cpPoints' || /(Pts|Vertices)$/.test(k) || 'x' in o || 'y' in o;
            let list = v.filter(o => isPlainObj(o) && (!isPt(o) || (Number.isFinite(Number(o.x)) && Number.isFinite(Number(o.y)))));
            // Shapes with a set number of corners (a quadrilateral's 4) or a minimum (a polygon's 3) need that many
            if (dv.length && dv.every(o => isPlainObj(o) && isPt(o)) && list.length < Math.min(dv.length, 3 + (dv.length === 4 ? 1 : 0))) list = structuredClone(dv);
            d[k] = list;
          } else if (!dv.length) d[k] = v.filter(x => typeof x === 'string');   // empty to start: lists of text, like blank-cell keys
          else if (dv.every(x => typeof x === 'number')) d[k] = Array.from({ length: Math.max(v.length, dv.length) }, (_, i) => { const x = v[i]; return x !== null && x !== undefined && x !== '' && Number.isFinite(Number(x)) ? Number(x) : (dv[i] ?? 0); });
          else if (dv.every(x => typeof x === 'string')) d[k] = v.map(x => (x === null || x === undefined || typeof x === 'object' ? '' : String(x)));
        } else if (isPlainObj(dv)) {
          if (!isPlainObj(v)) { d[k] = structuredClone(dv); continue; }
          for (const pk of Object.keys(dv)) {
            const dp = dv[pk];
            if (isPlainObj(dp) && 'x' in dp && 'y' in dp) {   // a named point such as triPts.A
              const p = v[pk];
              if (!isPlainObj(p) || !Number.isFinite(Number(p.x)) || !Number.isFinite(Number(p.y))) v[pk] = { ...dp };
            }
          }
        } else if (typeof dv === 'number') {
          if (typeof v === 'number' ? !Number.isFinite(v) : (typeof v !== 'string' || (v.trim() !== '' && !Number.isFinite(Number(v))))) d[k] = dv;
        } else if (typeof dv === 'string') {
          if (typeof v === 'number' || typeof v === 'boolean') d[k] = String(v);
          else if (typeof v !== 'string') d[k] = dv;
        } else if (typeof dv === 'boolean') {
          if (v !== null && typeof v === 'object') d[k] = dv;
        }
      }
      // Counts the editor only offers in a small range: anything else (from a file) goes back into range
      for (const [k, lo, hi] of DIAGRAM_COUNT_RANGES) {
        if (d[k] === undefined || d[k] === '') continue;
        const n = Math.round(Number(d[k]));
        d[k] = Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : def[k];
      }
      return d;
    }
    const DIAGRAM_COUNT_RANGES = [['ngonSides', 3, 20], ['plCount', 2, 4], ['trCount', 1, 3], ['saPointCount', 3, 4], ['aaRayCount', 3, 4],
      ['tblRows', 1, 6], ['tblCols', 1, 6], ['matRows', 1, 6], ['matCols', 1, 6], ['trStages', 2, 3], ['trBranches1', 2, 3], ['trBranches2', 2, 3], ['trBranches3', 2, 3]];

    function compactProblems(list) {
      const compactFigs = figs => (figs || []).map(f => ({ ...f, diagram: compactDiagram(f.diagram) }));
      return list.map(p => {
        // A section keeps only its own text; loading fills the rest back in
        if (isSection(p)) {
          // Step 10.4: settings a newer version added to a section are kept too
          const own = new Set(Object.keys(createProblem(p.id)));
          const extras = {};
          for (const k of Object.keys(p)) if (!own.has(k) && k !== 'directionsHTML') extras[k] = p[k];
          return { ...extras, id: p.id, qType: 'section', questionHTML: p.questionHTML || '', directionsHTML: p.directionsHTML || '' };
        }
        const out = { ...p, figures: compactFigs(p.figures) };
        if (Array.isArray(p.multiParts)) {
          out.multiParts = p.multiParts.map(part => {
            const { figures, ...rest } = part || {};
            return figures && figures.length ? { ...rest, figures: compactFigs(figures) } : rest;
          });
        }
        if (Array.isArray(p.matchPairs)) {
          out.matchPairs = p.matchPairs.map(pair => {
            const { leftFigures, rightFigures, ...rest } = pair || {};
            if (leftFigures && leftFigures.length) rest.leftFigures = compactFigs(leftFigures);
            if (rightFigures && rightFigures.length) rest.rightFigures = compactFigs(rightFigures);
            return rest;
          });
        }
        if (p.graphDiagram) out.graphDiagram = compactDiagram(p.graphDiagram);
        return out;
      });
    }

    // Upgrade older saves and fill in every setting. Safe to run on worksheets that are already current.
    // Step 8.5: question text is kept as HTML (for the math formatting), so a shared .mathforge file could carry HTML
    // that runs code when the worksheet opens. Loading removes anything that can run: script-like elements, every
    // on… event attribute and javascript: links. Formatting is kept, and clean text comes back exactly as it was.
    const UNSAFE_TAGS = new Set(['SCRIPT', 'IFRAME', 'FRAME', 'FRAMESET', 'OBJECT', 'EMBED', 'LINK', 'META', 'BASE', 'STYLE', 'FORM', 'NOSCRIPT', 'TEMPLATE', 'ANIMATE', 'SET', 'ANIMATEMOTION', 'ANIMATETRANSFORM', 'HANDLER']);
    function sanitizeRichHTML(html) {
      if (typeof html !== 'string' || !/[<&]/.test(html)) return html;
      const doc = new DOMParser().parseFromString('<body>' + html, 'text/html');   // (no closing body tag here: the build looks for the page's own)
      let changed = false;
      doc.body.querySelectorAll('*').forEach(el => {
        if (UNSAFE_TAGS.has(el.tagName.toUpperCase())) { el.remove(); changed = true; return; }
        [...el.attributes].forEach(at => {
          const name = at.name.toLowerCase();
          const val = at.value.replace(/[\s\u0000-\u001f]+/g, '').toLowerCase();
          // Feedback 2026-12-17: text pasted from another app (Gemini, Docs) brings its own font and spacing, so those
          // words print in a different font. Keep bold, italics, color and math; drop font, size, line and margin settings.
          if (name === 'style') {
            const kept = at.value.split(';').filter(dec => dec.trim() && !/^\s*(font-family|font-size|line-height|letter-spacing|margin(-[a-z]+)?|padding(-[a-z]+)?)\s*:/i.test(dec)).join(';').trim();
            if (kept !== at.value.trim()) { if (kept) el.setAttribute('style', kept); else el.removeAttribute('style'); changed = true; }
            return;
          }
          if (name === 'face' && el.tagName.toUpperCase() === 'FONT') { el.removeAttribute('face'); changed = true; return; }
          if (name === 'data-path-to-node' || name === 'data-index-in-node') { el.removeAttribute(at.name); changed = true; return; }
          if (name.startsWith('on') || name === 'srcdoc' || name === 'formaction' ||
              (/(^|:)(href|src|action|data)$/.test(name) && /^(javascript|vbscript|data:text\/html)/.test(val))) {
            el.removeAttribute(at.name); changed = true;
          }
        });
      });
      return changed ? doc.body.innerHTML : html;
    }
    function sanitizeProblemText(prob) {
      for (const k of ['questionHTML', 'answerHTML', 'proofGiven', 'proofProve']) prob[k] = sanitizeRichHTML(prob[k]);
      prob.mcChoices = prob.mcChoices.map(sanitizeRichHTML);
      for (const k of ['matchPairs', 'multiParts', 'proofRows']) {
        prob[k].forEach(row => Object.keys(row).forEach(f => { if (typeof row[f] === 'string') row[f] = sanitizeRichHTML(row[f]); }));
      }
    }

    function normalizeProblems(list) {
      const out = normalizeProblemList(list);
      // A worksheet of only section headers still gets one question to type in
      if (out.length && !out.some(p => !isSection(p))) out.push(createProblem('prob-' + Date.now().toString(36) + 'q'));
      return out;
    }

    function normalizeProblemList(list) {
      const usedIds = new Set();
      return (Array.isArray(list) ? list : []).filter(p => p && typeof p === 'object' && !Array.isArray(p)).map((p, i) => {
        const prob = { ...createProblem(p.id || ('prob-' + Date.now() + '-' + i)), ...p };
        // Step 8.5: every question needs its own text id (the page finds a question's card by it)
        if (typeof prob.id !== 'string' || !prob.id || usedIds.has(prob.id)) prob.id = 'prob-' + Date.now().toString(36) + '-' + i + Math.random().toString(36).slice(2, 6);
        usedIds.add(prob.id);
        // Decide from the saved question itself, before the defaults above filled in an empty list
        if (!Array.isArray(p.figures)) {
          prob.figures = (p.hasDiagram && p.diagram)
            ? [{ id: newFigureId(), open: p.diagramOpen !== false, diagram: p.diagram }]
            : [];
        }
        delete prob.hasDiagram;
        delete prob.diagram;
        delete prob.diagramOpen;
        // Step 8.5: a damaged or hand-edited file can hold the wrong kind of list here, which used to stop the whole
        // worksheet from drawing. Wrong lists go back to the starting ones; empty entries are dropped.
        const fresh = createProblem(prob.id);
        if (!['open', 'mc', 'matching', 'graphing', 'multipart', 'proof', 'section'].includes(prob.qType)) prob.qType = 'open';
        for (const k of ['mcChoices', 'matchPairs', 'multiParts', 'proofRows']) if (!Array.isArray(prob[k])) prob[k] = fresh[k];
        prob.mcChoices = prob.mcChoices.map(c => (c === null || c === undefined || typeof c === 'object' ? '' : String(c)));
        for (const k of ['matchPairs', 'multiParts', 'proofRows']) {
          prob[k] = prob[k].filter(x => x && typeof x === 'object' && !Array.isArray(x));
          if (!prob[k].length && k !== 'multiParts') prob[k] = fresh[k];
        }
        for (const k of ['questionHTML', 'answerHTML', 'proofGiven', 'proofProve']) if (typeof prob[k] !== 'string') prob[k] = prob[k] == null || typeof prob[k] === 'object' ? '' : String(prob[k]);
        sanitizeProblemText(prob);
        if (isSection(prob)) {
          // A section shows no figures or pictures, so a file can't hide any there
          prob.directionsHTML = sanitizeRichHTML(typeof prob.directionsHTML === 'string' ? prob.directionsHTML : '');
          prob.figures = [];
          prob.images = [];
          delete prob.graphDiagram;
        } else delete prob.directionsHTML;
        const seen = new Set();
        const cleanFigs = figs => (Array.isArray(figs) ? figs : []).filter(f => f && typeof f === 'object').map(f => {
          let id = f.id;
          if (!id || seen.has(id)) id = newFigureId();
          seen.add(id);
          return { ...f, id, open: f.open !== false, diagram: expandDiagram(f.diagram) };   // Step 10.4: other figure settings kept
        });
        prob.figures = cleanFigs(prob.figures);
        prob.figPlace = prob.figPlace === 'beside' ? 'beside' : 'below';
        if (Array.isArray(prob.multiParts)) {
          prob.multiParts = prob.multiParts.map(part => ({ prompt: '', answer: '', ...(part || {}), figures: cleanFigs(part && part.figures) }));
        }
        if (Array.isArray(prob.matchPairs)) {
          prob.matchPairs = prob.matchPairs.map(pair => ({
            left: '', right: '', answerLetter: '', ...(pair || {}),
            leftFigures: cleanFigs(pair && pair.leftFigures),
            rightFigures: cleanFigs(pair && pair.rightFigures)
          }));
        }
        if (prob.graphDiagram) prob.graphDiagram = expandDiagram(prob.graphDiagram);
        // Step 3.4: keep only images the app made (compressed picture data), each with its own id
        prob.images = (Array.isArray(prob.images) ? prob.images : [])
          .filter(im => im && isSafeImageSrc(im.src))
          .map(im => ({ id: im.id && !seen.has(im.id) ? im.id : newImageId(), src: im.src, size: IMAGE_SIZES[im.size] ? im.size : 'm' }));
        prob.images.forEach(im => seen.add(im.id));
        // Step 10.4: grading details for Assay (optional). points: a number from 0 to 1000. grading: 'auto' or 'hand'.
        // Missing means the default (problemPoints / problemGrading); a wrong value is dropped rather than guessed.
        if (prob.points !== undefined) {
          const n = typeof prob.points === 'number' || typeof prob.points === 'string' ? Number(prob.points) : NaN;
          if (Number.isFinite(n) && n >= 0 && n <= 1000) prob.points = n; else delete prob.points;
        }
        if (prob.grading !== undefined && prob.grading !== 'auto' && prob.grading !== 'hand') delete prob.grading;
        // Step 11.2: a grid-in answer (open response read from the bubble sheet). A broken one is dropped, not guessed.
        if (prob.gridIn !== undefined) {
          const g = normalizeGridIn(prob.gridIn);
          if (g) prob.gridIn = g; else delete prob.gridIn;
        }
        // Step 11.2c: learning target and standard codes (lists of short text). Empty lists are left out.
        for (const k of ['targets', 'standards']) {
          if (prob[k] === undefined) continue;
          const tags = normalizeTagList(prob[k]);
          if (tags.length) prob[k] = tags; else delete prob[k];
        }
        // Step 11.2d: why students choose each wrong answer (core/answer-notes.js)
        normalizeAnswerNotes(prob);
        // Step 11.6: rubric criteria on questions graded by hand (core/rubric.js)
        normalizeRubric(prob);
        // Multiple choice: keep the answer key pointing at choices that exist
        const choiceCount = Array.isArray(prob.mcChoices) ? prob.mcChoices.length : 0;
        const okIndex = n => Number.isInteger(n) && n >= 0 && n < choiceCount;
        if (!okIndex(prob.mcCorrect)) prob.mcCorrect = 0;
        prob.mcSelectAll = prob.mcSelectAll === true;
        prob.mcCorrectList = [...new Set((Array.isArray(prob.mcCorrectList) ? prob.mcCorrectList : []).filter(okIndex))].sort((a, b) => a - b);
        return prob;
      });
    }

    /*
     * THE .MATHFORGE FORMAT (roadmap Step 10.4; the public description is FORMAT.md)
     * formatVersion counts changes to the format itself, not app builds. Files from before Step 10.4 have none and
     * are read as format 0. Rules that keep every old file opening:
     *   - never rename or remove a field, and never change what a value means; add new optional fields instead;
     *   - never change a starting value in getDefaultDiagramState or createProblem: figures save only the settings
     *     that differ from those, so a changed default would quietly change old files (tools/format-check guards this);
     *   - parts of a file this version doesn't know are kept and written back on save, so opening a newer file here
     *     and saving it loses nothing.
     */
    // 2 (Build 2026-12-19b): adds the optional gridIn on questions; 3 (Build 2026-12-19e): forms B–H;
    // 4 (Build 2026-12-19f): learning targets and standards on questions, and the worksheet's target list;
    // 5 (Build 2026-12-19o): answer details on questions (mcChoiceNotes, gridInWrong)
    // 6 (Build 2026-12-21a): rubric criteria on questions (rubric)
    const MATHFORGE_FORMAT_VERSION = 6;
    const WORKSHEET_KNOWN_KEYS = new Set(['format', 'formatVersion', 'app', 'version', 'build', 'title', 'columns', 'directions', 'textSize', 'test', 'problems', 'forms', 'openForm', 'targetList']);
    let worksheetExtras = {};   // top-level parts of the open file this version doesn't use
    let worksheetTest = null;   // Assay test details: { id, version }, or null

    // Test details for Assay (optional): id = any short text, version = one letter for A/B forms
    function normalizeTestInfo(t) {
      if (!t || typeof t !== 'object' || Array.isArray(t)) return null;
      const out = {};
      if (typeof t.id === 'string' && t.id.trim()) out.id = t.id.trim().slice(0, 64);
      if (typeof t.version === 'string' && /^[A-Za-z]$/.test(t.version.trim())) out.version = t.version.trim().toUpperCase();
      for (const k of Object.keys(t)) if (k !== 'id' && k !== 'version') out[k] = t[k];   // newer test details, kept as they are
      return Object.keys(out).length ? out : null;
    }

    // Take the format's own parts out of a saved worksheet and remember the rest (called by applyWorksheetMeta)
    function readWorksheetFormatParts(saved) {
      worksheetExtras = {};
      for (const k of Object.keys(saved || {})) if (!WORKSHEET_KNOWN_KEYS.has(k)) worksheetExtras[k] = saved[k];
      worksheetTest = normalizeTestInfo(saved && saved.test);
      worksheetTargetList = normalizeTargetList(saved && saved.targetList);   // Step 11.2c (core/targets.js)
      readWorksheetForms(saved);   // Step 11.2b: forms B–H, and the one that was on screen (core/forms.js)
    }

    // The format version a saved worksheet was written in (0 = before Step 10.4)
    function worksheetFormatVersion(saved) {
      const v = saved && saved.formatVersion;
      return Number.isInteger(v) && v >= 0 ? v : 0;
    }

    // Grading defaults for Assay: a question the bubble sheet can read is machine-graded, worth 1 point
    function problemGrading(prob) {
      if (prob.grading === 'auto' || prob.grading === 'hand') return prob.grading;
      if (prob.qType === 'open' && prob.gridIn) return 'auto';   // Step 11.2: a grid-in is read from the bubble sheet
      return prob.qType === 'mc' || prob.qType === 'matching' ? 'auto' : 'hand';
    }
    function problemPoints(prob) {
      // Step 11.6: a rubric makes the question worth one point per criterion
      // (only while it's graded by hand: a question switched to multiple choice keeps its rubric unused)
      const n = prob && prob.rubric && Array.isArray(prob.rubric.criteria) && problemGrading(prob) === 'hand' ? prob.rubric.criteria.length : 0;
      if (n) return n;
      return typeof prob.points === 'number' ? prob.points : 1;
    }

    // A worksheet as saved: what localStorage, .mathforge files and undo snapshots hold
    function worksheetSnapshot(extra) {
      return {
        format: 'mathforge',
        formatVersion: MATHFORGE_FORMAT_VERSION,
        ...(extra || {}),
        title: document.getElementById('worksheet-title-input')?.value || 'Untitled Worksheet',
        columns: worksheetColumns,
        directions: worksheetDirectionsHTML(),
        textSize: worksheetTextSize,
        ...(worksheetTest ? { test: worksheetTest } : {}),
        problems: compactProblems(formAList()),   // always Form A, whichever form is on screen
        ...(worksheetTargetList ? { targetList: worksheetTargetList } : {}),
        ...(worksheetForms.length ? { forms: worksheetForms.map(formForFile), openForm: activeFormLetter } : {}),
        ...worksheetExtras
      };
    }

    // Audit D3: one way to finish a change. Takes the undo snapshot, makes the change,
    // then redraws (one question, or 'all') and saves. Return false from change() to cancel.
    function commitChange(redraw, change, options) {
      // Step 11.2b: a linked form is rebuilt from Form A, so it can't be edited itself
      if (activeFormIsLinked()) {
        // after the caller's own message ("Added..."), which would otherwise replace this one
        setTimeout(() => showToast('This form follows Form A: edit there, or Unlink this form to change it on its own'), 0);
        return false;
      }
      const undo = !options || options.undo !== false;
      if (undo) pushUndoState();
      const result = change();
      if (result === false) {
        if (undo) undoStack.pop();
        return false;
      }
      if (redraw === 'all') renderProblems();
      else if (redraw) renderProblem(redraw);
      persistWorksheetToStorage();
      return result;
    }
