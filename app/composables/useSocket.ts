import type { Socket } from 'socket.io-client'
import { io } from 'socket.io-client'

export const useSocket = () => {
  const socket = useState<Socket | null>('socket_instance', () => null)
  const isConnected = useState<boolean>('socket_connected', () => false)

  const connect = () => {
    if (socket.value?.connected) return
    const serverUrl = 'http://localhost:3000'
    console.log('🔌 Попытка подключения к:', serverUrl)

    socket.value = io(serverUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling']
    })

    socket.value.on('connect', () => {
      isConnected.value = true
      console.log('🚀 Соединение с Бэкендом установлено!')
    })

    socket.value.on('disconnect', () => {
      isConnected.value = false
      console.log('❌ СОЕДИНЕНИЕ ПОТЕРЯНО')
    })

    socket.value.on('connect_error', (err) => {
      console.error('⚠️ Ошибка подключения:', err.message)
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
    disconnect
  }
}
