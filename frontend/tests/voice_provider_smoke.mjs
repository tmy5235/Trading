// Optional live test. Supply a local WAV of a synthesized question and the isolated fixture URL.
import { chromium, expect } from '@playwright/test'
import { realpathSync, statSync } from 'node:fs'
import assert from 'node:assert/strict'

const [base, wav] = process.argv.slice(2)
const origin = new URL(base)
assert.equal(origin.hostname, '127.0.0.1')
assert.equal(origin.protocol, 'http:')
const audio = realpathSync(wav)
assert.ok(statSync(audio).size > 44)
const fixture = await (await fetch(new URL('/api/voice/decisions/voice-decision', origin))).json()
assert.equal(fixture.test_data, true)
assert.equal(fixture.data_source, 'Synthetic voice test data')
assert.equal(fixture.analyst.model, 'mock-model')

const browser = await chromium.launch({channel:'chrome', headless:true, args:[
  '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
  '--use-file-for-fake-audio-capture=' + audio, '--mute-audio',
]})
try {
  const page = await browser.newPage()
  // Observe audio energy on the real browser peer without intercepting its exchange.
  await page.addInitScript(() => {
    const NativePeer = window.RTCPeerConnection
    window.RTCPeerConnection = class extends NativePeer {
      constructor(...args) { super(...args); window.testVoicePeer = this }
    }
  })
  await page.goto(origin.href)
  await page.getByText('Voice conversation', {exact:true}).click()
  await expect(page.getByText(/Selected voice-decision/)).toBeVisible()
  const status = page.getByText(/Microphone: (off|active)/)
  await page.getByRole('button', {name:'Start voice'}).click()
  await expect(status).toContainText('Connected; microphone active', {timeout:45000})
  await expect.poll(() => page.evaluate(async () => {
    const stats = [...(await window.testVoicePeer.getStats()).values()]
    return ['media-source', 'inbound-rtp'].every(type =>
      stats.some(s => s.type === type && s.kind === 'audio' && s.totalAudioEnergy > 0))
  }), {timeout:25000, message:'Expected outgoing synthesized speech and incoming provider audio'}).toBe(true)
  await page.getByRole('button', {name:'End voice'}).click()
  await expect(status).toContainText('Microphone: off')
  console.log('PASS: live WebRTC session, non-silent outgoing and incoming audio, microphone off.')
} finally {
  await browser.close()
}
