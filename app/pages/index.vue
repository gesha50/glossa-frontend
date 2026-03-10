<template>
  <div class="h-screen bg-slate-950 flex flex-col items-center justify-center text-white p-6 overflow-hidden font-sans">
    <header class="fixed top-0 w-full p-6 flex justify-between items-center bg-gradient-to-b from-slate-900 to-transparent">
      <div class="flex items-center gap-3">
        <div :class="isConnected ? 'bg-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-red-500'" class="w-2.5 h-2.5 rounded-full animate-pulse"></div>
        <h1 class="text-sm font-black tracking-widest uppercase opacity-50">
          Glossa AI
        </h1>
      </div>

      <nav class="flex bg-white/5 p-1 rounded-xl border border-white/10 backdrop-blur-md">
        <button
          v-for="mode in ['online', 'rehearsal', 'analysis']"
          :key="mode"
          @click="currentMode = mode"
          :class="currentMode === mode ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'"
          class="px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all"
        >
          {{ mode }}
        </button>
      </nav>
    </header>

    <div v-if="isProcessing" class="flex items-center justify-center space-x-3 my-6">
      <div class="flex space-x-1">
        <div class="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
        <div class="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
        <div class="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
      </div>
      <span class="text-sm text-blue-400 uppercase font-black tracking-[0.2em]">ИИ анализирует...</span>
    </div>
    <div class="grid grid-cols-2 md:grid-cols-5 gap-4 w-full max-w-5xl mt-8">
      <div v-for="(val, skill) in speechMetrics" :key="skill"
           class="flex flex-col p-4 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md transition-all duration-700 hover:border-white/20"
      >
        <div class="flex justify-between items-end mb-2">
          <span class="text-3xl filter drop-shadow-sm">{{ getMetricLabel(skill).emoji }}</span>
          <span class="text-xs font-black text-white/80 tracking-tighter">{{ val }}<span class="opacity-30">/10</span></span>
        </div>

        <span class="text-[11px] font-black uppercase tracking-widest mb-3 text-white/70">
          {{ getMetricLabel(skill).name }}
        </span>

        <div class="w-full h-2.5 rounded-full bg-black/50 overflow-hidden relative border border-white/5">
          <div class="h-full transition-all duration-1000 ease-in-out"
               :style="{
                 width: (val * 10) + '%',
                 backgroundColor: getSmoothColor(val),
                 boxShadow: val > 0 ? `0 0 15px ${getSmoothColor(val)}66` : 'none'
               }"
          >
          </div>
        </div>
      </div>
    </div>
    <main class="relative flex flex-col items-center w-full max-w-4xl">
      <Transition name="hint">
        <div v-if="currentHint.active" class="text-center">
          <p class="text-5xl md:text-8xl font-black text-yellow-400 tracking-tighter uppercase leading-none drop-shadow-[0_0_35px_rgba(250,204,21,0.4)]">
            {{ currentHint.text }}
          </p>
        </div>
      </Transition>

      <Transition name="fade">
        <div v-if="showReportModal" class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div class="bg-slate-900 border border-white/10 p-8 rounded-3xl max-w-2xl w-full shadow-2xl overflow-y-auto max-h-[80vh]">
            <h3 class="text-3xl font-black text-blue-500 uppercase tracking-tight mb-4">
              Final Analysis
            </h3>
            <div class="report-content text-gray-300 leading-relaxed whitespace-pre-wrap">
              {{ finalReport }}
            </div>

            <button
              @click="showReportModal = false"
              class="mt-8 w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-2xl transition-all uppercase tracking-widest"
            >
              Got it!
            </button>
          </div>
        </div>
      </Transition>

      <div v-if="!currentHint.active && !isProcessing" class="opacity-20 text-center">
        <p class="text-lg font-medium italic">
          Waiting for your speech...
        </p>
      </div>

      <div v-if="isProcessing" class="mt-12 flex gap-1.5 items-center">
        <span class="w-1.5 h-6 bg-blue-500 rounded-full animate-[bounce_1s_infinite]"></span>
        <span class="w-1.5 h-10 bg-blue-500 rounded-full animate-[bounce_1s_infinite_0.2s]"></span>
        <span class="w-1.5 h-6 bg-blue-500 rounded-full animate-[bounce_1s_infinite_0.4s]"></span>
      </div>
    </main>

    <footer class="fixed bottom-12 flex items-center gap-10 bg-white/5 px-8 py-4 rounded-full border border-white/10 backdrop-blur-xl">
      <button
        @click="togglePause"
        class="group flex flex-col items-center gap-1"
      >
        <div class="w-12 h-12 flex items-center justify-center rounded-full border border-white/20 group-hover:bg-white/10 transition-all">
          <span class="text-xl">{{ isPaused ? '▶️' : '⏸' }}</span>
        </div>
        <span class="text-[10px] uppercase font-bold opacity-40">Pause</span>
      </button>

      <div class="relative">
        <ClientOnly>
          <AudioRecorder
            @on-stop="handleRecordingComplete"
            @on-final-analysis="handleFinalAnalysis"
            :disabled="isPaused"
            :class="{ 'opacity-20 grayscale cursor-not-allowed': isPaused }"
          />
        </ClientOnly>
      </div>

      <div class="flex flex-col items-center gap-1 opacity-40">
        <div class="w-12 h-12 flex items-center justify-center text-xl font-bold uppercase">
          {{ currentMode.charAt(0) }}
        </div>
        <span class="text-[10px] uppercase font-bold">Mode</span>
      </div>
    </footer>

    <div class="fixed inset-0 flex items-center justify-center pointer-events-none opacity-[0.03] select-none">
      <h2 class="text-[20vw] font-black uppercase tracking-widest">
        {{ currentMode }}
      </h2>
    </div>
  </div>
