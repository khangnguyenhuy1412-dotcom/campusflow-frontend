import { useEffect, useState } from 'react'

/** A countdown in seconds, used to stop users from spamming "resend code" (the backend enforces it too). */
export function useCooldown() {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    if (seconds <= 0) return
    const timer = setTimeout(() => setSeconds((value) => value - 1), 1000)
    return () => clearTimeout(timer)
  }, [seconds])

  return { seconds, start: setSeconds }
}
