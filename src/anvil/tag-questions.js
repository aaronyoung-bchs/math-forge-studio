    /*
     * TAG QUESTIONS (roadmap Step 11.2c; the model is core/targets.js)
     * ⋯ → Tag Questions opens one table, a row per Form A question: learning targets, and standards that fill in from
     * the targets (type over them for a question that doesn't fit its target). Target lists are imported from a CSV
     * (the template) and kept in this browser, so each course's list is imported once and picked for each worksheet.
     */
    const TARGET_LIBRARY_KEY = 'math_forge_target_lists';
    let tagsChanged = false;

    const TARGET_LIST_PROMPT = `I'm a teacher building a list of learning targets for my class. Below are my learning targets and my state's standards.

Make a CSV with exactly these columns, in this order: Unit, Target, Name, Standards
- First line, before the header: # Course: <the course name>
- Unit: the unit the target is in, like "Unit 3".
- Target: the target's short code, like 3.2 or 3.2a. Don't add "LT".
- Name: the target's short name.
- Standards: the state standard codes this target teaches, separated by semicolons. Use only codes that appear in the standards I give you, written exactly as they appear there. Never make up a code. If no standard fits, leave it blank.
- One row per target, in order. Put any cell that contains a comma in double quotes.
Reply with only the CSV in one code block. Then, after the code block, list any targets you weren't sure how to match, so I can check them.

MY LEARNING TARGETS:
(paste them here)

MY STATE STANDARDS:
(paste them here, with their codes)`;

    function loadTargetLibrary() {
      try {
        const raw = JSON.parse(localStorage.getItem(TARGET_LIBRARY_KEY) || '[]');
        return Array.isArray(raw) ? raw.map(normalizeTargetList).filter(Boolean) : [];
      } catch (e) {
        return [];
      }
    }

    function saveTargetLibrary(lib) {
      try { localStorage.setItem(TARGET_LIBRARY_KEY, JSON.stringify(lib)); } catch (e) { showToast('Could not keep the list in this browser (storage full or blocked)'); }
    }

    // Put a list in this browser's library, replacing one for the same course
    function keepTargetList(list) {
      const lib = loadTargetLibrary().filter(l => l.course !== list.course);
      lib.push(list);
      lib.sort((a, b) => a.course.localeCompare(b.course));
      saveTargetLibrary(lib);
    }

    function openTagQuestions(focusProbId) {
      // A list that came with an opened file joins this browser's lists, so it can be picked for other worksheets
      if (worksheetTargetList && worksheetTargetList.course && !loadTargetLibrary().some(l => l.course === worksheetTargetList.course)) keepTargetList(worksheetTargetList);
      tagsChanged = false;
      renderTagQuestions();
      document.getElementById('tag-modal')?.classList.remove('hidden');
      const input = focusProbId && document.querySelector(`#tag-modal input[data-tag-targets="${focusProbId}"]`);
      (input || document.querySelector('#tag-modal input[data-tag-targets]'))?.focus();
    }

    function closeTagQuestions() {
      document.getElementById('tag-modal')?.classList.add('hidden');
      if (tagsChanged) renderProblems();   // the labels on the question cards
      tagsChanged = false;
    }

    function plainPreview(html) {
      const t = String(html || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
      return t.length > 70 ? t.slice(0, 68) + '…' : t || '(no text yet)';
    }

    function targetNamesHTML(targets) {
      if (!targets.length) return '';
      return targets.map(c => {
        const info = targetInfo(c);
        return info
          ? `<span class="text-slate-600">${escapeXML(c)}: ${escapeXML(info.name || '')}</span>`
          : `<span class="text-amber-700">${escapeXML(c)}: not in the target list</span>`;
      }).join('<br>');
    }

    function renderTagQuestions() {
      const body = document.getElementById('tag-modal-body');
      if (!body) return;
      const lib = loadTargetLibrary();
      const current = worksheetTargetList ? worksheetTargetList.course : '';
      const options = ['<option value="">(no target list)</option>']
        .concat(lib.map(l => `<option value="${escapeXML(l.course)}" ${l.course === current ? 'selected' : ''}>${escapeXML(l.course || 'Untitled list')} (${l.targets.length} targets)</option>`));
      const datalist = (worksheetTargetList ? worksheetTargetList.targets : [])
        .map(t => `<option value="${escapeXML(t.code)}" label="${escapeXML(t.code + ' — ' + t.name + (t.unit ? ' (' + t.unit + ')' : ''))}"></option>`).join('');
      const qs = formAList().filter(p => !isSection(p));
      const rows = qs.map((p, i) => {
        const targets = questionTargets(p);
        const own = Array.isArray(p.standards) ? p.standards : null;
        const auto = autoStandards(targets);
        return `<tr class="border-t border-slate-100 align-top">
          <td class="py-1.5 pr-2 font-bold text-indigo-700">${i + 1}</td>
          <td class="py-1.5 pr-3 text-slate-700 max-w-[260px]">${escapeXML(plainPreview(p.questionHTML))}</td>
          <td class="py-1.5 pr-3 w-[220px]">
            <input data-tag-targets="${p.id}" list="target-options" value="${escapeXML(targets.join(', '))}" onchange="setQuestionTargets('${p.id}', this.value)" placeholder="e.g. 5.2 or 5.2a" class="w-full border border-slate-300 rounded-md px-2 py-1 font-mono text-[13px]">
            <div id="tag-names-${p.id}" class="text-[11px] mt-0.5 leading-snug">${targetNamesHTML(targets)}</div>
          </td>
          <td class="py-1.5 w-[220px]">
            <input data-tag-standards="${p.id}" value="${escapeXML(own ? own.join('; ') : '')}" onchange="setQuestionStandards('${p.id}', this.value)" placeholder="${escapeXML(auto.length ? auto.join('; ') : '—')}" title="Fills in from the targets. Type here only for a question that doesn't fit its targets; clear it to go back." class="w-full border border-slate-300 rounded-md px-2 py-1 font-mono text-[13px] placeholder:text-slate-400">
            <div id="tag-std-note-${p.id}" class="text-[11px] mt-0.5 text-slate-500">${own ? 'Typed for this question' : auto.length ? 'From the targets' : ''}</div>
          </td>
        </tr>`;
      }).join('');
      body.innerHTML = `
        <div class="flex flex-wrap items-center gap-2">
          <label for="target-list-pick" class="font-semibold">Target list:</label>
          <select id="target-list-pick" onchange="chooseTargetList(this.value)" class="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white">${options.join('')}</select>
          <button type="button" onclick="document.getElementById('target-list-input').click()" class="px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-indigo-50 font-semibold cursor-pointer">Import list (.csv)</button>
          <button type="button" onclick="downloadTargetTemplate()" class="px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-indigo-50 cursor-pointer" title="A blank list to fill in, in a spreadsheet or by hand">Template</button>
          <button type="button" onclick="copyTargetListPrompt()" class="px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-indigo-50 cursor-pointer" title="Copy a prompt that has an AI chat turn your targets and standards into a list">Copy AI prompt</button>
        </div>
        <p class="text-xs text-slate-500">Type a target code for each question (5.2, or 5.2a for one skill in a lesson; separate several with commas). Standards fill in from the target list. Tags don't print on the student copy${worksheetForms.length ? ', and they are set here for Form A: every other form finds its questions\u2019 tags through the question mapping' : ''}. Lists stay in this browser; nothing is uploaded.</p>
        <datalist id="target-options">${datalist}</datalist>
        <table class="w-full text-left">
          <thead><tr class="text-xs uppercase tracking-wider text-slate-500"><th class="py-1 pr-2">#</th><th class="py-1 pr-3">Question${worksheetForms.length ? ' (Form A)' : ''}</th><th class="py-1 pr-3">Learning target(s)</th><th class="py-1">KAS standard(s)</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>`;
    }

    // A tag change is saved at once (undoable), without redrawing the table, so Tab moves on to the next box
    function setQuestionTargets(probId, text) {
      const q = formAList().find(p => p.id === probId);
      if (!q) return;
      const tags = normalizeTagList(text);
      if (JSON.stringify(tags) === JSON.stringify(q.targets || [])) return;
      pushUndoState();
      if (tags.length) q.targets = tags; else delete q.targets;
      persistWorksheetToStorage();
      tagsChanged = true;
      const names = document.getElementById(`tag-names-${probId}`);
      if (names) names.innerHTML = targetNamesHTML(tags);
      const input = document.querySelector(`#tag-modal input[data-tag-targets="${probId}"]`);
      if (input) input.value = tags.join(', ');
      refreshStandardsCell(probId);
    }

    function setQuestionStandards(probId, text) {
      const q = formAList().find(p => p.id === probId);
      if (!q) return;
      const tags = normalizeTagList(text);
      if (JSON.stringify(tags) === JSON.stringify(q.standards || [])) return;
      pushUndoState();
      if (tags.length) q.standards = tags; else delete q.standards;
      persistWorksheetToStorage();
      tagsChanged = true;
      refreshStandardsCell(probId);
    }

    function refreshStandardsCell(probId) {
      const q = formAList().find(p => p.id === probId);
      const input = document.querySelector(`#tag-modal input[data-tag-standards="${probId}"]`);
      const note = document.getElementById(`tag-std-note-${probId}`);
      if (!q || !input) return;
      const auto = autoStandards(questionTargets(q));
      input.placeholder = auto.length ? auto.join('; ') : '—';
      input.value = Array.isArray(q.standards) ? q.standards.join('; ') : '';
      if (note) note.textContent = Array.isArray(q.standards) ? 'Typed for this question' : auto.length ? 'From the targets' : '';
    }

    function chooseTargetList(course) {
      const list = course ? loadTargetLibrary().find(l => l.course === course) : null;
      pushUndoState();
      worksheetTargetList = list ? JSON.parse(JSON.stringify(list)) : null;
      persistWorksheetToStorage();
      tagsChanged = true;
      renderTagQuestions();
      showToast(list ? `Using the ${list.course} target list` : 'No target list on this worksheet (its tags are kept)');
    }

    function importTargetListFile(evt) {
      const file = evt.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        const fallback = file.name.replace(/\.(csv|tsv|txt)$/i, '').replace(/\s*targets?$/i, '').trim();
        const list = parseTargetListCSV(e.target.result, fallback);
        evt.target.value = '';
        if (!list) { showToast('No targets found. Use the template: Unit, Target, Name, Standards'); return; }
        if (!list.course) list.course = 'My targets';
        const replacing = loadTargetLibrary().some(l => l.course === list.course);
        keepTargetList(list);
        pushUndoState();
        worksheetTargetList = JSON.parse(JSON.stringify(list));
        persistWorksheetToStorage();
        tagsChanged = true;
        renderTagQuestions();
        logAction(`imported target list (${list.targets.length} targets)`);
        showToast(`${replacing ? 'Updated' : 'Imported'} ${list.course}: ${list.targets.length} targets`);
      };
      reader.readAsText(file);
    }

    function downloadTargetTemplate() {
      const example = {
        course: 'Your course name',
        targets: [
          { unit: 'Unit 1', code: '1.1', name: 'Short name of the first target', standards: ['KY.HS.F.7a', 'KY.HS.F.2'] },
          { unit: 'Unit 1', code: '1.2a', name: 'One skill from target 1.2 (letters are optional)', standards: ['KY.HS.F.7b'] },
          { unit: 'Unit 1', code: '1.2b', name: 'Another skill from target 1.2', standards: [] }
        ]
      };
      const blob = new Blob(['\uFEFF' + targetListCSV(example)], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'target-list-template.csv';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Downloaded the template. Fill it in, then Import list.');
    }

    function copyTargetListPrompt() {
      const done = () => showToast('Prompt copied. Paste it into an AI chat with your targets and standards (never student information).');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(TARGET_LIST_PROMPT).then(done, () => showToast('Could not copy here. The prompt is also in TARGET-LISTS.md.'));
      else showToast('Could not copy here. The prompt is also in TARGET-LISTS.md.');
    }

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const modal = document.getElementById('tag-modal');
      if (modal && !modal.classList.contains('hidden')) closeTagQuestions();
    });
