"use client"

import { ErrorScreen } from "@kulliyat/ui"
import { PanelFrame } from "@/components/overlay/panel-frame"

/** Panel çökerse yerinde aynı ölçüde bir kutu durur; ekranın kalanında fare yine oyuna gider. */
export default function OverlayError({ error }: { error: Error }) {
  return <PanelFrame><ErrorScreen error={error} className="" /></PanelFrame>
}
