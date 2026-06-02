import { useEffect, useState } from 'react'

interface ToastProps {
  message: string
  duration?: number
  onClose: () => void
}

export default function Toast({ message, duration = 2000, onClose }: ToastProps) {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false)
      setTimeout(onClose, 300)
    }, duration)
    return () => clearTimeout(timer)
  }, [duration, onClose])

  if (!visible) return null

  return <div className="toast">{message}</div>
}

// Toast 管理 Hook
let toastId = 0
let setToastState: React.Dispatch<React.SetStateAction<ToastItem[]>> | null = null

interface ToastItem {
  id: number
  message: string
}

export function showToast(message: string) {
  if (setToastState) {
    const id = ++toastId
    setToastState((prev) => [...prev, { id, message }])
    setTimeout(() => {
      setToastState?.((prev) => prev.filter((t) => t.id !== id))
    }, 2500)
  }
}

export { setToastState }
export type { ToastItem }
