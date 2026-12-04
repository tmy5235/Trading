import { ref } from 'vue'

export function useVoice() {
  const choices=ref([]), selected=ref(''), summary=ref(null), status=ref('Voice stopped'), active=ref(false), busy=ref(false), audioAvailable=ref(false)
  let peer=null, stream=null, channel=null, audio=null, abort=null, startupTimer=null, generation=0
  async function loadRecordData(url) {
    try {
      const response = await fetch(url, {signal:AbortSignal.timeout(8000)})
      if (!response.ok) throw new Error('Voice API unavailable')
      return await response.json()
    } catch {
      throw new Error('Could not load voice records. Check that the workstation API is running, then press Start voice to retry.')
    }
  }
  async function select(id) {
    selected.value=id
    if (summary.value?.decision_id !== id) summary.value=null
    if (!id) return
    try {
      const data=await loadRecordData(`/api/voice/decisions/${encodeURIComponent(id)}`)
      if (selected.value===id) summary.value=data
    } catch (err) { if (selected.value===id) status.value=err.message }
  }
  async function refresh() {
    choices.value=await loadRecordData('/api/voice/decisions')
    if (!choices.value.some(d=>d.id===selected.value)) selected.value=choices.value[0]?.id || ''
    if (selected.value) await select(selected.value)
    else summary.value=null
  }
  function stop(message='Voice stopped') {
    ++generation; clearTimeout(startupTimer); startupTimer=null; abort?.abort(); abort=null
    const oldChannel=channel, oldPeer=peer, oldStream=stream, oldAudio=audio
    channel=null; peer=null; stream=null; audio=null
    oldChannel?.close(); oldPeer?.close(); oldStream?.getTracks().forEach(track=>track.stop())
    if (oldAudio) { oldAudio.pause(); oldAudio.srcObject=null }
    active.value=false; busy.value=false; audioAvailable.value=false; status.value=message
  }
  async function openMicrophone(testOnly) {
    if ((!testOnly && !selected.value) || busy.value || active.value) return
    const current=++generation, decisionId=selected.value
    busy.value=true; status.value='Requesting microphone access…'
    startupTimer=setTimeout(()=>{ if (current===generation) stop('The microphone permission request timed out. Check the permission prompt, then try again.') },30000)
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microphone capture is unavailable. Type a question or choose a recording below')
      const mic=await navigator.mediaDevices.getUserMedia({audio:true})
      if (current!==generation) { mic.getTracks().forEach(t=>t.stop()); return }
      clearTimeout(startupTimer); startupTimer=null
      stream=mic
      if (testOnly) {
        const available=mic.getAudioTracks().some(track=>track.readyState==='live')
        stop(available ? 'Microphone check passed. Start voice when ready.' : 'No live microphone input was available.')
        return
      }
      active.value=true
      startupTimer=setTimeout(()=>{if(current===generation) stop('Voice connection timed out; microphone released.')},30000)
      const connection=new RTCPeerConnection(); peer=connection
      const player=new Audio(); player.autoplay=true; audio=player; audioAvailable.value=true
      connection.ontrack=event=>{ player.srcObject=new MediaStream([event.track]); player.play().catch(()=>{ status.value='Connected; select Play voice audio to hear the assistant.' }) }
      connection.onconnectionstatechange=()=>{ if (current===generation && ['failed','closed','disconnected'].includes(connection.connectionState)) stop('Voice disconnected; microphone released.') }
      mic.getAudioTracks().forEach(track=>connection.addTrack(track,mic))
      const events=connection.createDataChannel('oai-events'); channel=events
      events.onmessage=event=>{ try { const data=JSON.parse(event.data); if (current===generation && data.type==='session.started') { clearTimeout(startupTimer); startupTimer=null; status.value='Connected; microphone active. Ask a question.' };  if (current===generation && data.type==='session.closed') stop('Voice session ended; microphone released.') } catch (_) {} }
      events.onclose=()=>{ if (current===generation) stop('Voice disconnected; microphone released.') }
      const offer=await connection.createOffer(); await connection.setLocalDescription(offer)
      if (connection.iceGatheringState!=='complete') await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{connection.removeEventListener('icegatheringstatechange',changed);reject(new Error('Timed out gathering connection candidates'))},10000)
        function changed(){ if(connection.iceGatheringState==='complete'){clearTimeout(timer);connection.removeEventListener('icegatheringstatechange',changed);resolve()} }
        connection.addEventListener('icegatheringstatechange',changed)
      })
      if (current!==generation) return
      status.value='Connecting to voice service…'; abort=new AbortController()
      const response=await fetch('/api/voice/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({decision_id:decisionId,sdp:connection.localDescription.sdp}),signal:abort.signal})
      const data=await response.json()
      if (!response.ok) throw new Error(data.detail || 'Voice connection failed')
      if (current!==generation) return
      await connection.setRemoteDescription({type:'answer',sdp:data.sdp})
      if (current!==generation) return
      if (status.value !== 'Connected; microphone active. Ask a question.') status.value='Waiting for voice session…'
      busy.value=false
    } catch (err) {
      if (current===generation) stop(!stream && err.name==='NotAllowedError'
        ? 'Microphone access was denied. On a Mac, open System Settings → Privacy & Security → Microphone. Enable the app hosting this page (ChatGPT for Codex), allow this site if prompted, then choose Test microphone.'
        : `Voice could not start: ${err.message}. Microphone released.`)
    }
  }
  async function start() {
    if (busy.value || active.value) return
    if (summary.value && summary.value.decision_id === selected.value) return openMicrophone(false)
    const current=++generation
    busy.value=true
    status.value='Loading saved voice records…'
    try {
      await refresh()
      if (current!==generation) return
      if (summary.value) status.value='Record loaded. Review the selection, then press Start voice.'
      else if (!choices.value.length) status.value='No saved records yet. Use Analyze visible chart in Chart signal, then press Start voice again.'
    } catch (err) {
      if (current===generation) status.value=err.message
    } finally {
      if (current===generation) busy.value=false
    }
  }
  function play(){ audio?.play().catch(()=>{status.value='Audio playback is unavailable.'}) }
  return {choices,selected,summary,status,active,busy,audioAvailable,select,refresh,
    start, testMicrophone:()=>openMicrophone(true), stop,play}
}
