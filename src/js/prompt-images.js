    /**
     * ============================================================================
     * IMAGES IN QUESTION PROMPTS (roadmap Step 3.4)
     * ============================================================================
     * Each question keeps prob.images = [{ id, src, size }], drawn under its prompt.
     * src is always a shrunk, compressed JPEG data URL: the browser's saved-work storage
     * holds only about 5 MB in all, and one phone photo straight off the camera can fill it.
     * Uploads (🖼 Image button) and screenshots pasted into any box of a question both come here.
     */
    const IMAGE_MAX_SIDE = 800;                       // px: longest side after shrinking
    const IMAGE_TARGET_CHARS = 350000;                // about 260 KB; lower the quality until it fits
    const IMAGE_SIZES = { s: 180, m: 300, l: 460 };   // printed widths, in page pixels
    const SAFE_IMAGE_SRC = /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/;
    const STORAGE_LIMIT_CHARS = 5000000;              // the smallest common limit for one site (Chrome); some browsers allow more, so this warns early, never late
    let imageTargetProbId = null;

    function isSafeImageSrc(src) {
      return typeof src === 'string' && SAFE_IMAGE_SRC.test(src);
    }

    function newImageId() {
      return 'img-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    }

    function imageKB(src) {
      return Math.round((src.length * 3) / 4 / 1024);
    }

    // Look up an image by its id: { prob, image, index }, or null
    function findImage(imgId) {
      for (const prob of problems) {
        const i = (prob.images || []).findIndex(im => im.id === imgId);
        if (i !== -1) return { prob, image: prob.images[i], index: i };
      }
      return null;
    }

    // Shrink to at most IMAGE_MAX_SIDE on the longest side, flatten onto white (JPEG has no transparency),
    // then compress until it is under IMAGE_TARGET_CHARS. Resolves { src, width, height }.
    function shrinkImageFile(file) {
      return new Promise((resolve, reject) => {
        if (!file || !/^image\//.test(file.type || '')) { reject(new Error('not an image')); return; }
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          URL.revokeObjectURL(url);
          const scale = Math.min(1, IMAGE_MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
          const w = Math.max(1, Math.round(img.naturalWidth * scale));
          const h = Math.max(1, Math.round(img.naturalHeight * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          let quality = 0.82;
          let src = canvas.toDataURL('image/jpeg', quality);
          while (src.length > IMAGE_TARGET_CHARS && quality > 0.45) {
            quality -= 0.12;
            src = canvas.toDataURL('image/jpeg', quality);
          }
          resolve({ src, width: w, height: h });
        };
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('could not open')); };
        img.src = url;
      });
    }

    // The 🖼 Image button: open the file picker (on a phone or Chromebook it can also offer the camera)
    function chooseImageForProblem(probId) {
      imageTargetProbId = probId;
      const input = document.getElementById('prompt-image-input');
      if (!input) return;
      input.value = '';
      input.click();
    }

    function handlePromptImageFile(input) {
      const file = input.files && input.files[0];
      if (file && imageTargetProbId) addImageFileToProblem(imageTargetProbId, file);
    }

    function addImageFileToProblem(probId, file) {
      const prob = problems.find(p => p.id === probId);
      if (!prob) return;
      showToast('Adding image…');
      shrinkImageFile(file).then(({ src }) => {
        const target = problems.find(p => p.id === probId);   // the question may have been redrawn meanwhile
        if (!target) return;
        commitChange(probId, () => {
          if (!Array.isArray(target.images)) target.images = [];
          target.images.push({ id: newImageId(), src, size: 'm' });
        });
        logAction(`image added to ${describeArg(probId)} (${imageKB(src)} KB)`);
        const used = storageUsedFraction();
        if (used > 0.8) showToast('Image added. Browser storage is nearly full: use ⋯ → Save File to keep a copy.');
        else showToast(`Image added (${imageKB(src)} KB).`);
      }).catch(() => {
        showToast("That picture couldn't be opened here. Try a JPG or PNG (an iPhone photo may need to be shared as JPG first).");
      });
    }

    function setImageSize(imgId, size) {
      const ref = findImage(imgId);
      if (!ref || !IMAGE_SIZES[size]) return;
      commitChange(ref.prob.id, () => { ref.image.size = size; });
    }

    function removeImage(imgId) {
      const ref = findImage(imgId);
      if (!ref) return;
      commitChange(ref.prob.id, () => { ref.prob.images.splice(ref.index, 1); });
      showToast('Image removed. Press Undo to get it back.');
    }

    // How full this site's saved-work storage is, 0 to 1, against the smallest common limit (counts every key, not just the worksheet)
    function storageUsedFraction() {
      let chars = 0;
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          chars += k.length + (localStorage.getItem(k) || '').length;
        }
      } catch (e) { return 0; }
      return chars / STORAGE_LIMIT_CHARS;
    }

    function renderPromptImagesHTML(prob) {
      const images = (prob.images || []).filter(im => isSafeImageSrc(im.src));
      if (!images.length) return '';
      return `
          <div class="mt-3 flex flex-wrap items-start gap-3">
            ${images.map(im => {
              const size = IMAGE_SIZES[im.size] ? im.size : 'm';
              const sizeBtn = (key, label) => `<button type="button" onclick="setImageSize('${im.id}', '${key}')" class="px-1.5 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${size === key ? 'bg-indigo-100 text-indigo-700' : 'text-slate-500 hover:bg-slate-100'}">${label}</button>`;
              return `
            <div class="prompt-image-box border border-slate-200 rounded-lg bg-white p-1.5 max-w-full">
              <img src="${im.src}" alt="Question image" class="block max-w-full h-auto rounded" style="width: ${IMAGE_SIZES[size]}px;">
              <div class="no-print pt-1 mt-1 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1">
                <span class="flex items-center gap-0.5">${sizeBtn('s', 'Small')}${sizeBtn('m', 'Medium')}${sizeBtn('l', 'Large')}</span>
                <button type="button" onclick="removeImage('${im.id}')" class="text-[11px] font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 px-1.5 py-0.5 rounded cursor-pointer" title="Remove this image (Undo brings it back)">Remove</button>
              </div>
            </div>`;
            }).join('')}
          </div>`;
    }

    // A screenshot or copied picture pasted into any box of a question becomes one of its images,
    // shrunk like an upload (otherwise the browser would paste it in full size, straight into the text)
    document.addEventListener('paste', (e) => {
      const box = e.target && e.target.closest ? e.target.closest('[data-rich-editable][data-prob-id]') : null;
      if (!box || !e.clipboardData) return;
      const item = [...e.clipboardData.items].find(it => it.kind === 'file' && /^image\//.test(it.type));
      if (item && box.closest('[data-text-only]')) {
        e.preventDefault();
        showToast('Pictures go in a question: paste it into a question box, or use its 🖼 Image button.');
        return;
      }
      if (!item) {
        // Feedback 2026-12-17: pasted formatted text loses the other app's font and spacing (sanitizeRichHTML)
        const html = e.clipboardData.getData('text/html');
        if (!html) return;
        const clean = sanitizeRichHTML(html.replace(/^[\s\S]*?<!--StartFragment-->|<!--EndFragment-->[\s\S]*$/g, ''));
        const sel = window.getSelection();
        if (!sel || !sel.rangeCount || !box.contains(sel.getRangeAt(0).commonAncestorContainer)) return;
        e.preventDefault();
        // Put it in directly: Chrome's insertHTML command copies the box's focus tint onto every pasted piece
        const range = sel.getRangeAt(0);
        range.deleteContents();
        const frag = range.createContextualFragment(clean);
        const lastNode = frag.lastChild;
        range.insertNode(frag);
        if (lastNode) { range.setStartAfter(lastNode); range.collapse(true); sel.removeAllRanges(); sel.addRange(range); }
        box.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' }));
        return;
      }
      e.preventDefault();
      addImageFileToProblem(box.getAttribute('data-prob-id'), item.getAsFile());
    }, true);
