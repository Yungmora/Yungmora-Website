
import { supabase } from './supabase'

// Allowed CMS storage buckets
const allowedBuckets = [
  'music-artwork',
  'music-audio',
  'portfolio-media',
  'behind-the-scenes'
]

// Upload a file
export async function uploadFile(bucket, file, folder = '') {
  if (!file) {
    throw new Error('No file selected.')
  }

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

// Generate a temporary secure URL for a private file
export async function getFileUrl(bucket, filePath, expiresIn = 3600) {
  if (!allowedBuckets.includes(bucket)) {
    throw new Error('Invalid storage bucket.')
  }

  if (!filePath) return null

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(filePath, expiresIn)

  if (error) throw error

  return data.signedUrl
}

// Delete a file
export async function deleteFile(bucket, filePath) {
  if (!allowedBuckets.includes(bucket)) {
    throw new Error('Invalid storage bucket.')
  }

  if (!filePath) return false

  const { error } = await supabase.storage
    .from(bucket)
    .remove([filePath])

  if (error) throw error

  return true
}
