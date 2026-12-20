
import { supabase } from './supabase'

// Upload a file to one of the CMS storage buckets
export async function uploadFile(bucket, file, folder = '') {
  if (!file) {
    throw new Error('No file selected.')
  }

  const allowedBuckets = [
    'music-artwork',
    'music-audio',
    'portfolio-media',
    'behind-the-scenes'
  ]

  if (!allowedBuckets.includes(bucket)) {
    throw new Error('Invalid storage bucket.')
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-')
  const filePath = folder
    ? `${folder}/${Date.now()}-${safeName}`
    : `${Date.now()}-${safeName}`

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false
    })

  if (error) throw error

  return data
}

// Get a public URL when the file is publicly readable
export function getFileUrl(bucket, filePath) {
  const { data } = supabase.storage
    .from(bucket)
    .getPublicUrl(filePath)

  return data.publicUrl
}

// Delete a file from storage
export async function deleteFile(bucket, filePath) {
  const { error } = await supabase.storage
    .from(bucket)
    .remove([filePath])

  if (error) throw error

  return true
}
