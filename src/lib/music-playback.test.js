import assert from 'node:assert/strict'
import test from 'node:test'
import {
  accumulatePlaybackTime,
  clearPlaybackPosition,
  resetPlaybackProgress,
  startPlaybackSegment,
} from './music-playback.js'

function createAudio() {
  return {
    currentTime: 0,
    dataset: {},
    paused: false,
    seeking: false,
  }
}

test('counts only after 30 seconds of forward playback and only once per play', () => {
  const audio = createAudio()
  startPlaybackSegment(audio)

  audio.currentTime = 29
  assert.equal(accumulatePlaybackTime(audio, audio.currentTime), false)

  audio.currentTime = 30
  assert.equal(accumulatePlaybackTime(audio, audio.currentTime), true)

  audio.currentTime = 31
  assert.equal(accumulatePlaybackTime(audio, audio.currentTime), false)
})

test('a seek does not add skipped time to the threshold', () => {
  const audio = createAudio()
  startPlaybackSegment(audio)

  audio.currentTime = 10
  assert.equal(accumulatePlaybackTime(audio, audio.currentTime), false)

  audio.seeking = true
  clearPlaybackPosition(audio)
  audio.currentTime = 60
  audio.seeking = false
  startPlaybackSegment(audio)

  audio.currentTime = 61
  assert.equal(accumulatePlaybackTime(audio, audio.currentTime), false)
  assert.equal(Number(audio.dataset.listenedSeconds), 11)
})

test('pausing preserves listened time without counting the pause', () => {
  const audio = createAudio()
  startPlaybackSegment(audio)

  audio.currentTime = 12
  assert.equal(accumulatePlaybackTime(audio, audio.currentTime), false)

  audio.paused = true
  clearPlaybackPosition(audio)
  audio.currentTime = 20
  assert.equal(accumulatePlaybackTime(audio, audio.currentTime), false)

  audio.paused = false
  startPlaybackSegment(audio)
  audio.currentTime = 38
  assert.equal(accumulatePlaybackTime(audio, audio.currentTime), true)
})

test('a completed playback resets the threshold for the next repeat', () => {
  const audio = createAudio()
  startPlaybackSegment(audio)
  audio.currentTime = 30
  assert.equal(accumulatePlaybackTime(audio, audio.currentTime), true)

  resetPlaybackProgress(audio)
  audio.currentTime = 0
  startPlaybackSegment(audio)
  audio.currentTime = 30
  assert.equal(accumulatePlaybackTime(audio, audio.currentTime), true)
})
