const crop = async (photo: File, width: number, height: number): Promise<File> => {
  const image = await createImageBitmap(photo).catch(() => { throw new Error('Cette image ne peut pas être lue. Choisissez un fichier JPG, PNG ou WebP.'); });
  const scale = Math.min(image.width / width, image.height / height);
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  canvas.getContext('2d')!.drawImage(image, (image.width - width * scale) / 2, (image.height - height * scale) / 2, width * scale, height * scale, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85));
  if (!blob) throw new Error('Image illisible.');
  // Un navigateur qui ne sait pas écrire du WebP rend du PNG.
  return new File([blob], blob.type === 'image/webp' ? 'photo.webp' : 'photo.png', { type: blob.type });
};

/** Réduit une photo de profil en WebP de 256 px : quelques Ko au lieu de plusieurs Mo, et sans la position GPS de l'original. */
export const toAvatar = (photo: File) => crop(photo, 256, 256);

/** Couverture de formation, recadrée au format 16/9 des vignettes. */
export const toCover = (photo: File) => crop(photo, 1280, 720);
