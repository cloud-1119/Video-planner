import type { Rasterize } from '../app/flowchartCommands';

const SCALE = 2;
const FAILED = '無法將圖片轉成 PNG（分鏡太多時圖片可能超過瀏覽器上限）';

/** Draws the SVG on a canvas at twice its size. */
export const rasterizeSvg: Rasterize = (svg, width, height) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width * SCALE;
      canvas.height = height * SCALE;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error(FAILED));
      try {
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error(FAILED))), 'image/png');
      } catch (e) {
        reject(e);
      }
    };
    image.onerror = () => reject(new Error(FAILED));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
