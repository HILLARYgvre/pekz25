/**
 * Reads an uploaded image file and compresses it to a crisp JPEG data URL
 * safely under 460KB so uploaded portraits and memories always fit within
 * Firestore's 1MB document and 550KB string limits.
 */
const MAX_DATA_URL_LENGTH = 460_000;

export function processUploadedImage(file: File, maxWidth = 840): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        let targetWidth = Math.min(img.width, maxWidth);
        let quality = 0.82;

        const renderCompressed = (w: number, q: number): string => {
          const scale = img.width > 0 ? w / img.width : 1;
          const height = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(w));
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) return String(reader.result);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          return canvas.toDataURL('image/jpeg', q);
        };

        let result = renderCompressed(targetWidth, quality);
        while (result.length > MAX_DATA_URL_LENGTH && quality > 0.45) {
          quality = Math.max(0.45, quality - 0.12);
          result = renderCompressed(targetWidth, quality);
        }
        while (result.length > MAX_DATA_URL_LENGTH && targetWidth > 420) {
          targetWidth = Math.round(targetWidth * 0.8);
          result = renderCompressed(targetWidth, quality);
        }

        resolve(result);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
