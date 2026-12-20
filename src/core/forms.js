    /*
     * MULTIPLE FORMS (roadmap Step 11.2b, designed by Aaron 2026-12-19)
     * A worksheet can have up to 8 forms, A–H (the bubble sheet's limit). Form A is the worksheet itself: it stays in
     * `problems` in the file. The other forms are in the file's `forms` list. There are two kinds:
     *   - linked (shuffled versions): the form follows Form A. It stores only its shuffle: the question order and each
     *     question's choice order. Edits happen on Form A only, and the form is rebuilt from Form A when it's opened,
     *     keeping its shuffle. A question added on Form A lands at a random spot in its section; a deleted one goes.
     *   - independent (forms to change): a full copy of the questions, edited on its own. Unlinking a linked form
     *     makes one.
     * Question mapping: every copied question keeps the id of the Form A question it came from, through shuffles and
     * edits. That is how the reader and Assay will match "question 4 on Form C" to Form A's question.
     * Shuffling keeps each question whole (its parts, figures and pictures are inside it). Questions move only within
     * their section; the sections' order can shuffle too. Questions before the first section stay first.
     * Choices like "All of the above" or "None of these" stay last when choices shuffle.
     * In memory, `problems` is the form on screen. While another form is open, Form A waits in formAProblems.
     */
    const FORM_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    let worksheetForms = [];       // forms B–H, in letter order
    let activeFormLetter = 'A';
    let formAProblems = null;      // Form A's questions while another form is on screen

    function formAList() {
      return activeFormLetter === 'A' || !formAProblems ? problems : formAProblems;
    }

    function formByLetter(letter) {
      return worksheetForms.find(f => f.letter === letter) || null;
    }

    function activeFormIsLinked() {
      const f = activeFormLetter === 'A' ? null : formByLetter(activeFormLetter);
      return !!(f && f.linked);
    }

    function shuffleInPlace(a) {
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    }

    const isIdentityOrder = order => order.every((v, i) => v === i);
    const isOrderOf = (order, n) => Array.isArray(order) && order.length === n && [...order].sort((a, b) => a - b).every((v, i) => v === i);

    // "All of the above", "None of these", "Both A and B"... stays the last choice
    function choiceStaysLast(html) {
      const t = String(html || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
      return /\b(of|to) (the )?(above|these|those)\b/.test(t) || /^(both|neither)\b/.test(t) || /\b[a-h] and [a-h]\b/.test(t) || /\b[a-h] or [a-h]\b/.test(t);
    }

    // Does this question have choices that can shuffle? Multiple choice with 2+ choices, or matching with 2+ rows.
    function hasShuffleChoices(prob) {
      if (!prob || isSection(prob)) return false;
      if (prob.qType === 'mc') return Array.isArray(prob.mcChoices) && prob.mcChoices.length >= 2;
      if (prob.qType === 'matching') return Array.isArray(prob.matchPairs) && prob.matchPairs.length >= 2;
      return false;
    }

    function choiceCount(prob) {
      return prob.qType === 'mc' ? prob.mcChoices.length : prob.matchPairs.length;
    }

    // Is a stored choice order still right for this question (count, and a stay-last choice still last)?
    function choiceOrderFits(prob, order) {
      const n = choiceCount(prob);
      if (!isOrderOf(order, n)) return false;
      if (prob.qType === 'mc' && choiceStaysLast(prob.mcChoices[n - 1]) && order[n - 1] !== n - 1) return false;
      return true;
    }

    // A new choice order: order[k] = the old position of the choice now in position k. Avoids the same order when it
    // can. For matching, also tries to keep items from matching their own row letter (1→A, 2→B), as Shuffle does.
    function randomChoiceOrder(prob) {
      const n = choiceCount(prob);
      const fixedLast = prob.qType === 'mc' && choiceStaysLast(prob.mcChoices[n - 1]);
      const free = fixedLast ? n - 1 : n;
      const make = () => {
        const order = shuffleInPlace(Array.from({ length: free }, (_, i) => i));
        if (fixedLast) order.push(n - 1);
        return order;
      };
      if (free < 2) return Array.from({ length: n }, (_, i) => i);
      if (prob.qType !== 'matching') {
        let order = make();
        for (let t = 0; t < 20 && isIdentityOrder(order); t++) order = make();
        return order;
      }
      const letterIndex = L => { const i = String(L || '').trim().toUpperCase().charCodeAt(0) - 65; return i >= 0 && i < n ? i : -1; };
      const answers = prob.matchPairs.map(p => letterIndex(p.answerLetter));
      const ownRow = order => answers.reduce((c, a, i) => c + (a !== -1 && order.indexOf(a) === i ? 1 : 0), 0);
      let best = null;
      for (let t = 0; t < 60; t++) {
        const order = make();
        if (isIdentityOrder(order)) continue;
        if (!best || ownRow(order) < ownRow(best)) best = order;
        if (ownRow(best) === 0) break;
      }
      return best || make();
    }

    // Put a question's choices in a new order, moving the answer key with them
    function applyChoiceOrder(prob, order) {
      if (prob.qType === 'mc') {
        const old = prob.mcChoices.slice();
        prob.mcChoices = order.map(i => old[i]);
        prob.mcCorrect = Math.max(0, order.indexOf(prob.mcCorrect));
        prob.mcCorrectList = (prob.mcCorrectList || []).map(i => order.indexOf(i)).filter(i => i >= 0).sort((a, b) => a - b);
        // Step 11.2d: each choice's note moves with it
        if (Array.isArray(prob.mcChoiceNotes)) {
          const notes = prob.mcChoiceNotes.slice();
          prob.mcChoiceNotes = order.map(i => notes[i] || '');
          normalizeAnswerNotes(prob);
        }
      } else if (prob.qType === 'matching') {
        const pairs = prob.matchPairs;
        const n = pairs.length;
        const rights = pairs.map(p => p.right);
        const figs = pairs.map(p => p.rightFigures || []);
        order.forEach((oldIdx, k) => { pairs[k].right = rights[oldIdx]; pairs[k].rightFigures = figs[oldIdx]; });
        pairs.forEach(p => {
          const a = String(p.answerLetter || '').trim().toUpperCase().charCodeAt(0) - 65;
          if (a >= 0 && a < n) p.answerLetter = String.fromCharCode(65 + order.indexOf(a));
        });
      }
    }

    // The worksheet split into blocks: questions before the first section, then each section with its questions
    function formBlocks(list) {
      const blocks = [{ section: null, items: [] }];
      for (const p of list) {
        if (isSection(p)) blocks.push({ section: p, items: [] });
        else blocks[blocks.length - 1].items.push(p);
      }
      return blocks;
    }

    // A new question order (ids), questions shuffled within their sections, and the sections too if asked
    function shuffledQuestionOrder(list, shuffleQuestions, shuffleSections) {
      const blocks = formBlocks(list);
      const lead = blocks.shift();
      if (shuffleSections && blocks.length > 1) {
        const before = blocks.map(b => b.section.id).join();
        for (let t = 0; t < 20; t++) { shuffleInPlace(blocks); if (blocks.map(b => b.section.id).join() !== before) break; }
      }
      const ids = [];
      for (const b of [lead, ...blocks]) {
        if (b.section) ids.push(b.section.id);
        let items = b.items.map(p => p.id);
        if (shuffleQuestions && items.length > 1) {
          const before = items.join();
          for (let t = 0; t < 20; t++) { shuffleInPlace(items); if (items.join() !== before) break; }
        }
        ids.push(...items);
      }
      return ids;
    }

    // A copy of a question for another form: same id (the mapping), its figures closed
    function copyQuestionForForm(prob, newFigureIds) {
      const copy = JSON.parse(JSON.stringify(prob));
      figureLists(copy).forEach(o => o.list.forEach(f => { f.open = false; if (newFigureIds) f.id = newFigureId(); }));
      if (newFigureIds) (copy.images || []).forEach(im => { im.id = newImageId(); });
      return copy;
    }

    // Build a linked form's questions from Form A and its stored shuffle. The stored shuffle is brought up to date
    // (new questions placed, deleted ones dropped, choice orders made for new or changed questions), so the form
    // stays the same every time it's opened.
    function buildLinkedForm(aList, form) {
      const blocks = formBlocks(aList);
      const lead = blocks.shift();
      const pos = new Map((Array.isArray(form.order) ? form.order : []).map((id, i) => [id, i]));
      // Section order: Form A's, or the stored one when sections shuffle (a new section goes after the one before it)
      let sectionBlocks = blocks;
      if (form.shuffleSections) {
        sectionBlocks = blocks.filter(b => pos.has(b.section.id)).sort((x, y) => pos.get(x.section.id) - pos.get(y.section.id));
        blocks.forEach((b, i) => {
          if (pos.has(b.section.id)) return;
          const prev = i > 0 ? blocks[i - 1].section.id : null;
          const at = prev === null ? 0 : sectionBlocks.findIndex(m => m.section.id === prev) + 1;
          sectionBlocks.splice(at, 0, b);
        });
      }
      const out = [];
      const order = [];
      for (const b of [lead, ...sectionBlocks]) {
        if (b.section) { out.push(copyQuestionForForm(b.section)); order.push(b.section.id); }
        let items = b.items.slice();
        if (form.shuffleQuestions) {
          const known = items.filter(p => pos.has(p.id)).sort((x, y) => pos.get(x.id) - pos.get(y.id));
          items.filter(p => !pos.has(p.id)).forEach(p => known.splice(Math.floor(Math.random() * (known.length + 1)), 0, p));
          items = known;
        }
        items.forEach(p => { out.push(copyQuestionForForm(p)); order.push(p.id); });
      }
      form.order = order;
      const choiceOrders = {};
      const stored = form.choiceOrders && typeof form.choiceOrders === 'object' ? form.choiceOrders : {};
      if (form.shuffleChoices) {
        out.forEach(p => {
          if (!hasShuffleChoices(p)) return;
          const o = choiceOrderFits(p, stored[p.id]) ? stored[p.id] : randomChoiceOrder(p);
          choiceOrders[p.id] = o;
          applyChoiceOrder(p, o);
        });
      }
      form.choiceOrders = choiceOrders;
      return out;
    }

    // The questions of any form, as they print
    function formProblemsFor(letter) {
      if (letter === activeFormLetter) return problems;
      if (letter === 'A') return formAList();
      const f = formByLetter(letter);
      if (!f) return [];
      return f.linked ? buildLinkedForm(formAList(), f) : f.problems;
    }

    // Forms from a file or an undo snapshot. Bad entries are dropped; a form's newer details are kept.
    function normalizeForms(list) {
      if (!Array.isArray(list)) return [];
      const seen = new Set(['A']);
      const out = [];
      for (const f of list) {
        if (!f || typeof f !== 'object' || Array.isArray(f)) continue;
        const letter = typeof f.letter === 'string' ? f.letter.trim().toUpperCase() : '';
        if (!FORM_LETTERS.includes(letter) || seen.has(letter)) continue;
        const form = { ...f, letter, linked: f.linked === true || (f.linked !== false && !Array.isArray(f.problems)) };
        form.shuffleQuestions = f.shuffleQuestions === true;
        form.shuffleSections = f.shuffleSections === true;
        form.shuffleChoices = f.shuffleChoices === true;
        if (form.linked) {
          form.order = Array.isArray(f.order) ? f.order.filter(id => typeof id === 'string') : [];
          form.choiceOrders = {};
          if (f.choiceOrders && typeof f.choiceOrders === 'object' && !Array.isArray(f.choiceOrders)) {
            for (const [id, o] of Object.entries(f.choiceOrders)) if (Array.isArray(o) && o.every(Number.isInteger)) form.choiceOrders[id] = o;
          }
          delete form.problems;
        } else {
          const probs = normalizeProblems(f.problems);
          if (!probs.length) continue;
          form.problems = probs;
          delete form.order;
          delete form.choiceOrders;
        }
        seen.add(letter);
        out.push(form);
      }
      return out.sort((a, b) => a.letter.localeCompare(b.letter)).slice(0, FORM_LETTERS.length - 1);
    }

    // A form as the file holds it
    function formForFile(f) {
      const out = { ...f };
      if (f.linked) {
        out.order = (f.order || []).slice();
        out.choiceOrders = { ...(f.choiceOrders || {}) };
        delete out.problems;
      } else {
        out.problems = compactProblems(f.letter === activeFormLetter ? problems : f.problems);
      }
      return out;
    }

    // Called when a worksheet loads (file, autosave, undo): the forms, and the form that was on screen.
    // `problems` already holds Form A.
    function readWorksheetForms(saved) {
      worksheetForms = normalizeForms(saved && saved.forms);
      activeFormLetter = 'A';
      formAProblems = null;
      const open = saved && typeof saved.openForm === 'string' ? saved.openForm.toUpperCase() : 'A';
      if (open !== 'A' && formByLetter(open)) showFormQuestions(open);
    }

    // Put a form's questions on screen (no redraw, no undo): the one on screen now is put away first
    function showFormQuestions(letter) {
      if (letter === activeFormLetter) return;
      const current = activeFormLetter === 'A' ? null : formByLetter(activeFormLetter);
      if (activeFormLetter === 'A') formAProblems = problems;
      else if (current && !current.linked) current.problems = problems;
      const aList = formAList();
      activeFormLetter = letter;
      if (letter === 'A') { problems = aList; formAProblems = null; }
      else {
        const f = formByLetter(letter);
        problems = f.linked ? buildLinkedForm(aList, f) : f.problems;
      }
    }

    // A form's question order as Form A numbers: e.g. [3, 1, 2] means its question 1 is Form A's question 3.
    // null where a question isn't from Form A (added on an independent form).
    function formQuestionMap(letter) {
      const aNums = new Map();
      let n = 0;
      formAList().forEach(p => { if (!isSection(p)) aNums.set(p.id, ++n); });
      return formProblemsFor(letter).filter(p => !isSection(p)).map(p => aNums.get(p.id) ?? null);
    }
