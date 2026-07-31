"use client"

import { useState } from "react"
import { Copy, Check, Zap, Unlink, Share2, Eye, Shield } from "lucide-react"
import { useFirebase } from "./firebase-provider"

export function CoopView() {
  const { connected, activeRole, connectToWorld, disconnectWorld, shareWorld, localUserId, activeHunterId } = useFirebase()
  
  const [coopCode, setCoopCode] = useState("")
  const [sharedRole, setSharedRole] = useState<"editor" | "observer" | null>(null)
  const [copied, setCopied] = useState(false)
  const [isSharing, setIsSharing] = useState<"editor" | "observer" | null>(null)
  
  const [connectInput, setConnectInput] = useState("")
  const [errorMsg, setErrorMsg] = useState("")
  const [isConnecting, setIsConnecting] = useState(false)

  async function handleShare(role: "editor" | "observer") {
    setIsSharing(role)
    try {
      const code = await shareWorld(role)
      setCoopCode(code)
      setSharedRole(role)
    } catch (e) {
      console.error(e)
    } finally {
      setIsSharing(null)
    }
  }

  function copyCode() {
    if (!coopCode) return
    navigator.clipboard?.writeText(coopCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  
  async function handleConnect() {
    if (connectInput.length !== 4) return
    setIsConnecting(true)
    setErrorMsg("")
    try {
      await connectToWorld(connectInput)
      setConnectInput("")
    } catch (e: any) {
      setErrorMsg(e.message || "Bir hata oluştu")
    } finally {
      setIsConnecting(false)
    }
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="sticky top-0 z-10 border-b border-border bg-background/70 px-8 py-5 backdrop-blur-xl">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Ruh Çağırma Ayini</h1>
        <p className="text-sm text-muted-foreground">Başka bir dünyadaki avcıyla güçlerini birleştir veya kendi dünyanı başkalarına aç.</p>
      </div>

      <div className="grid gap-6 px-8 py-6 lg:grid-cols-2">
        {/* Share Section */}
        {!connected && (
          <section className="rounded-2xl border border-gold/20 bg-card/50 p-6 flex flex-col gap-4">
            <div className="mb-2 flex items-center gap-2">
              <Share2 className="h-4 w-4 text-gold" />
              <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
                KENDİ DÜNYANI PAYLAŞ
              </h2>
            </div>
          
          {coopCode ? (
            <div className="flex flex-col items-center justify-center py-4 gap-4 animate-in fade-in zoom-in-95 duration-300 fill-mode-both">
              <p className="font-sans text-[10px] tracking-wider text-gold uppercase text-center">
                {sharedRole === "editor" ? "YÖNETİCİ DAVETİ (YOLDAŞ)" : "GÖZLEMCİ DAVETİ (İZLEYİCİ)"}
              </p>
              <button
                type="button"
                onClick={copyCode}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-border bg-background/60 px-4 py-4 font-mono text-2xl tracking-[0.4em] text-foreground transition-colors hover:border-gold/40"
              >
                {coopCode}
                {copied ? (
                  <Check className="h-6 w-6 text-online" />
                ) : (
                  <Copy className="h-6 w-6 text-muted-foreground" />
                )}
              </button>
              <p className="text-sm leading-relaxed text-muted-foreground text-center text-pretty px-4">
                Bu mühür kodunu arkadaşınla paylaş. Kodu girdiğinde {sharedRole === "editor" ? "dünyana kalıcı olarak müdahale edebilecek" : "sadece ilerlemeni canlı izleyebilecek"}.
              </p>
              <button
                type="button"
                onClick={() => { setCoopCode(""); setSharedRole(null); }}
                className="mt-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                İptal Et ve Geri Dön
              </button>
            </div>
          ) : (
             <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300 fill-mode-both">
                <button
                  type="button"
                  onClick={() => handleShare("observer")}
                  disabled={isSharing !== null}
                  className={`flex items-center justify-center gap-2 w-full rounded-xl border px-4 py-4 font-semibold transition-colors ${
                    isSharing === "observer"
                      ? "border-sky-500/50 bg-sky-500/10 text-sky-400 animate-pulse cursor-not-allowed"
                      : "border-sky-500/30 bg-sky-500/5 text-sky-500 hover:border-sky-400 hover:bg-sky-500/10"
                  }`}
                >
                  <Eye className={`h-4 w-4 ${isSharing === "observer" ? "animate-spin" : ""}`} />
                  {isSharing === "observer" ? "OLUŞTURULUYOR..." : "GÖZLEMCİ OLARAK"}
                </button>
                <button
                  type="button"
                  onClick={() => handleShare("editor")}
                  disabled={isSharing !== null}
                  className={`flex items-center justify-center gap-2 w-full rounded-xl border px-4 py-4 font-semibold transition-colors ${
                    isSharing === "editor"
                      ? "border-gold/50 bg-gold/10 text-gold animate-pulse cursor-not-allowed"
                      : "border-gold/30 bg-gold/5 text-gold hover:border-gold hover:bg-gold/10"
                  }`}
                >
                  <Shield className={`h-4 w-4 ${isSharing === "editor" ? "animate-spin" : ""}`} />
                  {isSharing === "editor" ? "OLUŞTURULUYOR..." : "KALICI OLARAK (YOLDAŞ)"}
                </button>
              </div>
            )}
          </section>
        )}

        {/* Connect Section */}
        <section className={`rounded-2xl border border-border bg-card/40 p-6 flex flex-col gap-4 ${connected ? 'lg:col-span-2 max-w-2xl mx-auto w-full' : ''}`}>
          <div className="mb-2 flex items-center gap-2">
            <Zap className="h-4 w-4 text-gold" />
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
              MÜHRE BAĞLAN
            </h2>
          </div>
          
          {connected ? (
            <div className="flex flex-col gap-4 h-full justify-center">
              <div className="flex items-center gap-3 rounded-xl border border-online/20 bg-online/5 p-4">
                <span className="h-3 w-3 rounded-full bg-online animate-pulse" />
                <div>
                  <p className="text-sm font-semibold text-foreground">Bağlantı Aktif</p>
                  <p className="text-xs text-online">Rolünüz: {activeRole === "editor" ? "Kalıcı (Yoldaş)" : "Gözlemci (Sadece İzleyici)"}</p>
                  <p className="text-[10px] text-muted-foreground font-mono mt-1">Host ID: {activeHunterId}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={disconnectWorld}
                className="flex items-center justify-center gap-2 w-full rounded-xl border border-destructive/50 bg-destructive/10 px-4 py-3 text-destructive font-semibold transition-colors hover:bg-destructive/20"
              >
                <Unlink className="h-4 w-4" /> Bağlantıyı Kes ve Kendi Dünyana Dön
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-[10px] tracking-wide text-muted-foreground">
                Başka bir cihazın ilerlemesini al
              </p>
              <input 
                type="text" 
                maxLength={4}
                value={connectInput}
                onChange={(e) => setConnectInput(e.target.value.replace(/\D/g, ''))}
                placeholder="0000" 
                className="w-full rounded-xl border-b-2 border-border bg-background px-4 py-4 font-mono text-center text-3xl tracking-[0.5em] text-foreground focus:border-gold focus:outline-none focus:bg-background/80 transition-colors"
              />
              <button
                type="button"
                disabled={connectInput.length !== 4 || isConnecting}
                onClick={handleConnect}
                className="mt-2 w-full rounded-xl bg-primary px-4 py-4 font-semibold tracking-wider text-primary-foreground disabled:opacity-50 transition-colors hover:bg-primary/90"
              >
                {isConnecting ? "BAĞLANIYOR..." : "BAĞLAN"}
              </button>
              {errorMsg && (
                <p className="text-xs text-destructive text-center font-medium mt-1 animate-in fade-in">{errorMsg}</p>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

