    /*
     * ⋯ → RUBRICS (roadmap Step 11.6, part 1; the model is core/rubric.js)
     * One list, a section per Form A question graded by hand. "Start from the key" makes one criterion per part, then
     * the teacher writes what earns each point, tags it C / P / M, and picks a target. Examples are optional.
     * Edits go on Form A; linked forms are copies of it, so they show the same rubric (with their own keys).
     * The rubric shows on the card in Key view only, and never prints on a student copy.
     */
    let rubricChanged = false;
    const rubricOpenExamples = new Set();   // criterion ids whose examples are showing

    function openRubrics(focusProbId) {
      rubricChanged = false;
      renderRubrics();
      document.getElementById('rubric-modal')?.classList.remove('hidden');
      const block = focusProbId ? document.querySelector(`#rubric-modal [data-rubric-prob="${focusProbId}"]`) : null;
      if (block) block.scrollIntoView({ block: 'start' });
      const first = (block || document).querySelector('#rubric-modal input[data-crit], #rubric-modal button[data-rubric-start]');
      if (first) first.focus();
    }

    function closeRubrics() {
      document.getElementById('rubric-modal')?.classList.add('hidden');
      if (rubricChanged) {
        const f = activeFormLetter !== 'A' ? formByLetter(activeFormLetter) : null;
        if (f && f.linked) problems = buildLinkedForm(formAList(), f);
        renderProblems();
      }
      rubricChanged = false;
    }

    function rubricSummaryText(prob) {
      const list = rubricCriteria(prob);
      if (!list.length) {
        const pts = problemPoints(prob);
        return `No rubric yet · worth ${pts} point${pts === 1 ? '' : 's'}`;
      }
      const n = rubricTagCounts(prob);
      const tags = RUBRIC_TAGS.filter(t => n[t]).map(t => `${n[t]} ${t}`);
      if (n.none) tags.push(`${n.none} untagged`);
      return `${list.length} criteri${list.length === 1 ? 'on' : 'a'} · ${list.length} point${list.length === 1 ? '' : 's'} · ${tags.join(' · ')}`;
    }

    function rubricCriterionRowHTML(prob, c, i, count) {
      const pid = prob.id;
      const multi = prob.qType === 'multipart' && (prob.multiParts || []).length > 0;
      const partSel = multi ? `<select aria-label="Part" onchange="setCriterionField('${pid}', '${c.id}', 'part', this.value)" class="border border-slate-300 rounded-md px-1 py-1 text-[13px] bg-white">
          <option value="" ${c.part === null ? 'selected' : ''}>All</option>
          ${prob.multiParts.map((_, k) => `<option value="${k}" ${c.part === k ? 'selected' : ''}>(${String.fromCharCode(97 + k)})</option>`).join('')}
        </select>` : '';
      const lookFor = criterionLookFor(prob, c);
      const targets = questionTargets(prob);
      const targetOpts = targets.includes(c.target) || !c.target ? targets : [c.target, ...targets];
      const targetSel = targetOpts.length ? `<select aria-label="Learning target" onchange="setCriterionField('${pid}', '${c.id}', 'target', this.value)" class="border border-slate-300 rounded-md px-1 py-1 text-[13px] bg-white" title="Learning target this point counts toward">
          <option value="">No target</option>
          ${targetOpts.map(t => `<option value="${escapeXML(t)}" ${c.target === t ? 'selected' : ''}>LT ${escapeXML(t)}</option>`).join('')}
        </select>` : '';
      const exCount = (c.earns || []).length + (c.misses || []).length;
      const open = rubricOpenExamples.has(c.id);
      const examples = open ? `<div class="col-span-full ml-6 mb-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label class="text-[11px] font-semibold text-emerald-800">Earns the point (one per line)
            <textarea data-crit-ex="${c.id}" rows="3" onchange="setCriterionField('${pid}', '${c.id}', 'earns', this.value)" class="mt-0.5 w-full border border-slate-300 rounded-md px-2 py-1 text-[13px] font-normal text-slate-800" placeholder="3(4)^(n-1)">${escapeXML((c.earns || []).join('\n'))}</textarea></label>
          <label class="text-[11px] font-semibold text-rose-800">Doesn't earn the point (one per line)
            <textarea rows="3" onchange="setCriterionField('${pid}', '${c.id}', 'misses', this.value)" class="mt-0.5 w-full border border-slate-300 rounded-md px-2 py-1 text-[13px] font-normal text-slate-800" placeholder="a value under the wrong label">${escapeXML((c.misses || []).join('\n'))}</textarea></label>
        </div>` : '';
      return `<div class="flex flex-wrap items-center gap-1.5 py-1">
          <span class="w-5 text-right text-xs font-bold text-slate-400">${i + 1}</span>
          ${partSel}
          <input data-crit="${c.id}" value="${escapeXML(c.text)}" maxlength="${RUBRIC_TEXT_MAX}" onchange="setCriterionField('${pid}', '${c.id}', 'text', this.value)" placeholder="${escapeXML(criterionText({ ...c, text: '' }))}" class="flex-1 min-w-[180px] border border-slate-300 rounded-md px-2 py-1 text-[13px]" title="What earns this point. Blank means the correct answer.">
          <span class="w-36 truncate text-[12px] font-mono ${lookFor ? 'text-emerald-800' : 'text-slate-400 italic font-sans'}" title="${escapeXML(lookFor ? 'Look for (from the key): ' + lookFor : 'No key typed yet')}">${escapeXML(lookFor || 'no key yet')}</span>
          <select aria-label="Tag" onchange="setCriterionField('${pid}', '${c.id}', 'tag', this.value)" class="border border-slate-300 rounded-md px-1 py-1 text-[13px] bg-white" title="C conceptual, P procedural, M communication">
            <option value="" ${c.tag ? '' : 'selected'}>Tag</option>
            ${RUBRIC_TAGS.map(t => `<option value="${t}" ${c.tag === t ? 'selected' : ''} title="${RUBRIC_TAG_NAMES[t]}">${t}</option>`).join('')}
          </select>
          ${targetSel}
          <button type="button" onclick="toggleCriterionExamples('${pid}', '${c.id}')" class="text-xs ${exCount ? 'text-indigo-700 font-semibold' : 'text-slate-500'} hover:underline cursor-pointer" title="Optional: example answers that earn or don't earn this point">${open ? '▾' : '▸'} Examples${exCount ? ` (${exCount})` : ''}</button>
          <button type="button" onclick="moveCriterion('${pid}', '${c.id}', -1)" ${i === 0 ? 'disabled' : ''} class="text-slate-400 hover:text-slate-700 disabled:opacity-30 px-1 cursor-pointer" title="Move up">↑</button>
          <button type="button" onclick="removeCriterion('${pid}', '${c.id}')" class="text-slate-400 hover:text-rose-600 font-bold px-1 cursor-pointer" title="Remove">×</button>
          ${examples}
        </div>`;
    }

    function rubricQuestionHTML(p, num) {
      const list = rubricCriteria(p);
      const head = `<div class="flex flex-wrap items-baseline gap-2"><span class="font-bold text-indigo-700">${num}</span><span class="text-slate-700 flex-1 min-w-0 truncate">${escapeXML(plainPreview(p.questionHTML)) || '<span class="italic text-slate-400">(no prompt yet)</span>'}</span><span data-rubric-sum class="text-xs text-slate-500">${escapeXML(rubricSummaryText(p))}</span></div>`;
      const rows = list.map((c, i) => rubricCriterionRowHTML(p, c, i, list.length)).join('');
      const actions = list.length
        ? (list.length < RUBRIC_MAX_CRITERIA ? `<button type="button" onclick="addCriterion('${p.id}')" class="text-xs text-indigo-700 hover:underline font-semibold cursor-pointer">+ Add a criterion</button>` : '')
        : `<button type="button" data-rubric-start="${p.id}" onclick="startRubricFromKey('${p.id}')" class="text-xs px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer">Start from the key</button>
           <span class="text-xs text-slate-500">${p.qType === 'multipart' && (p.multiParts || []).length ? `one point per part (${p.multiParts.length})` : 'one point to start; add more as needed'}</span>`;
      return `<div data-rubric-prob="${p.id}" class="border-t border-slate-100 py-2">${head}<div class="ml-5 mt-1">${rows}<div class="flex items-center gap-2 mt-1">${actions}</div></div></div>`;
    }

    function renderRubrics() {
      const body = document.getElementById('rubric-modal-body');
      if (!body) return;
      let num = 0;
      const parts = [];
      formAList().forEach(p => {
        if (isSection(p)) return;
        num++;
        if (takesRubric(p)) parts.push(rubricQuestionHTML(p, num));
      });
      const separate = worksheetForms.filter(f => !f.linked).map(f => f.letter);
      body.innerHTML = `
        <p class="text-xs text-slate-500">For questions you grade by hand. Each criterion is worth one point, earned or not, and each one is scored on its own. A question with a rubric is worth one point per criterion. "Look for" comes from the key. Tags: C conceptual, P procedural, M communication.${worksheetForms.length ? ' The rubric is written for Form A, and every linked form keeps it.' : ''}${separate.length ? ` Form${separate.length > 1 ? 's' : ''} ${separate.join(', ')} ${separate.length > 1 ? 'are separate copies, so they keep the rubric they had when they were made' : 'is a separate copy, so it keeps the rubric it had when it was made'}.` : ''} Never printed on a student copy.</p>
        ${parts.length ? parts.join('') : '<p class="text-slate-500 py-3">No questions you grade by hand yet. Rubrics are for open response (without a grid-in), multi-part, proof and graphing questions.</p>'}`;
    }

    // Change the rubric on Form A's copy of the question, then save
    function editRubric(probId, change, redraw) {
      const q = formAList().find(p => p.id === probId);
      if (!q) return;
      pushUndoState();
      if (!q.rubric || !Array.isArray(q.rubric.criteria)) q.rubric = { criteria: [] };
      if (change(q) === false) return;
      normalizeRubric(q);
      persistWorksheetToStorage();
      rubricChanged = true;
      if (redraw !== false) renderRubrics();
    }

    function startRubricFromKey(probId) {
      editRubric(probId, q => { q.rubric.criteria = rubricFromKey(q); });
      document.querySelector(`#rubric-modal [data-rubric-prob="${probId}"] input[data-crit]`)?.focus();
    }

    function addCriterion(probId) {
      let newId = '';
      editRubric(probId, q => {
        if (q.rubric.criteria.length >= RUBRIC_MAX_CRITERIA) return false;
        const last = q.rubric.criteria[q.rubric.criteria.length - 1];
        newId = newCriterionId();
        q.rubric.criteria.push({ id: newId, part: last ? last.part : null, text: '', tag: '', target: '' });
      });
      // An empty criterion still counts as a point ("Correct answer"), so it's saved right away
      document.querySelector(`#rubric-modal input[data-crit="${newId}"]`)?.focus();
    }

    function setCriterionField(probId, critId, field, value) {
      const q = formAList().find(p => p.id === probId);
      const c = rubricCriteria(q).find(x => x.id === critId);
      if (!c) return;
      let val;
      if (field === 'part') val = value === '' ? null : Number(value);
      else if (field === 'earns' || field === 'misses') val = cleanRubricExamples(String(value).split('\n'));
      else if (field === 'text') val = cleanRubricText(value, RUBRIC_TEXT_MAX);
      else val = String(value);
      if (JSON.stringify(val) === JSON.stringify(c[field] === undefined && (field === 'earns' || field === 'misses') ? [] : c[field])) return;
      // Text and examples are typed in place, so the list isn't drawn again (that would lose the cursor)
      const redraw = field === 'part' || field === 'tag' || field === 'target';
      editRubric(probId, qq => {
        const cc = qq.rubric.criteria.find(x => x.id === critId);
        if (!cc) return false;
        if ((field === 'earns' || field === 'misses') && !val.length) delete cc[field]; else cc[field] = val;
      }, redraw);
      if (!redraw) {
        const sum = document.querySelector(`#rubric-modal [data-rubric-prob="${probId}"] [data-rubric-sum]`);
        if (sum) sum.textContent = rubricSummaryText(formAList().find(p => p.id === probId));
      }
    }

    function moveCriterion(probId, critId, dir) {
      editRubric(probId, q => {
        const list = q.rubric.criteria;
        const i = list.findIndex(x => x.id === critId);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= list.length) return false;
        [list[i], list[j]] = [list[j], list[i]];
      });
    }

    function removeCriterion(probId, critId) {
      editRubric(probId, q => {
        const before = q.rubric.criteria.length;
        q.rubric.criteria = q.rubric.criteria.filter(x => x.id !== critId);
        if (q.rubric.criteria.length === before) return false;
      });
      rubricOpenExamples.delete(critId);
    }

    function toggleCriterionExamples(probId, critId) {
      if (rubricOpenExamples.has(critId)) rubricOpenExamples.delete(critId); else rubricOpenExamples.add(critId);
      renderRubrics();
      if (rubricOpenExamples.has(critId)) document.querySelector(`#rubric-modal textarea[data-crit-ex="${critId}"]`)?.focus();
    }

    // The card's rubric button: the count when there is one; in Key view, a way in when there isn't
    function rubricCardButtonHTML(prob) {
      if (!takesRubric(prob)) return '';
      const n = rubricCriteria(prob).length;
      if (!n && !showAnswerKey) return '';
      return `<button type="button" onclick="openRubrics('${prob.id}')" title="${n ? `Rubric: ${n} criteri${n === 1 ? 'on' : 'a'}, ${n} point${n === 1 ? '' : 's'} (click to change)` : 'Add a rubric for grading this question by hand'}" class="text-[11px] font-semibold ${n ? 'text-indigo-800 bg-indigo-50 border-indigo-200' : 'text-slate-500 bg-white border-slate-200 border-dashed'} border px-1.5 py-0.5 rounded cursor-pointer">📋 ${n ? n + ' pt' + (n === 1 ? '' : 's') : 'Rubric'}</button>`;
    }

    // The rubric under the question in Key view (screen only for now; the printed rubric sheet comes later)
    function rubricKeyHTML(prob) {
      if (!showAnswerKey || !takesRubric(prob)) return '';
      const list = rubricCriteria(prob);
      if (!list.length) return '';
      const rows = list.map(c => {
        const part = criterionPartLabel(c);
        const look = criterionLookFor(prob, c);
        return `<div class="flex items-baseline gap-2 py-0.5">
            <span class="inline-block w-5 text-center text-[11px] font-bold rounded ${c.tag ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-500'}" title="${c.tag ? RUBRIC_TAG_NAMES[c.tag] : 'No tag yet'}">${c.tag || '–'}</span>
            ${part ? `<span class="text-slate-500">(${part})</span>` : ''}
            <span class="flex-1">${escapeXML(criterionText(c))}${c.target ? ` <span class="text-[11px] text-emerald-700">LT ${escapeXML(c.target)}</span>` : ''}${(c.earns || []).length + (c.misses || []).length ? ` <span class="text-[11px] text-slate-500">· ${(c.earns || []).length + (c.misses || []).length} example${(c.earns || []).length + (c.misses || []).length === 1 ? '' : 's'}</span>` : ''}</span>
            ${look ? `<span class="font-mono text-[12px] text-emerald-800 max-w-[40%] truncate" title="${escapeXML(look)}">${escapeXML(look)}</span>` : ''}
          </div>`;
      }).join('');
      return `<div class="no-print mt-2 rounded-lg border border-indigo-200 bg-indigo-50/60 px-3 py-1.5 text-[13px] text-slate-800 cursor-pointer" onclick="openRubrics('${prob.id}')" title="Click to change the rubric">
          <div class="text-[11px] font-bold uppercase tracking-wider text-indigo-800 mb-0.5">Rubric · ${list.length} point${list.length === 1 ? '' : 's'}</div>
          ${rows}
        </div>`;
    }

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const modal = document.getElementById('rubric-modal');
      if (modal && !modal.classList.contains('hidden')) closeRubrics();
    });
