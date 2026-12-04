import { test } from 'node:test'
import assert from 'node:assert/strict'
import { useVoice } from '../frontend/src/voice.js'

test('local microphone check releases all tracks without contacting the provider or requiring a record', async () => {
  let releases = 0, requests = 0
  const track = {readyState:'live', stop(){ releases++ }}
  const stream = {getAudioTracks:()=>[track], getTracks:()=>[track]}
  Object.defineProperty(globalThis, 'navigator', {configurable:true,
    value:{mediaDevices:{getUserMedia:async()=>stream}}})
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => { requests++; throw new Error('Unexpected network request') }
  try {
    const voice = useVoice()
    await voice.testMicrophone()
    assert.match(voice.status.value, /check passed/)
    assert.equal(voice.active.value, false)
    assert.equal(releases, 1)
    assert.equal(requests, 0)
  } finally { globalThis.fetch = originalFetch }
})

function readyVoice() {
  const voice = useVoice()
  voice.selected.value = 'synthetic'
  voice.summary.value = {decision_id:'synthetic'}
  return voice
}

test('denied microphone leaves voice stopped', async () => {
  Object.defineProperty(globalThis, 'navigator', {configurable:true,value:{mediaDevices:{getUserMedia:async()=>{let e=new Error('denied');e.name='NotAllowedError';throw e}}}})
  const voice=readyVoice()
  await voice.start()
  assert.equal(voice.active.value,false);assert.equal(voice.busy.value,false);assert.match(voice.status.value,/denied/)
})

test('failed provider closes peer and releases microphone', async () => {
  let stopped=0, closed=0
  const track={stop(){stopped++}}, mic={getTracks:()=>[track],getAudioTracks:()=>[track]}
  Object.defineProperty(globalThis, 'navigator', {configurable:true,value:{mediaDevices:{getUserMedia:async()=>mic}}})
  globalThis.Audio=class { pause(){} }
  globalThis.RTCPeerConnection=class {
    constructor(){this.iceGatheringState='complete';this.localDescription={sdp:'test-offer'}}
    addTrack(){} createDataChannel(){return {close(){}}} async createOffer(){return {type:'offer',sdp:'test-offer'}}
    async setLocalDescription(){} close(){closed++}
  }
  globalThis.fetch=async()=>({ok:false,json:async()=>({detail:'controlled provider failure'})})
  const voice=readyVoice();await voice.start()
  assert.equal(stopped,1);assert.equal(closed,1);assert.equal(voice.active.value,false);assert.match(voice.status.value,/controlled provider failure/)
})

test('ending while microphone permission is pending releases late track', async () => {
  let release,stopped=0
  Object.defineProperty(globalThis, 'navigator', {configurable:true,value:{mediaDevices:{getUserMedia:()=>new Promise(resolve=>{release=resolve})}}})
  const voice=readyVoice();const pending=voice.start();voice.stop()
  release({getTracks:()=>[{stop(){stopped++}}]});await pending
  assert.equal(stopped,1);assert.equal(voice.active.value,false)
})

test('an unanswered permission prompt restores Start and releases a late microphone', async t => {
  t.mock.timers.enable({apis:['setTimeout']})
  let grantAccess, stopped = 0
  const mediaDevices = {getUserMedia:() => new Promise(resolve => { grantAccess = resolve })}
  Object.defineProperty(globalThis, 'navigator', {configurable:true, value:{mediaDevices}})
  const voice = readyVoice()
  const pending = voice.start()
  assert.equal(voice.busy.value, true)
  t.mock.timers.tick(30000)
  assert.equal(voice.busy.value, false)
  assert.match(voice.status.value, /permission request timed out/)
  grantAccess({getTracks:() => [{stop(){ stopped++ }}]})
  await pending
  assert.equal(stopped, 1)
  assert.equal(voice.active.value, false)
})
