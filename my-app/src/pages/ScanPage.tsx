import { Html5QrcodeScanner, Html5QrcodeScanType } from 'html5-qrcode'
import { Calendar, CheckCircle2, Loader2, QrCode, RefreshCw, ScanLine, XCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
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

type ScanState = 'idle' | 'loading' | 'found' | 'wrong_context' | 'not_registered' | 'not_found' | 'error'

interface ScanResult {
  registration: Vibe_registrations
  /** Defined when mode=event: same as registration */
  eventCheckIn?: { alreadyDone: boolean }
  /** Defined when mode=session: the single attendance record */
  sessionAttendance?: Vibe_sessionattendances
}

export function ScanPage() {
  const [searchParams] = useSearchParams()
  const contextEventId = searchParams.get('eventId') ?? undefined
  const contextSessionId = searchParams.get('sessionId') ?? undefined

  const scannerRef = useRef<Html5QrcodeScanner | null>(null)
  const [scanState, setScanState] = useState<ScanState>('idle')
  const [result, setResult] = useState<ScanResult | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [checkingIn, setCheckingIn] = useState<string | null>(null)
  const { events } = useEvents()
  const { sessions } = useSessions()

  const contextEvent = contextEventId ? events.find((e) => e.vibe_eventid === contextEventId) : undefined
  const contextSession = contextSessionId ? sessions.find((s) => s.vibe_sessionid === contextSessionId) : undefined

  const mode: 'event' | 'session' | 'generic' = contextSessionId ? 'session' : contextEventId ? 'event' : 'generic'

  const startScanner = () => {
    if (scannerRef.current) return
    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      {
        fps: 10,
        qrbox: { width: 280, height: 280 },
        aspectRatio: 1.0,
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

      if (mode === 'event') {
        // Validate registration belongs to this event
        if (reg._vibe_event_value !== contextEventId) {
          setScanState('wrong_context')
          return
        }
        setScanState('found')
        setResult({ registration: reg, eventCheckIn: { alreadyDone: !!reg.vibe_checked_in_on } })

      } else if (mode === 'session') {
        // Find the contact's attendance for this specific session
        if (!reg._vibe_contact_value) {
          setScanState('not_found')
          return
        }
        const attResult = await Vibe_sessionattendancesService.getAll({
          filter: `_vibe_contact_value eq '${reg._vibe_contact_value}' and _vibe_session_value eq '${contextSessionId}'`,
        })
        const att = attResult.data?.[0]
        if (!att) {
          setScanState('not_registered')
          return
        }
        setScanState('found')
        setResult({ registration: reg, sessionAttendance: att })

      } else {
        // Generic mode — show all session attendances for this contact's event
        let attendances: Vibe_sessionattendances[] = []
        if (reg._vibe_contact_value) {
          const attResult = await Vibe_sessionattendancesService.getAll({
            filter: `_vibe_contact_value eq '${reg._vibe_contact_value}'`,
          })
          const all = attResult.data ?? []
          attendances = all.filter((a) => {
            const s = sessions.find((sess) => sess.vibe_sessionid === a._vibe_session_value)
            return s?._vibe_event_value === reg._vibe_event_value
          })
        }
        setScanState('found')
        setResult({ registration: reg, sessionAttendance: undefined, eventCheckIn: { alreadyDone: !!reg.vibe_checked_in_on } })
        // For generic mode we store attendances on a side-channel via a local override
        setGenericAttendances(attendances)
      }
    } catch (err) {
      setScanState('error')
      setErrorMsg(err instanceof Error ? err.message : 'Failed to look up registration')
    }
  }

  // Generic mode session attendances
  const [genericAttendances, setGenericAttendances] = useState<Vibe_sessionattendances[]>([])

  const handleEventCheckIn = async () => {
    if (!result) return
    setCheckingIn('event')
    try {
      await Vibe_registrationsService.update(result.registration.vibe_registrationid, {
        vibe_checked_in_on: new Date().toISOString(),
      })
      setResult((prev) => prev ? {
        ...prev,
        registration: { ...prev.registration, vibe_checked_in_on: new Date().toISOString() },
        eventCheckIn: { alreadyDone: true },
      } : prev)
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
      const now = new Date().toISOString()
      await Vibe_sessionattendancesService.update(attendanceId, { vibe_checked_in_on: now })
      if (mode === 'session') {
        setResult((prev) => prev ? {
          ...prev,
          sessionAttendance: prev.sessionAttendance ? { ...prev.sessionAttendance, vibe_checked_in_on: now } : prev.sessionAttendance,
        } : prev)
      } else {
        setGenericAttendances((prev) => prev.map((a) =>
          a.vibe_sessionattendanceid === attendanceId ? { ...a, vibe_checked_in_on: now } : a,
        ))
      }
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
    setGenericAttendances([])
    setTimeout(() => startScanner(), 100)
  }

  const getEventName = (eventId?: string) =>
    events.find((e) => e.vibe_eventid === eventId)?.vibe_name ?? '—'

  const getSessionTitle = (sessionId?: string) =>
    sessions.find((s) => s.vibe_sessionid === sessionId)?.vibe_title
    ?? sessions.find((s) => s.vibe_sessionid === sessionId)?.vibe_name
    ?? '—'

  const contextLabel = mode === 'event'
    ? `Event: ${contextEvent?.vibe_name ?? contextEventId}`
    : mode === 'session'
      ? `Session: ${contextSession?.vibe_title ?? contextSession?.vibe_name ?? contextSessionId}`
      : null

  return (
    <PageTransition>
      <div className="mx-auto max-w-xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Check-In Scanner</h1>
          {contextLabel && (
            <div className="mt-2 flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-sm font-medium">
              {mode === 'event' ? <Calendar className="size-4 text-muted-foreground" /> : <ScanLine className="size-4 text-muted-foreground" />}
              {contextLabel}
            </div>
          )}
          {!contextLabel && (
            <p className="mt-1 text-sm text-muted-foreground">Scan a registration QR code to check in attendees</p>
          )}
        </div>

        {/* Scanner */}
        {scanState === 'idle' && (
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

        {/* Wrong event */}
        {scanState === 'wrong_context' && (
          <div className="flex flex-col items-center gap-4 rounded-xl border py-12">
            <XCircle className="size-10 text-amber-500" />
            <p className="font-medium">Wrong event</p>
            <p className="text-center text-sm text-muted-foreground">
              This QR code belongs to a different event.
            </p>
            <Button variant="outline" onClick={reset}><RefreshCw className="mr-2 size-4" />Scan again</Button>
          </div>
        )}

        {/* Not registered for session */}
        {scanState === 'not_registered' && (
          <div className="flex flex-col items-center gap-4 rounded-xl border py-12">
            <XCircle className="size-10 text-amber-500" />
            <p className="font-medium">Not registered for this session</p>
            <p className="text-center text-sm text-muted-foreground">
              This attendee is not registered for{' '}
              {contextSession?.vibe_title ?? contextSession?.vibe_name ?? 'this session'}.
            </p>
            <Button variant="outline" onClick={reset}><RefreshCw className="mr-2 size-4" />Scan again</Button>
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

        {/* Found — event or generic mode */}
        {scanState === 'found' && result && (mode === 'event' || mode === 'generic') && (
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
                  <Button className="mt-2 w-full" onClick={handleEventCheckIn} disabled={checkingIn === 'event'}>
                    {checkingIn === 'event'
                      ? <><Loader2 className="mr-2 size-4 animate-spin" />Checking in…</>
                      : <><CheckCircle2 className="mr-2 size-4" />Check In to Event</>}
                  </Button>
                )}
              </CardContent>
            </Card>

            {mode === 'generic' && genericAttendances.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ScanLine className="size-4" /> Session Check-Ins
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {genericAttendances.map((att) => (
                    <div key={att.vibe_sessionattendanceid} className="flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{getSessionTitle(att._vibe_session_value)}</p>
                        {att.vibe_checked_in_on && (
                          <p className="text-xs text-green-600 dark:text-green-400">✓ {formatDateTime(att.vibe_checked_in_on)}</p>
                        )}
                      </div>
                      {att.vibe_checked_in_on ? (
                        <CheckCircle2 className="size-5 shrink-0 text-green-600 dark:text-green-400" />
                      ) : (
                        <Button size="sm" variant="outline" disabled={!!checkingIn}
                          onClick={() => handleSessionCheckIn(att.vibe_sessionattendanceid)}>
                          {checkingIn === att.vibe_sessionattendanceid ? <Loader2 className="size-4 animate-spin" /> : 'Check In'}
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

        {/* Found — session mode */}
        {scanState === 'found' && result && mode === 'session' && result.sessionAttendance && (
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ScanLine className="size-4" /> Session Check-In
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Attendee</span>
                  <span className="font-medium">{result.registration.vibe_contactname ?? result.registration.vibe_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Session</span>
                  <span className="font-medium">{contextSession?.vibe_title ?? contextSession?.vibe_name ?? '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Session check-in</span>
                  {result.sessionAttendance.vibe_checked_in_on ? (
                    <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                      <CheckCircle2 className="size-3.5" />
                      {formatDateTime(result.sessionAttendance.vibe_checked_in_on)}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">Not checked in</span>
                  )}
                </div>
                {!result.sessionAttendance.vibe_checked_in_on && (
                  <Button className="mt-2 w-full"
                    onClick={() => handleSessionCheckIn(result.sessionAttendance!.vibe_sessionattendanceid)}
                    disabled={checkingIn === result.sessionAttendance.vibe_sessionattendanceid}>
                    {checkingIn === result.sessionAttendance.vibe_sessionattendanceid
                      ? <><Loader2 className="mr-2 size-4 animate-spin" />Checking in…</>
                      : <><CheckCircle2 className="mr-2 size-4" />Check In to Session</>}
                  </Button>
                )}
              </CardContent>
            </Card>

            <Button variant="outline" className="w-full" onClick={reset}>
              <RefreshCw className="mr-2 size-4" /> Scan Next Attendee
            </Button>
          </div>
        )}
      </div>
    </PageTransition>
  )
}
