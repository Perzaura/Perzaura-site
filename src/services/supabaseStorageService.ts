import { assertSupabaseConfigured } from '../lib/supabaseClient';
import { optimizeImageTo4x3Blob } from '../utils/imageOptimizer';

export const PRODUCT_IMAGES_BUCKET = 'product-images';
export const BOTTLE_IMAGES_BUCKET = 'bottle-images';
export const ARTICLE_MEDIA_BUCKET = 'article-media';

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_VIDEO_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif'
]);

const ALLOWED_VIDEO_MIME_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime'
]);

const BLOCKED_EXTENSIONS = /\.(exe|msi|bat|cmd|sh|ps1|php|js|mjs|cjs|html|htm|svg|dll|app|jar)$/i;

export interface UploadedStorageAsset {
  downloadUrl: string;
  storagePath: string;
  bucket: string;
  contentType: string;
  size: number;
}

function sanitizeFileSegment(raw: string): string {
  return (
    raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 64) || 'asset'
  );
}

async function assertUploadReadyFile(file: File, kind: 'image' | 'video'): Promise<void> {
  const client = assertSupabaseConfigured();
  const { data, error } = await client.auth.getSession();
  if (error || !data.session?.user) {
    throw new Error('Sign in with your authorized PERZAURA admin account before uploading media.');
  }

  if (BLOCKED_EXTENSIONS.test(file.name)) {
    throw new Error('This file type is blocked for security.');
  }
  if (kind === 'image') {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
      throw new Error('Only JPEG, PNG, WebP, or AVIF images are allowed.');
    }
    if (file.size > MAX_IMAGE_UPLOAD_BYTES * 2) {
      throw new Error('Source image is too large. Please select an image under 10 MB.');
    }
  } else {
    if (!ALLOWED_VIDEO_MIME_TYPES.has(file.type.toLowerCase())) {
      throw new Error('Only MP4, WebM, or MOV videos are allowed.');
    }
    if (file.size > MAX_VIDEO_UPLOAD_BYTES) {
      throw new Error('Video file exceeds the 25 MB upload limit. Please compress before uploading.');
    }
  }
}

async function uploadBlobToBucket(
  bucket: string,
  objectPath: string,
  blob: Blob,
  contentType: string
): Promise<UploadedStorageAsset> {
  const client = assertSupabaseConfigured();
  const { error: uploadError } = await client.storage.from(bucket).upload(objectPath, blob, {
    contentType,
    cacheControl: '31536000',
    upsert: true
  });

  if (uploadError) {
    console.error(`[SupabaseStorage] Upload failed at ${bucket}/${objectPath}:`, uploadError);
    throw new Error(uploadError.message || 'Supabase Storage upload failed.');
  }

  const { data: urlData } = client.storage.from(bucket).getPublicUrl(objectPath);
  return {
    downloadUrl: urlData.publicUrl,
    storagePath: `${bucket}/${objectPath}`,
    bucket,
    contentType,
    size: blob.size
  };
}

export async function uploadProductImage(
  productId: string,
  file: File,
  slot: string = 'primary'
): Promise<UploadedStorageAsset> {
  await assertUploadReadyFile(file, 'image');
  const { blob, contentType } = await optimizeImageTo4x3Blob(file, 1200, 0.84);
  if (blob.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error('Optimized product image exceeds 5 MB limit.');
  }
  const ext = contentType === 'image/webp' ? 'webp' : 'jpg';
  const cleanId = sanitizeFileSegment(productId);
  const cleanSlot = sanitizeFileSegment(slot);
  const objectPath = `${cleanId}/${cleanSlot}-${Date.now()}.${ext}`;
  return uploadBlobToBucket(PRODUCT_IMAGES_BUCKET, objectPath, blob, contentType);
}

export async function uploadBottleImage(
  formatId: '10ml' | '30ml' | '50ml',
  file: File
): Promise<UploadedStorageAsset> {
  await assertUploadReadyFile(file, 'image');
  const { blob, contentType } = await optimizeImageTo4x3Blob(file, 1080, 0.84);
  if (blob.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error('Optimized bottle image exceeds 5 MB limit.');
  }
  const ext = contentType === 'image/webp' ? 'webp' : 'jpg';
  const objectPath = `${formatId}/flacon-${Date.now()}.${ext}`;
  return uploadBlobToBucket(BOTTLE_IMAGES_BUCKET, objectPath, blob, contentType);
}

export async function uploadArticleMedia(
  articleId: string,
  file: File,
  kind: 'image' | 'video',
  slot: string = 'media'
): Promise<UploadedStorageAsset> {
  await assertUploadReadyFile(file, kind);
  const cleanId = sanitizeFileSegment(articleId);
  const cleanSlot = sanitizeFileSegment(slot);

  if (kind === 'image') {
    const { blob, contentType } = await optimizeImageTo4x3Blob(file, 1280, 0.84);
    if (blob.size > MAX_IMAGE_UPLOAD_BYTES) {
      throw new Error('Optimized article image exceeds 5 MB limit.');
    }
    const ext = contentType === 'image/webp' ? 'webp' : 'jpg';
    const objectPath = `${cleanId}/${cleanSlot}-${Date.now()}.${ext}`;
    return uploadBlobToBucket(ARTICLE_MEDIA_BUCKET, objectPath, blob, contentType);
  }

  const ext =
    file.type === 'video/webm' ? 'webm' : file.type === 'video/quicktime' ? 'mov' : 'mp4';
  const objectPath = `${cleanId}/${cleanSlot}-${Date.now()}.${ext}`;
  return uploadBlobToBucket(ARTICLE_MEDIA_BUCKET, objectPath, file, file.type || 'video/mp4');
}

export async function uploadStoreMedia(
  file: File,
  slot: string = 'hero'
): Promise<UploadedStorageAsset> {
  await assertUploadReadyFile(file, 'image');
  const { blob, contentType } = await optimizeImageTo4x3Blob(file, 1440, 0.84);
  if (blob.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error('Optimized store image exceeds 5 MB limit.');
  }
  const ext = contentType === 'image/webp' ? 'webp' : 'jpg';
  const cleanSlot = sanitizeFileSegment(slot);
  const objectPath = `store/${cleanSlot}-${Date.now()}.${ext}`;
  return uploadBlobToBucket(ARTICLE_MEDIA_BUCKET, objectPath, blob, contentType);
}

export async function deleteStorageAssetByPath(storagePath?: string): Promise<void> {
  if (!storagePath) return;
  try {
    const client = assertSupabaseConfigured();
    const { data } = await client.auth.getSession();
    if (!data.session?.user) return;

    const trimmed = storagePath.replace(/^\/+/, '');
    const slashIdx = trimmed.indexOf('/');
    if (slashIdx <= 0) return;

    const bucket = trimmed.slice(0, slashIdx);
    const objectPath = trimmed.slice(slashIdx + 1);
    if (!bucket || !objectPath) return;

    await client.storage.from(bucket).remove([objectPath]);
  } catch (err) {
    console.warn(`[SupabaseStorage] Could not delete ${storagePath}:`, err);
  }
}
