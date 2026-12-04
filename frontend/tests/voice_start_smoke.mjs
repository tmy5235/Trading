// Exercise the real dashboard with a synthetic microphone and a local WebRTC peer.
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'

const origin = new URL(process.argv[2] || 'http://127.0.0.1:18862')
assert.equal(origin.hostname, '127.0.0.1')
const browser = await chromium.launch({channel:'chrome',headless:true,args:[
  '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--mute-audio',
]})
try {
  const page = await browser.newPage()
  let offline = true, exchanges = 0
  await page.route('**/api/voice/decisions', route => offline
    ? route.fulfill({status:503,body:'Test outage'}) : route.continue())
  // This route never forwards to the API or to an external provider.
  await page.route('**/api/voice/session', async route => {
    const {decision_id,sdp} = route.request().postDataJSON()
    assert.ok(decision_id)
    exchanges++
    const answer = await page.evaluate(async offer => {
      const peer = new RTCPeerConnection()
      peer.ondatachannel = ({channel}) => {
        channel.onopen = () => channel.send(JSON.stringify({type:'session.started'}))
        channel.onclose = () => peer.close()
      }
      await peer.setRemoteDescription({type:'offer',sdp:offer})
      await peer.setLocalDescription(await peer.createAnswer())
      if (peer.iceGatheringState !== 'complete') await new Promise(resolve => {
        peer.onicegatheringstatechange = () => { if (peer.iceGatheringState === 'complete') resolve() }
      })
      return peer.localDescription.sdp
    }, sdp)
    await route.fulfill({json:{decision_id,sdp:answer}})
  })
  await page.goto(origin.href)
  await page.getByText('Voice conversation',{exact:true}).click()
  const start = page.getByRole('button',{name:'Start voice',exact:true})
  const status = page.getByText(/Microphone: (off|active)/)
  await expect(status).toContainText('Could not load voice records')
  await start.click()
  await expect(status).toContainText('press Start voice to retry')
  offline = false
  await start.click()
  await expect(status).toContainText('Record loaded')
  assert.equal(exchanges,0)
  await page.getByRole('button',{name:'Test microphone',exact:true}).click()
  await expect(status).toContainText('Microphone check passed')
  await start.click()
  await expect(status).toContainText('Connected; microphone active',{timeout:35000})
  await page.getByRole('button',{name:'End voice',exact:true}).click()
  await expect(status).toContainText('Voice stopped | Microphone: off')
  await expect(start).toBeEnabled()
  assert.equal(exchanges,1)
  console.log('PASS: Start retried after an outage, displayed the selected record, connected to a local WebRTC peer, and became available after End.')
} finally {
  await browser.close()
}
