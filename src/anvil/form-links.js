    /*
     * PARALLEL-FORM LINK (roadmap Step 11.6, after the rubric build): which Form A question each question on a
     * changed form ("Forms I'll change", or an unlinked form) stands for.
     * The link IS the question id: a copied question keeps its Form A question's id (core/forms.js), and Assay lines
     * forms up by id. So a question copied and then edited (new numbers) is already linked. What this adds:
     *  - a chip on each card of a changed form: "= A #4", or "Not on Form A" for a question added or rewritten there,
     *    with a menu to point it at the Form A question it stands for (or none);
     *  - the forms table: every Form A question beside its number, key and points on each form.
     * Pointing a question at a Form A question gives it that question's id. If another question on the same form
     * already has that id, it becomes "Not on Form A" (after a confirm). Undo puts both back.
     */

    function freshQuestionId() {
      return 'prob-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    }

    // Form A's questions (no sections), numbered: [{ n, p }]
    function formANumbered() {
      let n = 0;
      return formAList().filter(p => !isSection(p)).map(p => ({ n: ++n, p }));
    }

    function formLinkShort(p, max) {
      const t = rubricPlain(p.questionHTML || '') || '(no text)';
      return t.length > max ? t.slice(0, max - 1) + '…' : t;
    }

    // The chip on a card, only on a changed form (a linked form always matches; Form A is the original)
    function formLinkChipHTML(prob) {
      if (activeFormLetter === 'A' || activeFormIsLinked() || isSection(prob)) return '';
      const a = formANumbered();
      const at = a.find(x => x.p.id === prob.id);
      const opts = [`<option value="">Not on Form A</option>`].concat(a.map(x => `<option value="${escapeXML(x.p.id)}" ${at && at.p === x.p ? 'selected' : ''}>= A #${x.n}: ${escapeXML(formLinkShort(x.p, 40))}</option>`));
      return `<select onchange="setFormLink('${prob.id}', this.value)" aria-label="Which Form A question this stands for"
          title="Which Form A question this question stands for. Assay lines up results by it, and its learning targets come from Form A’s question."
          class="text-[11px] font-semibold border rounded px-1 py-0.5 max-w-[11rem] cursor-pointer ${at ? 'text-sky-800 bg-sky-50 border-sky-200' : 'text-amber-800 bg-amber-50 border-amber-300'}">${opts.join('')}</select>`;
    }

    function setFormLink(probId, aId) {
      const prob = problems.find(p => p.id === probId);
      if (!prob) return;
      if (aId && aId === prob.id) return;
      const a = formANumbered();
      const target = a.find(x => x.p.id === aId);
      const clash = aId ? problems.find(p => p !== prob && p.id === aId) : null;
      if (clash) {
        const num = problems.filter(p => !isSection(p)).indexOf(clash) + 1;
        if (!confirm(`Question #${num} on Form ${activeFormLetter} already stands for Form A #${target ? target.n : '?'}.\n\nMatch this question instead? #${num} becomes “Not on Form A”.`)) { renderProblems(); return; }
      }
      const done = commitChange('all', () => {
        if (clash) clash.id = freshQuestionId();
        const newId = aId || freshQuestionId();
        if (activeProblemId === prob.id) activeProblemId = newId;
        prob.id = newId;
      });
      if (done === false) { renderProblems(); return; }
      showToast(aId ? `Matched to Form A #${target ? target.n : '?'}` : 'Marked “Not on Form A”');
    }

    // ---------- The forms table: every form side by side ----------
    // A short key for a question, for comparing forms at a glance
    function formKeyShort(p) {
      if (!p) return '';
      let t = '';
      if (p.qType === 'mc') t = (p.mcChoices || []).map((_, i) => i).filter(i => isKeyChoice(p, i)).map(seqLetter).join(', ');
      else if (p.qType === 'matching') t = (p.matchPairs || []).map(x => String(x.answerLetter || '').trim().toUpperCase() || '?').join('');
      else if (p.gridIn && p.gridIn.answer) t = String(p.gridIn.answer);
      else if (p.qType === 'multipart') t = (p.multiParts || []).map(x => rubricPlain(x.answer)).filter(Boolean).join('; ');
      else t = rubricPlain(p.answerHTML || '');
      return t.length > 28 ? t.slice(0, 27) + '…' : t;
    }

    function formsTableHTML() {
      const letters = worksheetForms.map(f => f.letter);
      const a = formANumbered();
      const per = letters.map(L => {
        const list = formProblemsFor(L).filter(p => !isSection(p));
        const f = formByLetter(L);
        return { L, linked: !!(f && f.linked), list, byId: new Map(list.map((p, i) => [p.id, { p, n: i + 1 }])) };
      });
      let problemsFound = 0;
      const rows = a.map(({ n, p }) => {
        const ptsA = problemPoints(p);
        const cells = per.map(f => {
          const hit = f.byId.get(p.id);
          if (!hit) { problemsFound++; return `<td class="px-2 py-1 bg-amber-50 text-amber-800 text-xs">missing</td>`; }
          const pts = problemPoints(hit.p);
          const ptsOff = pts !== ptsA;
          const typeOff = hit.p.qType !== p.qType || !!hit.p.gridIn !== !!p.gridIn;
          if (ptsOff || typeOff) problemsFound++;
          return `<td class="px-2 py-1 ${ptsOff || typeOff ? 'bg-rose-50' : ''}"><b>#${hit.n}</b> <span class="font-mono text-xs text-emerald-800">${escapeXML(formKeyShort(hit.p))}</span>
            ${ptsOff ? `<div class="text-[11px] text-rose-700 font-semibold">${pts} pt${pts === 1 ? '' : 's'} (A: ${ptsA})</div>` : ''}${typeOff ? '<div class="text-[11px] text-rose-700 font-semibold">different question type</div>' : ''}</td>`;
        }).join('');
        return `<tr class="border-t border-slate-100 align-top"><td class="px-2 py-1"><b>${n}</b></td>
          <td class="px-2 py-1 text-xs text-slate-600 max-w-[16rem]">${escapeXML(formLinkShort(p, 60))}</td>
          <td class="px-2 py-1"><span class="font-mono text-xs text-emerald-800">${escapeXML(formKeyShort(p))}</span> <span class="text-[11px] text-slate-500">${ptsA} pt${ptsA === 1 ? '' : 's'}</span></td>${cells}</tr>`;
      }).join('');
      const extras = per.map(f => {
        const aIds = new Set(a.map(x => x.p.id));
        const own = f.list.map((p, i) => ({ p, n: i + 1 })).filter(x => !aIds.has(x.p.id));
        if (!own.length) return '';
        problemsFound += own.length;
        return `<li><b>Form ${f.L}:</b> ${own.map(x => `#${x.n} <span class="text-slate-500">(${escapeXML(formLinkShort(x.p, 30))})</span>`).join(', ')}</li>`;
      }).join('');
      return `<p class="text-slate-600">Each row is a Form A question; each column shows its number, key and points on that form. Assay lines results up by these rows. ${problemsFound ? `<span class="text-amber-800 font-semibold">${problemsFound} thing${problemsFound === 1 ? '' : 's'} to look at (shaded).</span>` : '<span class="text-emerald-700 font-semibold">Every form matches Form A.</span>'}</p>
        <div class="overflow-auto border border-slate-200 rounded-lg mt-2"><table class="w-full text-left text-[13px]"><thead class="bg-slate-50"><tr class="text-[11px] uppercase tracking-wider text-slate-500">
          <th class="px-2 py-1.5">A #</th><th class="px-2 py-1.5">Question</th><th class="px-2 py-1.5">Form A key</th>${per.map(f => `<th class="px-2 py-1.5">Form ${f.L}${f.linked ? ' 🔗' : ''}</th>`).join('')}
        </tr></thead><tbody>${rows}</tbody></table></div>
        ${extras ? `<div class="mt-3"><p class="font-semibold text-amber-800">Not on Form A</p><p class="text-xs text-slate-500">Added or rewritten on that form. If one stands for a Form A question, open that form and pick it in the question’s “Not on Form A” menu; otherwise Assay counts it on its own.</p><ul class="list-disc pl-5 text-[13px]">${extras}</ul></div>` : ''}
        <p class="text-xs text-slate-500 mt-3">🔗 = shuffled version (always matches). A point total that differs from Form A’s is shaded: parallel questions should be worth the same.</p>`;
    }

    function openFormsTable() {
      if (!worksheetForms.length) { showToast('This worksheet has only Form A'); return; }
      const body = document.getElementById('forms-table-body');
      if (!body) return;
      body.innerHTML = formsTableHTML();
      document.getElementById('forms-table-modal')?.classList.remove('hidden');
    }

    function closeFormsTable() {
      document.getElementById('forms-table-modal')?.classList.add('hidden');
    }

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const modal = document.getElementById('forms-table-modal');
      if (modal && !modal.classList.contains('hidden')) closeFormsTable();
    });
