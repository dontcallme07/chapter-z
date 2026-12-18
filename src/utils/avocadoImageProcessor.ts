/**
 * Loads the exact uploaded avocado image and removes ONLY the outer
 * solid-black background connected to the image edges via BFS flood-fill.
 * Every interior pixel of the avocado character (eyes, smile, blush, pit,
 * stem, leaf, arms, legs, colors, and proportions) remains 100% untouched.
 */
export function loadTransparentAvocadoCanvas(src: string): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not acquire 2D context'));
        return;
      }

      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;
      const visited = new Uint8Array(w * h);

      const isOuterBlack = (idx: number): boolean => {
        const p = idx * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        return r < 26 && g < 26 && b < 26;
      };

      const queue = new Int32Array(w * h);
      let head = 0;
      let tail = 0;

      const enqueueIfBlack = (x: number, y: number) => {
        if (x < 0 || x >= w || y < 0 || y >= h) return;
        const idx = y * w + x;
        if (visited[idx]) return;
        if (isOuterBlack(idx)) {
          visited[idx] = 1;
          queue[tail++] = idx;
        }
      };

      // Seed flood-fill from all 4 outer edges
      for (let x = 0; x < w; x++) {
        enqueueIfBlack(x, 0);
        enqueueIfBlack(x, h - 1);
      }
      for (let y = 0; y < h; y++) {
        enqueueIfBlack(0, y);
        enqueueIfBlack(w - 1, y);
      }

      while (head < tail) {
        const idx = queue[head++];
        const x = idx % w;
        const y = Math.floor(idx / w);

        // Clear alpha for outer background pixel
        data[idx * 4 + 3] = 0;

        enqueueIfBlack(x + 1, y);
        enqueueIfBlack(x - 1, y);
        enqueueIfBlack(x, y + 1);
        enqueueIfBlack(x, y - 1);
      }

      // Soft 1px edge feathering on pixels adjacent to removed background
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = y * w + x;
          if (visited[idx]) continue;
          const touchesBg =
            visited[idx - 1] ||
            visited[idx + 1] ||
            visited[idx - w] ||
            visited[idx + w];
          if (touchesBg) {
            const p = idx * 4;
            const lum = data[p] + data[p + 1] + data[p + 2];
            if (lum < 95) {
              data[p + 3] = Math.round((lum / 95) * 200);
            }
          }
        }
      }

      ctx.putImageData(imageData, 0, 0);
      resolve(canvas);
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}
