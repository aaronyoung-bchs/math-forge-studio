    /*
     * SCAN FILES (roadmap Step 11.3)
     * Turns what the teacher picks (copier PDFs, or photos/images) into page pictures for the reader, on this device.
     * A copier's scan-to-PDF stores each page as one picture. Rather than ship a whole PDF library, this pulls those
     * pictures out directly: JPEG pages (most grayscale and color scans) and Flate pages (lossless). A PDF saved in a
     * black-and-white fax format (CCITT, JBIG2) or JPEG 2000 can't be opened here: the message says to scan in
     * grayscale or color instead.
     */
    const SCAN_MAX_SIDE = 2200;   // px: pages are shrunk to this before reading (plenty for 0.18 in bubbles)

    function latin1(bytes, from, to) {
      let s = '';
      for (let i = from; i < to; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(to, i + 8192)));
      return s;
    }

    // Find the end of a << ... >> dictionary that starts at i (dictionaries can hold dictionaries)
    function pdfDictEnd(text, i) {
      let depth = 0;
      for (let k = i; k < text.length - 1; k++) {
        if (text[k] === '<' && text[k + 1] === '<') { depth++; k++; }
        else if (text[k] === '>' && text[k + 1] === '>') { depth--; k++; if (!depth) return k + 1; }
        else if (text[k] === '(') {   // a string can hold brackets: skip it
          let d = 1;
          for (k++; k < text.length && d; k++) { if (text[k] === '\\') k++; else if (text[k] === '(') d++; else if (text[k] === ')') d--; }
          k--;
        }
      }
      return -1;
    }

    function pdfName(dict, key) {
      const m = new RegExp('/' + key + '\\s*/([A-Za-z0-9]+)').exec(dict);
      return m ? m[1] : null;
    }
    function pdfNumber(dict, key, objects) {
      const m = new RegExp('/' + key + '\\s+(\\d+)(?:\\s+(\\d+)\\s+R)?').exec(dict);
      if (!m) return null;
      if (m[2] !== undefined && objects) {   // an indirect number: 12 0 R
        const o = objects.get(Number(m[1]));
        const n = o && /^\s*(\d+)/.exec(o.body);
        return n ? Number(n[1]) : null;
      }
      return Number(m[1]);
    }

    // Every image in a PDF, in file order: [{ width, height, bpc, colors, filters, parms, data (Uint8Array), invert }]
    function pdfImages(buffer) {
      const bytes = new Uint8Array(buffer);
      const text = latin1(bytes, 0, bytes.length);
      const objects = new Map();
      const re = /(\d+)\s+(\d+)\s+obj\b/g;
      let m;
      const images = [];
      while ((m = re.exec(text))) {
        let i = m.index + m[0].length;
        while (/\s/.test(text[i])) i++;
        if (text[i] !== '<' || text[i + 1] !== '<') { objects.set(Number(m[1]), { body: text.slice(i, i + 40) }); continue; }
        const end = pdfDictEnd(text, i);
        if (end < 0) continue;
        const dict = text.slice(i, end);
        objects.set(Number(m[1]), { body: dict });
        let j = end;
        while (/\s/.test(text[j])) j++;
        if (text.slice(j, j + 6) !== 'stream') continue;
        j += 6;
        if (text[j] === '\r') j++;
        if (text[j] === '\n') j++;
        if (!/\/Subtype\s*\/Image\b/.test(dict)) { re.lastIndex = j; continue; }
        images.push({ num: Number(m[1]), dict, start: j });
      }
      return images.map(im => {
        let len = pdfNumber(im.dict, 'Length', objects);
        if (!len || im.start + len > bytes.length) {
          const e = text.indexOf('endstream', im.start);
          len = (e < 0 ? bytes.length : e) - im.start;
        }
        const filterArr = /\/Filter\s*\[([^\]]*)\]/.exec(im.dict);
        const filters = filterArr ? (filterArr[1].match(/\/[A-Za-z0-9]+/g) || []).map(s => s.slice(1)) : [pdfName(im.dict, 'Filter')].filter(Boolean);
        let colors = 1;
        const cs = pdfName(im.dict, 'ColorSpace');
        if (cs === 'DeviceRGB' || cs === 'CalRGB') colors = 3;
        else if (cs === 'DeviceCMYK') colors = 4;
        else {
          const icc = /\/ColorSpace\s*\[\s*\/ICCBased\s+(\d+)\s+\d+\s+R/.exec(im.dict);
          if (icc) { const o = objects.get(Number(icc[1])); const n = o && /\/N\s+(\d)/.exec(o.body); if (n) colors = Number(n[1]); }
          else if (/\/ColorSpace\s*\[\s*\/ICCBased/.test(im.dict) || /\/ColorSpace\s*\/?\s*\[\s*\/Indexed/.test(im.dict)) colors = /\/Indexed/.test(im.dict) ? -1 : 3;
        }
        const pred = /\/Predictor\s+(\d+)/.exec(im.dict);
        return {
          width: pdfNumber(im.dict, 'Width'), height: pdfNumber(im.dict, 'Height'),
          bpc: pdfNumber(im.dict, 'BitsPerComponent') || 8, colors, filters,
          predictor: pred ? Number(pred[1]) : 1,
          invert: /\/Decode\s*\[\s*1(\.0*)?\s+0(\.0*)?\s*\]/.test(im.dict),
          imageMask: /\/ImageMask\s+true/.test(im.dict),
          data: bytes.subarray(im.start, im.start + len)
        };
      });
    }

    async function inflate(data) {
      const ds = new DecompressionStream('deflate');
      const out = await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer();
      return new Uint8Array(out);
    }

    // PNG-style row filters (Flate /Predictor 10–15)
    function unPredict(data, width, colors, bpc) {
      const bpp = Math.max(1, Math.ceil(colors * bpc / 8));
      const rowLen = Math.ceil(width * colors * bpc / 8);
      const rows = Math.floor(data.length / (rowLen + 1));
      const out = new Uint8Array(rows * rowLen);
      for (let r = 0; r < rows; r++) {
        const type = data[r * (rowLen + 1)];
        const src = r * (rowLen + 1) + 1, dst = r * rowLen;
        for (let i = 0; i < rowLen; i++) {
          const x = data[src + i];
          const a = i >= bpp ? out[dst + i - bpp] : 0;
          const b = r ? out[dst - rowLen + i] : 0;
          const c = r && i >= bpp ? out[dst - rowLen + i - bpp] : 0;
          let v = x;
          if (type === 1) v = x + a;
          else if (type === 2) v = x + b;
          else if (type === 3) v = x + ((a + b) >> 1);
          else if (type === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
          out[dst + i] = v & 255;
        }
      }
      return out;
    }

    // Raw pixel rows → a gray page
    function rawToGray(px, im) {
      const { width, height, colors, bpc } = im;
      const gray = new Uint8Array(width * height);
      const rowLen = Math.ceil(width * colors * bpc / 8);
      for (let y = 0; y < height; y++) {
        const row = y * rowLen;
        for (let x = 0; x < width; x++) {
          let v;
          if (bpc === 1) v = (px[row + (x >> 3)] >> (7 - (x & 7))) & 1 ? 255 : 0;
          else if (bpc === 8 && colors === 1) v = px[row + x];
          else if (bpc === 8 && colors === 3) { const k = row + x * 3; v = (px[k] * 77 + px[k + 1] * 150 + px[k + 2] * 29) >> 8; }
          else if (bpc === 8 && colors === 4) { const k = row + x * 4; v = 255 - Math.min(255, (px[k] * 77 + px[k + 1] * 150 + px[k + 2] * 29) / 256 + px[k + 3]); }
          else v = 255;
          if (im.invert) v = 255 - v;
          gray[y * width + x] = v;
        }
      }
      return gray;
    }

    function grayCanvas(gray, width, height) {
      const c = document.createElement('canvas');
      c.width = width; c.height = height;
      const ctx = c.getContext('2d');
      const id = ctx.createImageData(width, height);
      for (let i = 0, j = 0; i < gray.length; i++, j += 4) { id.data[j] = id.data[j + 1] = id.data[j + 2] = gray[i]; id.data[j + 3] = 255; }
      ctx.putImageData(id, 0, 0);
      return c;
    }

    // A picture source (ImageBitmap or canvas) → a gray page for the reader, shrunk to SCAN_MAX_SIDE, and a small
    // JPEG preview for the review screen
    function pageFromSource(src, w, h) {
      const k = Math.min(1, SCAN_MAX_SIDE / Math.max(w, h));
      const W = Math.round(w * k), H = Math.round(h * k);
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(src, 0, 0, W, H);
      const img = scanGrayFromRGBA(ctx.getImageData(0, 0, W, H).data, W, H);
      const pk = Math.min(1, 1100 / Math.max(W, H));
      const p = document.createElement('canvas');
      p.width = Math.round(W * pk); p.height = Math.round(H * pk);
      p.getContext('2d').drawImage(c, 0, 0, p.width, p.height);
      return { img, preview: p.toDataURL('image/jpeg', 0.72), previewScale: pk };
    }

    // One file → [{ page, img, preview, previewScale } | { page, error }]
    async function scanFilePages(file) {
      const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
      if (!isPdf) {
        try {
          const bmp = await createImageBitmap(file);
          const out = pageFromSource(bmp, bmp.width, bmp.height);
          bmp.close && bmp.close();
          return [{ page: 1, ...out }];
        } catch (e) {
          return [{ page: 1, error: 'This file isn’t a picture or PDF the reader can open.' }];
        }
      }
      const images = pdfImages(await file.arrayBuffer()).filter(im => !im.imageMask && im.width >= 400 && im.height >= 400);
      if (!images.length) return [{ page: 1, error: 'No scanned pages found in this PDF. The reader opens PDFs from a copier or scanner, not PDFs made by printing a document.' }];
      const pages = [];
      for (let i = 0; i < images.length; i++) {
        const im = images[i];
        try {
          const f = im.filters;
          const bad = f.find(x => ['CCITTFaxDecode', 'JBIG2Decode', 'JPXDecode', 'LZWDecode', 'RunLengthDecode'].includes(x));
          if (bad) {
            pages.push({ page: i + 1, error: bad === 'JPXDecode'
              ? 'This page is saved as JPEG 2000, which the reader can’t open. Scan in grayscale or color as a regular PDF or JPEG.'
              : 'This page is saved in a black-and-white fax format the reader can’t open yet. Scan in grayscale or color instead.' });
            continue;
          }
          let data = im.data;
          let k = 0;
          if (f[0] === 'FlateDecode') { data = await inflate(data); k = 1; }
          if (f[k] === 'DCTDecode') {
            const bmp = await createImageBitmap(new Blob([data], { type: 'image/jpeg' }));
            pages.push({ page: i + 1, ...pageFromSource(bmp, bmp.width, bmp.height) });
            bmp.close && bmp.close();
          } else if (k === 1 || !f.length) {
            if (im.colors < 1 || ![1, 8].includes(im.bpc)) { pages.push({ page: i + 1, error: 'This page uses a color format the reader can’t open. Scan in grayscale or color.' }); continue; }
            if (im.predictor >= 10) data = unPredict(data, im.width, im.colors, im.bpc);
            const gray = rawToGray(data, im);
            pages.push({ page: i + 1, ...pageFromSource(grayCanvas(gray, im.width, im.height), im.width, im.height) });
          } else {
            pages.push({ page: i + 1, error: 'This page is saved in a format the reader can’t open. Scan in grayscale or color.' });
          }
        } catch (e) {
          pages.push({ page: i + 1, error: 'This page couldn’t be opened (' + (e && e.message || e) + ').' });
        }
      }
      return pages;
    }
