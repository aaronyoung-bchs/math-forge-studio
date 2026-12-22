    /*
     * ANSWER KEYS FOR THE BUBBLE SHEET (roadmap Step 11.2)
     * 1. Grid-in setup on an open-response question: the answer, values also accepted, and a tolerance.
     *    Typing doesn't redraw the card (so Tab moves on normally); only the status line under the boxes updates.
     * 2. The Answer Key Check panel: every answer the bubble sheet reads, with its key, and anything that looks wrong.
     *    A wrong or missing key grades a whole class wrong, so this is the place to look before printing.
     */
    function renderGridInSetupHTML(prob) {
      const id = prob.id;
      const g = prob.gridIn || {};
      const box = 'border border-slate-300 rounded px-1.5 py-0.5 bg-white font-mono text-slate-900 focus:outline-none focus:border-indigo-500';
      return `
          <div class="no-print mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 bg-sky-50 border border-sky-200 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-600">
            <label class="flex items-center gap-1"><span class="font-semibold">Answer</span>
              <input type="text" maxlength="16" value="${escapeXML(g.answer || '')}" placeholder="2/3" onchange="setGridInField('${id}', 'answer', this.value)" class="w-20 ${box}"></label>
            <label class="flex items-center gap-1" title="Other values that are also right, separated by commas (for example, a second solution)"><span class="font-semibold">Also accept</span>
              <input type="text" maxlength="80" value="${escapeXML((g.also || []).join(', '))}" placeholder="optional" onchange="setGridInField('${id}', 'also', this.value)" class="w-28 ${box}"></label>
            <label class="flex items-center gap-1" title="Accept anything this close to the answer. Leave blank for exact answers (any equal form is right, like 1/2 and .5)"><span class="font-semibold">±</span>
              <input type="text" inputmode="decimal" maxlength="10" value="${g.tolerance > 0 ? g.tolerance : ''}" placeholder="exact" onchange="setGridInField('${id}', 'tolerance', this.value)" class="w-16 ${box}"></label>
            <span id="gridin-status-${id}" class="basis-full">${gridInStatusHTML(prob.gridIn)}</span>
          </div>`;
    }

    function gridInStatusHTML(gridIn) {
      const issues = gridInKeyProblems(gridIn);
      if (issues.length) return `<span class="text-rose-700 font-semibold">${escapeXML(issues.join('. '))}</span>`;
      // Show the teacher's own form when it fits in the boxes (0.125 as .125), otherwise the shortest one that does
      const typed = String(gridIn.answer).trim().replace(/[\u2212\u2013]/g, '-').replace(/^(-?)0\./, '$1.');
      const form = typed.replace(/^-/, '').length <= GRID_IN_COLUMNS ? typed : gridInShortestForm(parseGridValue(gridIn.answer));
      // A long decimal counts only when it fills every box (the SAT rule), so show those forms too
      const v = parseGridValue(gridIn.answer);
      const fills = gridNeedsFill(v) ? [...new Set([gridFillForm(v, false), gridFillForm(v, true)].filter(f => f && f !== form))] : [];
      const fillText = fills.length ? ` (or <b class="font-mono">${fills.map(escapeXML).join('</b> / <b class="font-mono">')}</b>, filling every box)` : '';
      return `<span class="text-emerald-700">Read from the bubble sheet. ${form ? 'Students can grid it as <b class="font-mono">' + escapeXML(form) + '</b>' + fillText + '. ' : ''}Any equal form counts (1/2 = .5).</span>`;
    }

    function setGridInMode(probId, on) {
      const prob = problems.find(p => p.id === probId);
      if (!prob) return;
      commitChange(probId, () => {
        if (on) prob.gridIn = prob.gridIn || { answer: '' };
        else delete prob.gridIn;
      });
    }

    function setGridInField(probId, key, raw) {
      const prob = problems.find(p => p.id === probId);
      if (!prob || !prob.gridIn) return;
      const next = { ...prob.gridIn };
      if (key === 'answer') next.answer = String(raw || '').trim();
      else if (key === 'also') {
        const list = String(raw || '').split(/[,;]+/).map(s => s.trim()).filter(Boolean);
        if (list.length) next.also = list; else delete next.also;
      } else if (key === 'tolerance') {
        const t = String(raw || '').trim();
        if (t === '') delete next.tolerance; else next.tolerance = Number(t);
      }
      commitChange(null, () => { prob.gridIn = normalizeGridIn(next) || { answer: '' }; });
      const status = document.getElementById('gridin-status-' + probId);
      if (status) status.innerHTML = gridInStatusHTML(prob.gridIn);
      const keyLine = document.getElementById('gridin-key-' + probId);
      if (keyLine) keyLine.textContent = gridInKeyText(prob.gridIn);
    }

    // Every answer the bubble sheet reads, with its key and any problems: [{ row, type, key, issues, notes }]
    function answerKeyCheckItems() {
      const { rows, teacherGraded } = bubbleSheetRows(problems);
      const byId = new Map(problems.map(p => [p.id, p]));
      const blank = html => !String(html || '').replace(/<[^>]*>|&nbsp;|\u200b|\s/g, '');
      const items = rows.map(row => {
        const p = byId.get(row.probId);
        const issues = [], notes = [];
        let type, key;
        if (row.kind === 'mc') {
          type = 'Multiple choice';
          key = String.fromCharCode(65 + p.mcCorrect);
          if (p.mcChoices.every(blank)) issues.push('All the choices are blank');
          else if (blank(p.mcChoices[p.mcCorrect])) issues.push('Choice ' + key + ', the key, is blank');
        } else if (row.kind === 'selectall') {
          type = 'Select all';
          const list = p.mcCorrectList || [];
          key = list.length ? list.map(i => String.fromCharCode(65 + i)).join(', ') : '—';
          if (!list.length) issues.push('No correct choices marked');
          for (const i of list) if (blank(p.mcChoices[i])) issues.push('Choice ' + String.fromCharCode(65 + i) + ' is marked correct but is blank');
        } else if (row.kind === 'match') {
          type = 'Matching';
          const letter = String(p.matchPairs[row.item].answerLetter || '').trim().toUpperCase();
          const last = row.letters[row.letters.length - 1];
          key = letter || '—';
          if (!letter) issues.push('No answer letter');
          else if (!row.letters.includes(letter)) issues.push('"' + letter + '" isn\'t one of A–' + last);
          else {
            const also = p.matchPairs.map((pair, i) => i !== row.item && String(pair.answerLetter || '').trim().toUpperCase() === letter ? row.q + String.fromCharCode(97 + i) : null).filter(Boolean);
            if (also.length) notes.push(letter + ' is also the answer to ' + also.join(', '));
          }
        } else {
          type = 'Grid-in';
          key = String(p.gridIn.answer || '').trim() || '—';
          if (p.gridIn.also && p.gridIn.also.length) key += ' (also ' + p.gridIn.also.join(', ') + ')';
          if (p.gridIn.tolerance > 0) key += ' ±' + p.gridIn.tolerance;
          issues.push(...gridInKeyProblems(p.gridIn));
        }
        return { row, type, key, issues, notes };
      });
      return { items, teacherGraded };
    }

    function answerKeyProblemCount() {
      return answerKeyCheckItems().items.filter(it => it.issues.length).length;
    }

    function openAnswerKeyCheck() {
      const modal = document.getElementById('answer-key-modal');
      if (!modal) return;
      const { items, teacherGraded } = answerKeyCheckItems();
      const bad = items.filter(it => it.issues.length).length;
      const grids = items.filter(it => it.row.kind === 'grid').length;
      const head = [];
      if (!items.length) {
        head.push('<p>Nothing on this worksheet is read from a bubble sheet. Multiple choice, matching and grid-in questions are.</p>');
      } else {
        head.push(`<p><b>${items.length} answer${items.length === 1 ? '' : 's'} on the bubble sheet</b>${grids ? ` (${grids} grid-in${grids === 1 ? '' : 's'})` : ''}. ${bad ? `<span class="text-rose-700 font-semibold">${bad} need${bad === 1 ? 's' : ''} a look.</span>` : '<span class="text-emerald-700 font-semibold">No problems found.</span>'}</p>`);
      }
      if (teacherGraded.length) head.push(`<p class="text-slate-600">Graded by you, not on the sheet: ${teacherGraded.join(', ')}.</p>`);
      // A forgotten key stays on A (every new question starts there), so show how the single-answer keys spread out
      const mcKeys = items.filter(it => it.row.kind === 'mc').map(it => it.key);
      if (mcKeys.length >= 3) {
        const letters = [...new Set(items.filter(it => it.row.kind === 'mc').flatMap(it => it.row.letters))].sort();
        const spread = letters.map(L => L + ' ' + mcKeys.filter(k => k === L).length).join(' · ');
        head.push(`<p class="text-slate-600">Multiple-choice keys: ${spread}</p>`);
        if (new Set(mcKeys).size === 1) head.push(`<p class="text-amber-700 font-semibold">Every multiple-choice key is ${mcKeys[0]}. New questions start at A, so check each key is really set.</p>`);
      }
      const rowsHTML = items.map(it => {
        const status = it.issues.length
          ? `<span class="text-rose-700 font-semibold">${escapeXML(it.issues.join('. '))}</span>`
          : `<span class="text-emerald-700">✓ OK</span>${it.notes.length ? ` <span class="text-amber-700">${escapeXML(it.notes.join('. '))}</span>` : ''}`;
        return `<tr onclick="goToQuestionFromKeyCheck('${it.row.probId}')" class="border-t border-slate-100 hover:bg-indigo-50 cursor-pointer ${it.issues.length ? 'bg-rose-50/60' : ''}" title="Go to this question">
          <td class="py-1.5 pr-3 font-bold text-slate-900">${escapeXML(it.row.label)}</td>
          <td class="py-1.5 pr-3 text-slate-600 whitespace-nowrap">${it.type}</td>
          <td class="py-1.5 pr-3 font-mono font-semibold text-rose-800">${escapeXML(it.key)}</td>
          <td class="py-1.5">${status}</td></tr>`;
      }).join('');
      document.getElementById('answer-key-body').innerHTML = head.join('') + (items.length ? `
        <table class="w-full text-left text-[13px] mt-3">
          <thead><tr class="text-[11px] uppercase tracking-wider text-slate-500"><th class="pb-1 pr-3">#</th><th class="pb-1 pr-3">Type</th><th class="pb-1 pr-3">Key</th><th class="pb-1">Check</th></tr></thead>
          <tbody>${rowsHTML}</tbody>
        </table>` : '') + rubricCoverageHTML(problems);
      modal.classList.remove('hidden');
    }

    function closeAnswerKeyCheck() {
      document.getElementById('answer-key-modal')?.classList.add('hidden');
    }

    function goToQuestionFromKeyCheck(probId) {
      closeAnswerKeyCheck();
      closeBubbleSheetDialog();
      const card = document.querySelector(`[data-card-prob-id="${probId}"]`);
      if (!card) return;
      card.scrollIntoView({ block: 'center', behavior: 'smooth' });
      card.classList.add('ring-2', 'ring-amber-400');
      setTimeout(() => card.classList.remove('ring-2', 'ring-amber-400'), 1600);
    }

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const modal = document.getElementById('answer-key-modal');
      if (modal && !modal.classList.contains('hidden')) { e.stopImmediatePropagation(); closeAnswerKeyCheck(); }
    }, true);
