import { defineComponent, h, onBeforeUnmount, ref } from 'vue'

function readAudio(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the recording.'))
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.readAsDataURL(file)
  })
}

export default defineComponent({
  name: 'SpokenQuestion',
  props: { decisionId: {type: String, required: true} },
  setup(props) {
    const question = ref(''), recording = ref(null), busy = ref(false)
    const error = ref(''), reply = ref(null)
    let pending
    onBeforeUnmount(() => pending?.abort())

    async function send() {
      if (busy.value) return
      const text = question.value.trim(), file = recording.value
      if (!text && !file) return
      error.value = ''
      const format = file?.name.split('.').pop()?.toLowerCase()
      if (file && (!['wav', 'mp3'].includes(format) || !file.size || file.size > 5 * 1024 * 1024)) {
        error.value = 'Choose a WAV or MP3 recording up to 5 MB.'
        return
      }
      pending = new AbortController()
      busy.value = true
      reply.value = null
      try {
        const input = file ? {recording:{format, data:await readAudio(file)}} : {question:text}
        const response = await fetch('/api/voice/question', {method:'POST', signal:pending.signal,
          headers:{'Content-Type':'application/json'}, body:JSON.stringify({decision_id:props.decisionId, ...input})})
        const data = await response.json()
        if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Could not answer the question.')
        reply.value = data
      } catch (err) {
        if (err.name !== 'AbortError') error.value = err.message
      } finally {
        busy.value = false
      }
    }
    return () => h('form', {class:'spoken-question', onSubmit:e=>{ e.preventDefault(); send() }}, [
      h('label', ['Ask about this record', h('input', {type:'text', maxlength:1500,
        placeholder:'What happened and why?', value:question.value, disabled:busy.value || !!recording.value,
        onInput:e=>{question.value=e.target.value}})]),
      h('label', ['Or choose a voice recording (WAV or MP3)', h('input', {type:'file', accept:'.wav,.mp3',
        disabled:busy.value || !!question.value.trim(), onChange:e=>{recording.value=e.target.files[0] || null}})]),
      h('button', {type:'submit', disabled:busy.value || (!question.value.trim() && !recording.value)},
        busy.value ? 'Getting spoken reply…' : 'Get spoken reply'),
      error.value ? h('p', {role:'alert'}, error.value) : null,
      reply.value ? h('div', [
        h('p', {role:'status'}, reply.value.transcript),
        h('audio', {controls:true, autoplay:true, 'aria-label':'Spoken reply', src:'data:audio/mpeg;base64,' + reply.value.audio}),
      ]) : null,
    ])
  },
})
