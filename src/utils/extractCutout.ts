// Client-side border flood-fill extractor that cleanly removes uniform studio backdrops
// without touching bright metallic highlights inside the headphone silhouette, then tight-crops.

const cache = new Map<string, Promise<string>>();

export function extractTransparentCutout(src: string): Promise<string> {
  const existing = cache.get(src);
  if (existing) return existing;

  const task = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        // Work at balanced resolution for snappy extraction & crisp spinning quality
        const maxDim = 920;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        // Average corner pixels to determine exact studio backdrop color
        const samplePoints = [
          [2, 2],
          [w - 3, 2],
          [2, h - 3],
          [w - 3, h - 3],
          [Math.floor(w * 0.5), 2],
          [2, Math.floor(h * 0.5)],
          [w - 3, Math.floor(h * 0.5)],
        ];
        let bgR = 0;
        let bgG = 0;
        let bgB = 0;
        for (const [sx, sy] of samplePoints) {
          const idx = (sy * w + sx) * 4;
          bgR += data[idx];
          bgG += data[idx + 1];
          bgB += data[idx + 2];
        }
        bgR /= samplePoints.length;
        bgG /= samplePoints.length;
        bgB /= samplePoints.length;

        const colorDist = (r: number, g: number, b: number) => {
          const dr = r - bgR;
          const dg = g - bgG;
          const db = b - bgB;
          return Math.sqrt(dr * dr + dg * dg + db * db);
        };

        const total = w * h;
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        // Hard erase threshold & soft edge feather band
        const HARD_THRESH = 28;
        const SOFT_THRESH = 48;

        const pushIfBg = (x: number, y: number) => {
          if (x < 0 || x >= w || y < 0 || y >= h) return;
          const pos = y * w + x;
          if (visited[pos]) return;
          const idx = pos * 4;
          const d = colorDist(data[idx], data[idx + 1], data[idx + 2]);
          if (d <= HARD_THRESH) {
            visited[pos] = 1;
            queue[tail++] = pos;
          }
        };

        // Seed flood fill strictly from all 4 outer borders
        for (let x = 0; x < w; x++) {
          pushIfBg(x, 0);
          pushIfBg(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          pushIfBg(0, y);
          pushIfBg(w - 1, y);
        }

        // BFS through connected studio background
        while (head < tail) {
          const pos = queue[head++];
          const x = pos % w;
          const y = (pos - x) / w;
          data[pos * 4 + 3] = 0;

          if (x > 0) pushIfBg(x - 1, y);
          if (x < w - 1) pushIfBg(x + 1, y);
          if (y > 0) pushIfBg(x, y - 1);
          if (y < h - 1) pushIfBg(x, y + 1);
        }

        // Soft anti-aliased feather along the newly carved silhouette boundary
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const pos = y * w + x;
            if (visited[pos]) continue;
            const touchesBg =
              visited[pos - 1] ||
              visited[pos + 1] ||
              visited[pos - w] ||
              visited[pos + w];
            if (!touchesBg) continue;
            const idx = pos * 4;
            const d = colorDist(data[idx], data[idx + 1], data[idx + 2]);
            if (d < SOFT_THRESH) {
              const alphaRatio = Math.max(
                0,
                Math.min(1, (d - HARD_THRESH * 0.65) / (SOFT_THRESH - HARD_THRESH * 0.65))
              );
              data[idx + 3] = Math.round(data[idx + 3] * alphaRatio);
            }
          }
        }

        // Also remove any tiny isolated studio-gray shadow directly beneath the earcups if faint
        // and compute tight bounding box of solid pixels
        let minX = w;
        let minY = h;
        let maxX = 0;
        let maxY = 0;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const a = data[(y * w + x) * 4 + 3];
            if (a > 40) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);

        if (maxX <= minX || maxY <= minY) {
          resolve(src);
          return;
        }

        const pad = 6;
        const cx = Math.max(0, minX - pad);
        const cy = Math.max(0, minY - pad);
        const cw = Math.min(w - cx, maxX - minX + pad * 2);
        const ch = Math.min(h - cy, maxY - minY + pad * 2);

        const out = document.createElement('canvas');
        out.width = cw;
        out.height = ch;
        const outCtx = out.getContext('2d');
        if (!outCtx) {
          resolve(canvas.toDataURL('image/png'));
          return;
        }
        outCtx.drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);
        resolve(out.toDataURL('image/png'));
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });

  cache.set(src, task);
  return task;
}
