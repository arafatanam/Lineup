// Resize and re-encode in the browser: smaller uploads, faster AI calls, EXIF rotation applied.
export async function prepareImage(file, maxSide = 1024) {
  if (!file?.type?.startsWith('image/')) throw new Error('Pick an image file (JPG, PNG or HEIC).');

  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('This photo format does not open in your browser. Try a JPG or PNG.');
  }

  if (Math.min(bitmap.width, bitmap.height) < 300) {
    bitmap.close?.();
    throw new Error('This photo is too small. Use one at least 300 pixels wide.');
  }

  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
  if (!blob) throw new Error('Could not process this photo. Try another one.');
  return blob;
}
