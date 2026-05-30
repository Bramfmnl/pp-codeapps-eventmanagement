import { Html5QrcodeScanner, Html5QrcodeScanType } from 'html5-qrcode'
import { CheckCircle2, Loader2, QrCode, RefreshCw, ScanLine, XCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { PageTransition } from '@/components/shared/PageTransition'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Vibe_registrationsService } from '@/generated'
import { Vibe_sessionattendancesService } from '@/generated'
import type { Vibe_registrations } from '@/generated/models/Vibe_registrationsModel'
import type { Vibe_sessionattendances } from '@/generated/models/Vibe_sessionattendancesModel'
import { useEvents } from '@/hooks/useEvents'
import { useSessions } from '@/hooks/useSessions'
import { formatDateTime } from '@/lib/utils'

type ScanState = 'idle' | 'loading' | 'found' | 'not_found' | 'error'

interface ScanResult {
  registration: Vibe_registrations
  attendances: Vibe_sessionattendances[]
}

export function ScanPage() {
  const scannerRef = useRef<Html5QrcodeScanner | null>(null)
  const [scanState, setScanState] = useState<ScanState>('idle')
  const [result, setResult] = useState<ScanResult | null>(null)
  const [errorMsg, setErrorMsg] = useState<string>('')
  const [checkingIn, setCheckingIn] = useState<string | null>(null)
  const { events } = useEvents()
  const { sessions } = useSessions()

  const startScanner = () => {
    if (scannerRef.current) return
    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      {
        fps: 10,
        qrbox: { width: 280, height: 280 },
        aspectRatio: 1.0,
        // Camera only — disables file-upload which creates blob: URLs (blocked by Power Apps CSP)
        supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA],
      },
      false,
    )
    scanner.render(handleScan, () => {})
    scannerRef.current = scanner
  }

  const stopScanner = () => {
    if (scannerRef.current) {
      scannerRef.current.clear().catch(() => {})
      scannerRef.current = null
    }
  }

  useEffect(() => {
    startScanner()
    return () => stopScanner()
  }, [])

  const handleScan = async (decodedText: string) => {
    if (!decodedText.startsWith('VIBE_REG:')) return
    stopScanner()
    const registrationId = decodedText.replace('VIBE_REG:', '').trim()
    setScanState('loading')
    setResult(null)

    try {
      const regResult = await Vibe_registrationsService.get(registrationId)

      if (!regResult.success || !regResult.data) {
        setScanState('not_found')
        return
      }

      const reg = regResult.data

      // Load session attendances for this registration's contact, filtered to same event
      let attendances: Vibe_sessionattendances[] = []
      if (reg._vibe_contact_value) {
        const attResult = await Vibe_sessionattendancesService.getAll({
          filter: `_vibe_contact_value eq '${reg._vibe_contact_value}'`,
        })
        const allAtts = attResult.data ?? []
        attendances = allAtts.filter((a) => {
          const session = sessions.find((s) => s.vibe_sessionid === a._vibe_session_value)
          return session?._vibe_event_value === reg._vibe_event_value
        })
      }

      setScanState('found')
      setResult({ registration: reg, attendances })
    } catch (err) {
      setScanState('error')
      setErrorMsg(err instanceof Error ? err.message : 'Failed to look up registration')
    }
  }

  const handleEventCheckIn = async () => {
    if (!result) return
    setCheckingIn('event')
    try {
      await Vibe_registrationsService.update(result.registration.vibe_registrationid, {
        vibe_checked_in_on: new Date().toISOString(),
      })
      setResult((prev) => prev
        ? { ...prev, registration: { ...prev.registration, vibe_checked_in_on: new Date().toISOString() } }
        : prev)
      toast.success('Checked in to event!')
    } catch {
      toast.error('Check-in failed')
    } finally {
      setCheckingIn(null)
    }
  }

  const handleSessionCheckIn = async (attendanceId: string) => {
    setCheckingIn(attendanceId)
    try {
      await Vibe_sessionattendancesService.update(attendanceId, {
        vibe_checked_in_on: new Date().toISOString(),
      })
      setResult((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          attendances: prev.attendances.map((a) =>
            a.vibe_sessionattendanceid === attendanceId
              ? { ...a, vibe_checked_in_on: new Date().toISOString() }
              : a,
          ),
        }
      })
      toast.success('Checked in to session!')
    } catch {
      toast.error('Check-in failed')
    } finally {
      setCheckingIn(null)
    }
  }

  const reset = () => {
    setScanState('idle')
    setResult(null)
    setErrorMsg('')
    setTimeout(() => startScanner(), 100)
  }

  const getEventName = (eventId: string | undefined) =>
    events.find((e) => e.vibe_eventid === eventId)?.vibe_name ?? '—'

  const getSessionTitle = (sessionId: string | undefined) =>
    sessions.find((s) => s.vibe_sessionid === sessionId)?.vibe_title
    ?? sessions.find((s) => s.vibe_sessionid === sessionId)?.vibe_name
    ?? '—'

  return (
    <PageTransition>
      <div className="mx-auto max-w-xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Check-In Scanner</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Scan a registration QR code to check in attendees
          </p>
        </div>

        {/* Scanner */}
        {(scanState === 'idle') && (
          <div className="overflow-hidden rounded-xl border">
            <div id="qr-reader" className="w-full" />
          </div>
        )}

        {/* Loading */}
        {scanState === 'loading' && (
          <div className="flex flex-col items-center gap-4 rounded-xl border py-12">
            <Loader2 className="size-10 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Looking up registration…</p>
          </div>
        )}

        {/* Not found */}
        {scanState === 'not_found' && (
          <div className="flex flex-col items-center gap-4 rounded-xl border py-12">
            <XCircle className="size-10 text-destructive" />
            <p className="font-medium">Registration not found</p>
            <Button variant="outline" onClick={reset}><RefreshCw className="mr-2 size-4" />Scan again</Button>
          </div>
        )}

        {/* Error */}
        {scanState === 'error' && (
          <div className="flex flex-col items-center gap-4 rounded-xl border py-12">
            <XCircle className="size-10 text-destructive" />
            <p className="font-medium">Error</p>
            <p className="text-sm text-muted-foreground">{errorMsg}</p>
            <Button variant="outline" onClick={reset}><RefreshCw className="mr-2 size-4" />Scan again</Button>
          </div>
        )}

        {/* Found */}
        {scanState === 'found' && result && (
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <QrCode className="size-4" /> Registration Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Attendee</span>
                  <span className="font-medium">{result.registration.vibe_contactname ?? result.registration.vibe_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Event</span>
                  <span className="font-medium">{getEventName(result.registration._vibe_event_value)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Registered</span>
                  <span>{result.registration.vibe_registration_date ? formatDateTime(result.registration.vibe_registration_date) : '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Event check-in</span>
                  {result.registration.vibe_checked_in_on ? (
                    <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                      <CheckCircle2 className="size-3.5" />
                      {formatDateTime(result.registration.vibe_checked_in_on)}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">Not checked in</span>
                  )}
                </div>
                {!result.registration.vibe_checked_in_on && (
                  <Button
                    className="mt-2 w-full"
                    onClick={handleEventCheckIn}
                    disabled={checkingIn === 'event'}
                  >
                    {checkingIn === 'event'
                      ? <><Loader2 className="mr-2 size-4 animate-spin" />Checking in…</>
                      : <><CheckCircle2 className="mr-2 size-4" />Check In to Event</>}
                  </Button>
                )}
              </CardContent>
            </Card>

            {result.attendances.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ScanLine className="size-4" /> Session Check-Ins
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {result.attendances.map((att) => (
                    <div key={att.vibe_sessionattendanceid} className="flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {getSessionTitle(att._vibe_session_value)}
                        </p>
                        {att.vibe_checked_in_on && (
                          <p className="text-xs text-green-600 dark:text-green-400">
                            ✓ {formatDateTime(att.vibe_checked_in_on)}
                          </p>
                        )}
                      </div>
                      {att.vibe_checked_in_on ? (
                        <CheckCircle2 className="size-5 shrink-0 text-green-600 dark:text-green-400" />
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSessionCheckIn(att.vibe_sessionattendanceid)}
                          disabled={!!checkingIn}
                        >
                          {checkingIn === att.vibe_sessionattendanceid
                            ? <Loader2 className="size-4 animate-spin" />
                            : 'Check In'}
                        </Button>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            <Button variant="outline" className="w-full" onClick={reset}>
              <RefreshCw className="mr-2 size-4" /> Scan Next Attendee
            </Button>
          </div>
        )}
      </div>
    </PageTransition>
  )
}
