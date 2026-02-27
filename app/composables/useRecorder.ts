// composables/useRecorder.ts
export const useRecorder = () => {
  const { socket } = useSocket() // Используем наш рабочий сокет
  const isRecording = ref(false)
  let mediaRecorder: MediaRecorder | null = null

  const startRecording = async () => {
    console.log('Проверка сокета перед записью:', socket.value?.connected)
    if (!socket.value?.connected) {
      console.error('❌ Сокет не подключен! Отправка невозможна.')
      return
    }
    try {
      console.log('🎤 Запрос доступа к микрофону...')
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      console.log('✅ Доступ получен, поток:', stream.id)

      // Проверяем поддерживаемые форматы
      const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus']
      const supportedType = types.find(type => MediaRecorder.isTypeSupported(type))
      console.log('Выбранный формат:', supportedType)

      // Настраиваем запись (WebM Opus — стандарт для браузеров)
      mediaRecorder = new MediaRecorder(stream, {
        mimeType: supportedType
      })

      mediaRecorder.ondataavailable = async (event) => {
        console.log('📊 Событие данных вызвано, размер:', event.data.size)
        if (event.data.size > 0 && socket.value?.connected) {
          // Превращаем кусочек аудио в Buffer для отправки
          const arrayBuffer = await event.data.arrayBuffer()
          console.log('📤 Отправка аудио-чанка...', event.data.size)

          const uint8Array = new Uint8Array(arrayBuffer)
          socket.value.emit('stream-audio', {
            buffer: uint8Array,
            mode: 'live' // Тот самый режим, который ждет NestJS
          })
        }
      }

      mediaRecorder.start()
      isRecording.value = true
      console.log('🚀 MediaRecorder запущен!')
    } catch (err) {
      console.error('❌ Ошибка при запуске записи:', err)
    }
  }

  const stopRecording = () => {
    if (mediaRecorder) {
      mediaRecorder.stop()
      mediaRecorder.stream.getTracks().forEach(track => track.stop())
      isRecording.value = false
      console.log('🛑 Запись остановлена')
    }
  }

  return {
    isRecording,
    startRecording,
    stopRecording
  }
}
