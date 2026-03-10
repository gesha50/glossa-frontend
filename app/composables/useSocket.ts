import type { Socket } from 'socket.io-client'
import { io } from 'socket.io-client'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

export const useSocket = () => {
  const socket = useState<Socket | null>('socket_instance', () => null)
  const isConnected = useState<boolean>('socket_connected', () => false)
  const isProcessing = useState<boolean>('ai_processing', () => false)
  const messages = useState<Message[]>('chat_messages', () => [])

  const connect = () => {
    if (socket.value?.connected) return
    const serverUrl = 'http://localhost:3000'
    console.log('🔌 Попытка подключения к:', serverUrl)

    socket.value = io(serverUrl, {
      withCredentials: true,
      transports: ['websocket']
    })

    socket.value.on('connect', () => {
      isConnected.value = true
      console.log('🚀 Соединение с Бэкендом установлено!')
    })

    socket.value.on('audio-response', (response: { content: string }) => {
      messages.value.push({ role: 'assistant', content: response.content })
      isProcessing.value = false
    })

    socket.value.on('disconnect', () => {
      isConnected.value = false
      isProcessing.value = false
      console.log('❌ СОЕДИНЕНИЕ ПОТЕРЯНО')
    })

    socket.value.on('connect_error', (err) => {
      console.error('⚠️ Ошибка подключения:', err.message)
    })
  }

  const sendAudio = (audioBlob: Blob, mode: string = 'coach') => {
    // Используем актуальное значение сокета
    const currentSocket = socket.value
    if (!currentSocket || !currentSocket.connected) {
      console.error('❌ Ошибка: Сокет не подключен. Статус:', currentSocket?.connected)
      // Попробуем переподключиться, если сокет отвалился
      connect()
      return
    }
    isProcessing.value = true
    console.log('📤 Отправка аудио на сервер...')
    currentSocket.emit('stream-audio', {
      buffer: audioBlob,
      mode
    })
  }

  const disconnect = () => {
    if (socket.value) {
      socket.value.disconnect()
    }
  }

  return {
    socket,
    isConnected,
    connect,
    disconnect,
    isProcessing,
    messages,
    sendAudio
  }
}
