import { useEffect, useRef } from "react"
import { FRAME, LOOK_MS, createDeathWatch, deathScreenScore } from "@/lib/death-screen"
import { bridge } from "@/lib/electron"

// Chromium'un tip dosyalarında olmayan iki parça: ekran kaynağıyla açılan görüntü ve kareleri tek tek veren okuyucu.
declare const MediaStreamTrackProcessor: new (options: { track: MediaStreamTrack }) => { readable: ReadableStream<VideoFrame> }
const constraints = (id: string) => ({ audio: false, video: { mandatory: { chromeMediaSource: "desktop", chromeMediaSourceId: id, maxWidth: 960, maxHeight: 540, maxFrameRate: 4 } } }) as unknown as MediaStreamConstraints

/** Karenin 16:9 orta parçasını küçültür; çok geniş ekranda yazı yine ortadadır. */
function shrink(frame: VideoFrame, context: OffscreenCanvasRenderingContext2D) {
  const { displayWidth, displayHeight } = frame
  const scale = Math.min(displayWidth / FRAME.width, displayHeight / FRAME.height)
  const [width, height] = [FRAME.width * scale, FRAME.height * scale]
  context.drawImage(frame, (displayWidth - width) / 2, (displayHeight - height) / 2, width, height, 0, 0, FRAME.width, FRAME.height)
  return context.getImageData(0, 0, FRAME.width, FRAME.height).data
}

/**
 * Açıkken ekrana saniyede üç kez bakar ve ölüm ekranını görünce haber verir. Görüntü yalnız bellekte durur, bir sonraki
 * bakışta yerine yenisi gelir.
 */
export function useDeathWatch(active: boolean, onDeath: () => void, onFail: () => void) {
  const handlers = useRef({ onDeath, onFail })
  useEffect(() => {
    handlers.current = { onDeath, onFail }
  })
  // Boss değişip yeniden açılsa da ekranda duran yazı ikinci kez sayılmaz.
  const watch = useRef(createDeathWatch())

  useEffect(() => {
    if (!active) return
    let stream: MediaStream | null = null
    let stopped = false
    const run = async () => {
      const id = await bridge()?.screenSource()
      if (!id) throw new Error("ekran bulunamadı")
      stream = await navigator.mediaDevices.getUserMedia(constraints(id))
      if (stopped) return stream.getTracks().forEach((track) => track.stop())
      const reader = new MediaStreamTrackProcessor({ track: stream.getVideoTracks()[0] }).readable.getReader()
      const context = new OffscreenCanvas(FRAME.width, FRAME.height).getContext("2d", { willReadFrequently: true })!
      let looked = -Infinity
      while (!stopped) {
        const { value: frame, done } = await reader.read()
        if (done) break
        const now = performance.now()
        if (now - looked >= LOOK_MS - 20) {
          looked = now
          if (watch.current(deathScreenScore(shrink(frame, context)), now)) handlers.current.onDeath()
        }
        frame.close()
      }
      if (!stopped) throw new Error("görüntü kesildi")
    }
    run().catch((error) => {
      if (stopped) return
      console.error("Ekran okunamadı:", error)
      handlers.current.onFail()
    })
    return () => {
      stopped = true
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [active])
}
