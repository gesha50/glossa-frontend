<script setup lang="ts">
const emit = defineEmits<{
  (e: 'on-stop' | 'on-final-analysis', blob: Blob): void
}>()

const props = defineProps<{
  disabled?: boolean
}>()

const isRecording = ref(false)
const mediaRecorder = ref<MediaRecorder | null>(null)

// Настройка: как часто отправлять срез аудио (в миллисекундах)
const TIMESLICE_MS = 20000
const fullAudioChunks = ref<Blob[]>([])
let intervalId: ReturnType<typeof setInterval> | null = null

const startRecording = async () => {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  fullAudioChunks.value = []
  const recordChunk = () => {
    mediaRecorder.value = new MediaRecorder(stream, { mimeType: 'audio/webm' })
    const localChunks: Blob[] = []
    mediaRecorder.value.ondataavailable = (e) => {
      if (e.data.size > 0) {
        localChunks.push(e.data)
        fullAudioChunks.value.push(e.data)
      }
    }

    mediaRecorder.value.onstop = () => {
      const blob = new Blob(localChunks, { type: 'audio/webm' })
      if (blob.size > 1000) emit('on-stop', blob)
    }
    mediaRecorder.value.start()
    setTimeout(() => {
      if (mediaRecorder.value?.state === 'recording') mediaRecorder.value.stop()
    }, TIMESLICE_MS - 200)
  }

  // Запускаем цикл
  recordChunk()
  intervalId = setInterval(recordChunk, TIMESLICE_MS)
  isRecording.value = true
}

const stopRecording = () => {
  if (intervalId) {
    clearInterval(intervalId)
    intervalId = null
  }
  if (mediaRecorder.value && isRecording.value) {
    mediaRecorder.value.stop()
    isRecording.value = false
  }

  const finalFullBlob = new Blob(fullAudioChunks.value, { type: 'audio/webm' })
  emit('on-final-analysis', finalFullBlob)
}

const toggleRecording = () => {
  if (isRecording.value) {
    stopRecording()
  } else {
    startRecording()
  }
}
</script>

<template>
  <div class="flex flex-col items-center gap-4">
    <button
      @click="toggleRecording"
      :disabled="props.disabled"
      class="relative flex items-center justify-center w-20 h-20 rounded-full transition-all duration-300 shadow-xl focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
      :class="isRecording ? 'bg-red-500 scale-110' : 'bg-blue-600 hover:bg-blue-700'"
    >
      <span v-if="!isRecording" class="text-white text-3xl">🎤</span>
      <span v-else class="text-white text-3xl">⏹</span>
      <span v-if="isRecording" class="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-75"></span>
    </button>
    <p class="text-sm font-medium transition-colors" :class="isRecording ? 'text-red-500' : 'text-gray-600'">
      {{ isRecording ? 'Идет анализ речи...' : 'Нажмите, чтобы начать' }}
    </p>
  </div>
</template>
