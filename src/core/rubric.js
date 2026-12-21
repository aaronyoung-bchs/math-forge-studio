    /*
     * RUBRIC CRITERIA (roadmap Step 11.6, part 1; spec: PROPOSAL-rubric-criteria.md, Aaron 2026-12-21)
     * Questions the teacher grades by hand can carry a rubric: a list of criteria, each worth one point, earned or not.
     * No half credit and no weights (two half-points are two criteria). Criteria score independently.
     *   prob.rubric = { criteria: [ { id, part, text, tag, target, earns, misses } ] }
     *     part    multi-part questions: index of the part (0 = a); null = the whole question
     *     text    what earns the point ('' = "Correct answer", with the key shown beside it)
     *     tag     'C' (conceptual), 'P' (procedural), 'M' (communication) or '' (none yet)
     *     target  one of the question's learning targets, or ''
     *     earns / misses   optional example answers that earn / don't earn the point (the settled calls)
     * The value to look for is never stored: it is read from the key (the part's answer, or the question's), so a copy
     * or another form with its own key shows its own value. With a rubric, the question is worth one point per criterion.
     * Plain text, never HTML.
     */
    const RUBRIC_MAX_CRITERIA = 20;
    const RUBRIC_TEXT_MAX = 200;
    const RUBRIC_EXAMPLE_MAX = 160;
    const RUBRIC_EXAMPLES_MAX = 8;
    const RUBRIC_TAGS = ['C', 'P', 'M'];
    const RUBRIC_TAG_NAMES = { C: 'Conceptual', P: 'Procedural', M: 'Communication' };

    function cleanRubricText(t, max) {
      return typeof t === 'string' || typeof t === 'number' ? String(t).replace(/\s+/g, ' ').trim().slice(0, max) : '';
    }

    function newCriterionId() {
      return 'cr-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    }

    function cleanRubricExamples(list) {
      return (Array.isArray(list) ? list : []).map(x => cleanRubricText(x, RUBRIC_EXAMPLE_MAX)).filter(Boolean).slice(0, RUBRIC_EXAMPLES_MAX);
    }

    // Clean a question's rubric as read from a file or edited (called by normalizeProblemList). An empty one is left out.
    function normalizeRubric(prob) {
      if (prob.rubric === undefined) return;
      const r = prob.rubric;
      if (!r || typeof r !== 'object' || Array.isArray(r) || isSection(prob)) { delete prob.rubric; return; }
      const partCount = prob.qType === 'multipart' && Array.isArray(prob.multiParts) ? prob.multiParts.length : 0;
      const seen = new Set();
      const criteria = (Array.isArray(r.criteria) ? r.criteria : [])
        .filter(c => c && typeof c === 'object' && !Array.isArray(c))
        .slice(0, RUBRIC_MAX_CRITERIA)
        .map(c => {
          const out = {};
          for (const k of Object.keys(c)) if (!['id', 'part', 'text', 'tag', 'target', 'earns', 'misses'].includes(k)) out[k] = c[k];   // newer details, kept
          let id = typeof c.id === 'string' && c.id ? c.id.slice(0, 40) : '';
          if (!id || seen.has(id)) id = newCriterionId();
          seen.add(id);
          out.id = id;
          out.part = Number.isInteger(c.part) && c.part >= 0 && c.part < partCount ? c.part : null;
          out.text = cleanRubricText(c.text, RUBRIC_TEXT_MAX);
          out.tag = RUBRIC_TAGS.includes(c.tag) ? c.tag : '';
          out.target = cleanRubricText(c.target, 24);
          const earns = cleanRubricExamples(c.earns);
          const misses = cleanRubricExamples(c.misses);
          if (earns.length) out.earns = earns;
          if (misses.length) out.misses = misses;
          return out;
        });
      if (!criteria.length) { delete prob.rubric; return; }
      const extras = {};
      for (const k of Object.keys(r)) if (k !== 'criteria') extras[k] = r[k];
      prob.rubric = { ...extras, criteria };
    }

    function rubricCriteria(prob) {
      return prob && prob.rubric && Array.isArray(prob.rubric.criteria) ? prob.rubric.criteria : [];
    }

    // Questions graded by hand take a rubric (open response without a grid-in, multi-part, proof, graphing)
    function takesRubric(prob) {
      return !!prob && !isSection(prob) && problemGrading(prob) === 'hand';
    }

    // { C, P, M, none } counts for a question's criteria
    function rubricTagCounts(prob) {
      const n = { C: 0, P: 0, M: 0, none: 0 };
      rubricCriteria(prob).forEach(c => { if (n[c.tag] !== undefined && c.tag) n[c.tag]++; else n.none++; });
      return n;
    }

    // Plain text of a bit of the question's HTML (keys are typed as rich text)
    function rubricPlain(html) {
      const d = document.createElement('div');
      d.innerHTML = String(html || '');
      return (d.textContent || '').replace(/\s+/g, ' ').trim();
    }

    // What to look for: the part's answer, or the question's answer, as plain text from the key
    function criterionLookFor(prob, c) {
      if (c.part !== null && c.part !== undefined && prob.qType === 'multipart') {
        const part = (prob.multiParts || [])[c.part];
        return part ? rubricPlain(part.answer) : '';
      }
      return rubricPlain(prob.answerHTML);
    }

    function criterionPartLabel(c) {
      return c.part === null || c.part === undefined ? '' : String.fromCharCode(97 + c.part);
    }

    function criterionText(c) {
      if (c.text) return c.text;
      const part = criterionPartLabel(c);
      return part ? `Correct answer for (${part})` : 'Correct answer';
    }

    // "Start from the key": one criterion per part (or one for the whole question), text left for the teacher
    function rubricFromKey(prob) {
      const parts = prob.qType === 'multipart' && Array.isArray(prob.multiParts) ? prob.multiParts : [];
      const list = parts.length ? parts.map((_, i) => i) : [null];
      return list.slice(0, RUBRIC_MAX_CRITERIA).map(part => ({ id: newCriterionId(), part, text: '', tag: '', target: '' }));
    }
