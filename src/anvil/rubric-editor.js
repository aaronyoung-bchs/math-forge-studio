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
      const pr = document.getElementById('rubric-principles');
      if (pr) pr.value = rubricPrinciples();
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

    // ---------- Coverage by learning target (Step 11.6 part 3, shown in the Answer Key Check) ----------
    // Every point on the worksheet, counted toward learning targets. A rubric criterion counts toward its own target
    // if it has one, else its question's; any other question counts all its points toward each of its targets.
    // C / P / M come from rubric criteria; bubble-sheet questions and untagged criteria are "not tagged".
    function rubricCoverage(list) {
      const rows = new Map();
      const row = code => {
        if (!rows.has(code)) rows.set(code, { code, qs: new Set(), pts: 0, C: 0, P: 0, M: 0, none: 0 });
        return rows.get(code);
      };
      const loose = { qs: new Set(), pts: 0, C: 0, P: 0, M: 0, none: 0 };
      let total = 0, num = 0, multi = false;
      const add = (codes, n, tag, pts) => {
        const into = codes.length ? codes.map(row) : [loose];
        for (const r of into) { r.qs.add(n); r.pts += pts; r[tag || 'none'] += pts; }
      };
      for (const p of list) {
        if (isSection(p)) continue;
        num++;
        const targets = questionTargets(p);
        if (targets.length > 1) multi = true;
        targets.forEach(row);   // a question's target shows even if its criteria all count elsewhere
        const crit = takesRubric(p) ? rubricCriteria(p) : [];
        if (crit.length) crit.forEach(c => add(c.target ? [c.target] : targets, num, c.tag, 1));
        else add(targets, num, '', problemPoints(p));
        total += problemPoints(p);
      }
      // Targets of the same units in the target list, with no points here: shown as 0 so a gap is seen
      const units = new Set([...rows.keys()].map(c => targetInfo(c)?.unit).filter(Boolean));
      for (const t of (worksheetTargetList && worksheetTargetList.targets) || []) if (units.has(t.unit) && !rows.has(t.code)) row(t.code);
      const sorted = [...rows.values()].sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
      return { rows: sorted, loose, total, multi };
    }

    function rubricCoverageHTML(list) {
      const cov = rubricCoverage(list);
      if (!cov.rows.length) {
        return `<div class="mt-5 pt-3 border-t border-slate-200"><h3 class="font-bold text-slate-900">Points by learning target</h3>
          <p class="text-slate-500">No questions are tagged with learning targets yet (⋯ → Tag Questions).</p></div>`;
      }
      const cell = (v, strong) => `<td class="py-1 pr-3 text-right ${v ? (strong ? 'font-semibold' : '') : 'text-slate-300'}">${v ? Math.round(v * 100) / 100 : 0}</td>`;
      const line = (label, name, r) => `<tr class="border-t border-slate-100 ${r.pts ? '' : 'bg-amber-50/70'}">
          <td class="py-1 pr-3"><b>${label}</b>${name ? ` <span class="text-xs text-slate-500">${escapeXML(name)}</span>` : ''}</td>
          <td class="py-1 pr-3 text-xs text-slate-600">${r.qs.size ? [...r.qs].join(', ') : '<span class="text-amber-800">none</span>'}</td>
          ${cell(r.pts, true)}${cell(r.C)}${cell(r.P)}${cell(r.M)}${cell(r.none)}</tr>`;
      const zero = cov.rows.filter(r => !r.pts).length;
      return `<div class="mt-5 pt-3 border-t border-slate-200"><h3 class="font-bold text-slate-900">Points by learning target</h3>
        <p class="text-xs text-slate-500">Every point on the worksheet (${cov.total} in all). Rubric criteria count toward their own target, or their question’s. C / P / M come from rubric criteria; bubble-sheet questions and criteria with no tag are under “Not tagged”.${cov.multi ? ' A question with two targets counts toward both, so the column doesn’t add up to the total.' : ''}${zero ? ` <span class="text-amber-800 font-semibold">${zero} target${zero === 1 ? ' has' : 's have'} no points.</span>` : ''}</p>
        <table class="w-full text-left text-[13px] mt-2">
          <thead><tr class="text-[11px] uppercase tracking-wider text-slate-500"><th class="pb-1 pr-3">Target</th><th class="pb-1 pr-3">Questions</th><th class="pb-1 pr-3 text-right">Points</th><th class="pb-1 pr-3 text-right" title="Conceptual">C</th><th class="pb-1 pr-3 text-right" title="Procedural">P</th><th class="pb-1 pr-3 text-right" title="Communication">M</th><th class="pb-1 pr-3 text-right">Not tagged</th></tr></thead>
          <tbody>${cov.rows.map(r => line('LT ' + escapeXML(r.code), targetInfo(r.code)?.name || '', r)).join('')}${cov.loose.pts ? line('No target', '', cov.loose) : ''}</tbody>
        </table></div>`;
    }

    // ---------- The rubric sheet (Step 11.6 part 3): criteria by question, for grading or a PLC ----------
    const RUBRIC_PRINCIPLES_KEY = 'math_forge_rubric_principles';
    const RUBRIC_PRINCIPLES_DEFAULT = 'Each criterion is one point, earned or not, and scored on its own. Grade the skill, not the digit: an error carried from an earlier part doesn’t lose the later point. Equivalent forms earn credit.';

    function rubricPrinciples() {
      try { const v = localStorage.getItem(RUBRIC_PRINCIPLES_KEY); return v === null ? RUBRIC_PRINCIPLES_DEFAULT : v; } catch (e) { return RUBRIC_PRINCIPLES_DEFAULT; }
    }
    function setRubricPrinciples(v) {
      const t = String(v || '').replace(/\s+/g, ' ').trim().slice(0, 400);
      try { if (t === RUBRIC_PRINCIPLES_DEFAULT) localStorage.removeItem(RUBRIC_PRINCIPLES_KEY); else localStorage.setItem(RUBRIC_PRINCIPLES_KEY, t); } catch (e) { /* kept for this visit only */ }
    }
    function resetRubricPrinciples() {
      setRubricPrinciples(RUBRIC_PRINCIPLES_DEFAULT);
      const box = document.getElementById('rubric-principles');
      if (box) box.value = RUBRIC_PRINCIPLES_DEFAULT;
    }

    function rubricSheetHTML() {
      const title = document.getElementById('worksheet-title-input')?.value || 'Untitled Worksheet';
      const form = worksheetForms.length ? ` · Form ${activeFormLetter}` : '';
      const principles = rubricPrinciples();
      let num = 0;
      const blocks = [];
      problems.forEach(p => {
        if (isSection(p)) return;
        num++;
        if (!takesRubric(p)) return;
        const list = rubricCriteria(p);
        const pts = problemPoints(p);
        const head = `<div class="rs-head"><b>${num}.</b> <span class="rs-pts">${pts} point${pts === 1 ? '' : 's'}</span>${questionTargets(p).length ? ` <span class="rs-lt">LT ${escapeXML(questionTargets(p).join(', '))}</span>` : ''}</div>
          <div class="rs-q math-doc">${p.questionHTML || ''}</div>`;
        if (!list.length) { blocks.push(`<div class="rs-block">${head}<p class="wk-sub">No rubric yet: graded out of ${pts}.</p></div>`); return; }
        const rows = list.map((c, i) => {
          const part = criterionPartLabel(c);
          const look = criterionLookFor(p, c);
          const ex = (label, xs) => xs && xs.length ? `<div class="rs-ex"><b>${label}:</b> ${xs.map(escapeXML).join(' · ')}</div>` : '';
          return `<tr><td class="wk-num">${i + 1}</td><td class="rs-tag">${c.tag || ''}</td>
            <td>${part ? `(${part}) ` : ''}${escapeXML(criterionText(c))}${c.target ? ` <span class="rs-lt">LT ${escapeXML(c.target)}</span>` : ''}${ex('Earns', c.earns)}${ex('Doesn’t earn', c.misses)}</td>
            <td class="rs-look">${escapeXML(look)}</td><td class="rs-box"></td></tr>`;
        }).join('');
        blocks.push(`<div class="rs-block">${head}<table><thead><tr><th>#</th><th>Tag</th><th>Criterion</th><th>Look for</th><th>✓</th></tr></thead><tbody>${rows}</tbody></table></div>`);
      });
      return `<div class="wk-sheet rs-sheet">
        <h1>${escapeXML(title)}${escapeXML(form)}: rubric</h1>
        ${principles ? `<p class="rs-principles">${escapeXML(principles)}</p>` : ''}
        <p class="wk-sub">Tags: C conceptual · P procedural · M communication. For teachers only.</p>
        ${blocks.join('')}
      </div>`;
    }

    function printRubricSheet() {
      if (!problems.some(p => takesRubric(p))) { showToast('No questions graded by hand to list'); return; }
      const holder = document.getElementById('rubric-sheet-print');
      if (!holder) return;
      holder.innerHTML = rubricSheetHTML();
      document.body.classList.add('printing-rubric-sheet');
      const done = () => { document.body.classList.remove('printing-rubric-sheet'); holder.innerHTML = ''; };
      window.addEventListener('afterprint', done, { once: true });
      window.print();
    }
