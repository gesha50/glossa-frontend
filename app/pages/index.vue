<template>
  <UContainer class="flex flex-col items-center justify-center min-h-screen">
    <UCard class="w-full max-w-sm text-center">
      <template #header>
        <h2 class="text-xl font-bold text-gray-800">
          Glossa AI Coach
        </h2>
      </template>

      <div class="space-y-6 py-4">
        <ClientOnly>
          <div class="flex items-center justify-center gap-2">
            <div
              :class="isConnected ? 'bg-green-500' : 'bg-red-500'"
              class="w-3 h-3 rounded-full shadow-[0_0_8px_rgba(34,197,94,0.6)]"
            />
            <span class="text-sm font-medium text-gray-600">
              {{ isConnected ? 'Бэкенд на связи' : 'Подключение...' }}
            </span>
          </div>
        </ClientOnly>

        <UButton
          :color="isRecording ? 'error' : 'primary'"
          :icon="isRecording ? 'i-heroicons-stop-20-solid' : 'i-heroicons-microphone-20-solid'"
          size="xl"
          block
          @click="isRecording ? stopRecording() : startRecording()"
        >
          {{ isRecording ? 'Закончить' : 'Начать тренировку' }}
        </UButton>
        <div
          v-if="transcription || aiResponse"
          class="mt-8 p-4 bg-gray-50 rounded-lg border border-dashed border-gray-300 w-full text-left"
        >
          <div
            v-if="transcription"
            class="mb-4"
          >
            <p class="text-xs font-bold text-gray-400 uppercase">
              Вы сказали:
            </p>
            <p class="text-gray-700 italic">
              "{{ transcription }}"
            </p>
          </div>
          <div
            v-if="aiResponse"
            class="pt-4 border-t border-gray-200"
          >
            <p class="text-xs font-bold text-blue-400 uppercase">
              Тренер ИИ:
            </p>
            <p class="text-gray-800 font-medium leading-relaxed whitespace-pre-line">
              {{ aiResponse }}
            </p>
          </div>
        </div>
      </div>
    </UCard>
  </UContainer>
</template>

<script setup lang="ts">
import type { CoachFeedback } from '~/types/coach'

const { isConnected, connect, socket } = useSocket()
const { isRecording, startRecording, stopRecording } = useRecorder()

const transcription = ref('')
const aiResponse = ref('')

onMounted(() => {
  connect()
  if (socket.value) {
    socket.value.on('feedback', (data: CoachFeedback) => {
      console.log('✨ Ответ от ИИ получен:', data)
      transcription.value = data.text
      aiResponse.value = data.reply
    })
  }
})
</script>

<style scoped>
.animate-fade-in {
  animation: fadeIn 0.5s ease-out;
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
