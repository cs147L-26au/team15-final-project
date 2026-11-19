import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import type { ImagePickerAsset } from "expo-image-picker";

/** Largest photo we upload after resizing and compressing. */
export const MAX_PHOTO_BYTES = 6 * 1024 * 1024;

export type PreparedPhoto = { uri: string; width: number; height: number };

export async function preparePhoto(asset: ImagePickerAsset): Promise<PreparedPhoto> {
  // Normalize HEIC/PNG/camera images to a bounded JPEG for reliable mobile uploads.
  const context = ImageManipulator.manipulate(asset.uri, { maxWidth: 1600, maxHeight: 1600 });
  try {
    const image = await context.renderAsync();
    try {
      const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
      const file = new File(result.uri);
      if (!file.exists || file.size === 0 || file.size > MAX_PHOTO_BYTES) {
        if (file.exists) file.delete();
        throw new Error("This photo is too large to upload. Please choose a smaller photo.");
      }
      return { uri: result.uri, width: result.width, height: result.height };
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}

export function removePreparedPhoto(photo: PreparedPhoto | null) {
  if (!photo) return;
  try {
    const file = new File(photo.uri);
    if (file.exists) file.delete();
  } catch {
    // Expo can reclaim an already-missing temporary file independently.
  }
}

export async function readPreparedPhoto(photo: PreparedPhoto): Promise<ArrayBuffer> {
  const file = new File(photo.uri);
  if (!file.exists) throw new Error("The selected photo is no longer available. Please choose it again.");
  if (file.size > MAX_PHOTO_BYTES) throw new Error("Choose a photo smaller than 6 MB.");
  return file.arrayBuffer();
}
