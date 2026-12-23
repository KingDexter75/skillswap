const AVATAR_PX = 256;

/** Réduit une photo de profil en WebP de 256 px : quelques Ko au lieu de plusieurs Mo, et sans la position GPS de l'original. */
export const toAvatar = async (photo: File): Promise<File> => {
  const image = await createImageBitmap(photo).catch(() => { throw new Error('Cette image ne peut pas être lue. Choisissez un fichier JPG, PNG ou WebP.'); });
  const side = Math.min(image.width, image.height);
  const canvas = Object.assign(document.createElement('canvas'), { width: AVATAR_PX, height: AVATAR_PX });
  canvas.getContext('2d')!.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, AVATAR_PX, AVATAR_PX);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85));
  if (!blob) throw new Error('Image illisible.');
  // Un navigateur qui ne sait pas écrire du WebP rend du PNG.
  return new File([blob], blob.type === 'image/webp' ? 'photo.webp' : 'photo.png', { type: blob.type });
};
