/**
 * Compresses an uploaded photo on the client so real smartphone photos
 * stay natural and crisp while fitting comfortably inside localStorage.
 */
export async function compressImageToDataUrl(
  file: File,
  maxDimension = 960,
  quality = 0.8
): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo selecionado."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error("Formato de imagem não suportado."));
    element.src = rawUrl;
  });

  let { width, height } = img;
  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return rawUrl;

  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}

export async function fileToTranscriptionPayload(
  file: File
): Promise<{ imageBase64: string; mimeType: string }> {
  const compressed = await compressImageToDataUrl(file, 1400, 0.86);
  const commaIdx = compressed.indexOf(",");
  return {
    imageBase64: commaIdx >= 0 ? compressed.slice(commaIdx + 1) : compressed,
    mimeType: "image/jpeg",
  };
}
