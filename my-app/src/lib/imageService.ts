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
  const blob = new Blob([result.data.buffer as ArrayBuffer])
  return URL.createObjectURL(blob)
}
