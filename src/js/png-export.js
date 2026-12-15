    /**
     * ============================================================================
     * HIGH-RESOLUTION PNG EXPORT FOR LMS UPLOADS (OTUS, WAYGROUND, GOOGLE FORMS)
     * ============================================================================
     */
    function copyDiagramAsPNG(probId) {
      const host = document.getElementById(`svg-host-${probId}`);
      const svgEl = host ? host.querySelector('svg') : null;
      if (!svgEl) return;

      const clone = svgEl.cloneNode(true);
      clone.querySelectorAll('.no-print').forEach(el => el.remove());

      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(clone);
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);

      const img = new Image();
      img.onload = async function () {
        const scale = 3;
        const canvas = document.createElement('canvas');
        canvas.width = (clone.viewBox.baseVal.width || 280) * scale;
        canvas.height = (clone.viewBox.baseVal.height || 185) * scale;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);

        canvas.toBlob(async (blob) => {
          try {
            if (navigator.clipboard && window.ClipboardItem) {
              await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
              showToast('High-res PNG copied! Paste directly into Otus, Wayground, or Forms.');
            } else {
              throw new Error('ClipboardItem unsupported');
            }
          } catch (err) {
            const link = document.createElement('a');
            link.download = `mathforge-figure-${probId}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
            showToast('Downloaded high-res figure PNG');
          }
        }, 'image/png');
      };
      img.src = url;
    }