</template>

<script setup lang="ts">
const speechMetrics = ref({
  tempo: 0, volume: 0, clarity: 0, energy: 0, vocabulary: 0,
  positivity: 0, confidence: 0, logic: 0, pauses: 0, interest: 0
})
const { isConnected, connect, socket, isProcessing, sendAudio } = useSocket()

// Состояния
const currentMode = ref('online')
const isPaused = ref(false)
const currentHint = ref({ text: '', active: false })

const togglePause = () => {
  isPaused.value = !isPaused.value
}

const getMetricLabel = (skill: string) => {
  const labels: Record<string, { name: string, emoji: string }> = {
    tempo: { name: 'Темп', emoji: '⚡' },
    volume: { name: 'Громкость', emoji: '🔊' },
    clarity: { name: 'Четкость', emoji: '💎' },
    energy: { name: 'Энергия', emoji: '🔥' },
    vocabulary: { name: 'Словарь', emoji: '📚' },
    positivity: { name: 'Позитив', emoji: '😊' },
    confidence: { name: 'Уверенность', emoji: '💪' },
    logic: { name: 'Логика', emoji: '🧩' },
    pauses: { name: 'Паузы', emoji: '⏱' },
    interest: { name: 'Интерес', emoji: '🌟' }
  }
  return labels[skill] || { name: skill, emoji: '🔘' }
}

const getSmoothColor = (val: number) => {
  // Если оценка 0, возвращаем нейтральный темный цвет
  if (val <= 0) return '#1e293b'

  const safeVal = Math.max(1, val)
  const hue = (safeVal - 1) * 13.33
  return `hsl(${hue}, 85%, 55%)`
}

onMounted(() => {
  connect()
  if (socket.value) {
    socket.value.on('feedback', (data: { reply: string }) => {
      const cleanReply = data.reply.trim()
      if (cleanReply.includes('I had trouble') || cleanReply.includes('Error')) return

      if (cleanReply.startsWith('{')) {
        try {
          const scores = JSON.parse(cleanReply)
          speechMetrics.value = { ...speechMetrics.value, ...scores }
        } catch (e) {
          console.error('Ошибка при разборе JSON:', e)
        }
      } else if (cleanReply.startsWith('#') || cleanReply.length > 100) {
        // Если начинается с решетки (Markdown) или просто длинный текст
        console.log('📝 Финальный отчет получен')
        finalReport.value = data.reply
        showReportModal.value = true
      }
      isProcessing.value = false
    })
  }
})

const handleRecordingComplete = (audioBlob: Blob) => {
  if (isPaused.value) return

  console.log('🕒 Интервальное обновление (20с)...')
  sendAudio(audioBlob, 'online')
}

const finalReport = ref('') // Сюда запишем большой текст анализа
const showReportModal = ref(false) // Флаг для показа окна с отчетом

const handleFinalAnalysis = async (blob: Blob) => {
  console.log('🏁 Сессия завершена. Подготовка отчета...')
  isProcessing.value = true
  // Даем бэкенду "выдохнуть" 1 секунду после последнего online-пакета
  setTimeout(async () => {
    console.log('🏁 Отправка финального файла...')
    await sendAudio(blob, 'analysis')
  }, 1500)
}
</script>

<style scoped>
/* Анимация подсказки */
.hint-enter-active {
  transition: all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.hint-leave-active {
  transition: all 0.4s ease-in;
}
.hint-enter-from {
  opacity: 0;
  transform: scale(0.8) translateY(30px);
}
.hint-leave-to {
  opacity: 0;
  transform: scale(1.1) translateY(-20px);
}

@keyframes pulse-slow {
  0%, 100% { opacity: 0.03; }
  50% { opacity: 0.05; }
}

.fade-enter-active, .fade-leave-active { transition: opacity 0.5s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.whitespace-pre-wrap {
  white-space: pre-wrap;
}

.report-content {
  font-family: 'Inter', sans-serif;
  font-size: 1.05rem;
}
/* Чтобы заголовки в отчете выделялись, если ИИ пишет их капсом или с ** */
.report-content b, .report-content strong {
  color: #60a5fa; /* Голубой цвет для акцентов */
}
</style>
