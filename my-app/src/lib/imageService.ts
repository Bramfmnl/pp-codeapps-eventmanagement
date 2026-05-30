import { getClient } from '@microsoft/power-apps/data'
import { dataSourcesInfo } from '../../.power/schemas/appschemas/dataSourcesInfo'

const client = getClient(dataSourcesInfo)
const TABLE = 'vibe_events'
const COLUMN = 'vibe_event_photo'

export async function uploadEventImage(eventId: string, file: File): Promise<boolean> {
  const buffer = await file.arrayBuffer()
  const result = await client.uploadFileToRecord(TABLE, eventId, COLUMN, file.name, buffer)
  return result.success
}

export async function downloadEventImage(eventId: string): Promise<string | null> {
  const result = await client.downloadImageFromRecord(TABLE, eventId, COLUMN)
  if (!result.success || !result.data) return null

  // Build a typed Uint8Array from whatever the SDK returns
  let uint8: Uint8Array
  if (result.data instanceof Uint8Array) {
    uint8 = result.data
  } else if ((result.data as { buffer?: ArrayBuffer }).buffer instanceof ArrayBuffer) {
    uint8 = new Uint8Array((result.data as { buffer: ArrayBuffer }).buffer)
  } else {
    uint8 = new Uint8Array(result.data as ArrayBuffer)
  }

  // Detect MIME type from magic bytes so the browser can render the image
  let mimeType = 'image/jpeg'
  if (uint8.length >= 4 && uint8[0] === 0x89 && uint8[1] === 0x50 && uint8[2] === 0x4e && uint8[3] === 0x47) {
    mimeType = 'image/png'
  } else if (uint8.length >= 4 && uint8[0] === 0x47 && uint8[1] === 0x49 && uint8[2] === 0x46) {
    mimeType = 'image/gif'
  } else if (uint8.length >= 4 && uint8[0] === 0x52 && uint8[1] === 0x49 && uint8[2] === 0x46 && uint8[3] === 0x46) {
    mimeType = 'image/webp'
  }

  const blob = new Blob([uint8 as unknown as ArrayBuffer], { type: mimeType })

  // Power Apps CSP blocks blob: URLs (img-src 'self' data:) — convert to data URI
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error('Failed to read image'))
    reader.readAsDataURL(blob)
  })
}
