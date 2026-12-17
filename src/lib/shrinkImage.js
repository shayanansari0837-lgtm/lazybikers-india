// Makes a product photo smaller before it is uploaded, so the website stays fast.
// The longest side becomes at most MAX_SIDE pixels (a phone photo is ~4000) at high
// quality: on a screen it looks the same, but the file drops from 5–7 MB to a few
// hundred KB. Photos are never made bigger, and if shrinking would not help (or the
// browser can't do it) the original file is used.

export const MAX_UPLOAD_MB = 7
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
const MAX_SIDE = 2000
const QUALITY = 0.88

export const fileMB = (bytes) => (bytes / 1024 / 1024).toFixed(1) + ' MB'
export const isHeic = (file) => /image\/hei[cf]/i.test(file.type) || /\.(heic|heif)$/i.test(file.name)

const toBlob = (canvas, type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality))

// Returns { blob, type, ext }. `keepAlpha` keeps a transparent background (PNG/WebP cutouts).
export async function shrinkImage(file, { keepAlpha = false } = {}) {
  const original = { blob: file, type: file.type, ext: extOf(file) }
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') return original // animation / vector: keep

  let bitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }) // phone photos stay the right way up
  } catch {
    return original
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  // Already small (in pixels and in size): nothing to gain.
  if (scale === 1 && file.size < 600 * 1024) { bitmap.close?.(); return original }

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  const alpha = keepAlpha || file.type === 'image/png' || file.type === 'image/webp'
  if (!alpha) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height) }
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close?.()

  // Transparent images → WebP (keeps the see-through background); normal photos → JPEG.
  const type = alpha ? 'image/webp' : 'image/jpeg'
  const blob = await toBlob(canvas, type, QUALITY)
  if (!blob || blob.type !== type || blob.size >= file.size) return original
  return { blob, type, ext: type === 'image/webp' ? 'webp' : 'jpg' }
}

function extOf(file) {
  const fromName = /\.([a-z0-9]{2,5})$/i.exec(file.name)?.[1].toLowerCase()
  return fromName ||(file.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg')
}
