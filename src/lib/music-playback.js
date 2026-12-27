export function startPlaybackSegment(audio) {
  audio.dataset.lastPlaybackPosition = String(audio.currentTime)
}

export function clearPlaybackPosition(audio) {
  delete audio.dataset.lastPlaybackPosition
}

export function resetPlaybackProgress(audio) {
  delete audio.dataset.counted
  delete audio.dataset.listenedSeconds
  clearPlaybackPosition(audio)
}

export function accumulatePlaybackTime(audio, currentTime) {
  if (audio.paused || audio.seeking) {
    clearPlaybackPosition(audio)
    return false
  }

  const previousTime = Number(audio.dataset.lastPlaybackPosition)
  audio.dataset.lastPlaybackPosition = String(currentTime)

  if (!Number.isFinite(previousTime) || currentTime <= previousTime) {
    return false
  }

  const listenedSeconds =
    (Number(audio.dataset.listenedSeconds) || 0) +
    currentTime -
    previousTime
  audio.dataset.listenedSeconds = String(listenedSeconds)

  if (listenedSeconds < 30 || audio.dataset.counted === 'true') {
    return false
  }

  audio.dataset.counted = 'true'
  return true
}
