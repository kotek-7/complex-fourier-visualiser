import { useMemo } from 'react'
import type { WaveformDefinition } from '../lib/waveforms'

interface WaveformPreviewProps {
  waveform: WaveformDefinition
  omega0: number
}

const SVG_WIDTH = 960
const SVG_HEIGHT = 280
const PADDING = { top: 24, right: 24, bottom: 48, left: 72 }
const SAMPLE_POINTS = 512
const TWO_PI = Math.PI * 2
const WINDOW_DURATION = 20

const formatValue = (value: number) => value.toFixed(2)

function WaveformPreview({ waveform, omega0 }: WaveformPreviewProps) {
  const period = TWO_PI / omega0
  const duration = WINDOW_DURATION

  const samples = useMemo(() => {
    const dt = duration / (SAMPLE_POINTS - 1)
    const values = []
    for (let i = 0; i < SAMPLE_POINTS; i += 1) {
      const t = i * dt
      const theta = omega0 * t
      const value = waveform.sample(theta)
      values.push({ t, value })
    }
    return values
  }, [duration, omega0, waveform])

  const chartWidth = SVG_WIDTH - PADDING.left - PADDING.right
  const chartHeight = SVG_HEIGHT - PADDING.top - PADDING.bottom
  const amplitudeLimit = 1.2

  const pathData = samples
    .map((sample) => {
      const x = PADDING.left + (sample.t / duration) * chartWidth
      const normalised = (sample.value + amplitudeLimit) / (2 * amplitudeLimit)
      const y = PADDING.top + (1 - normalised) * chartHeight
      return `${x},${y}`
    })
    .join(' ')

  const timeTicks = Array.from({ length: 5 }, (_, index) => (duration / 4) * index)
  const periodMarkers = useMemo(() => {
    const markers = []
    for (let t = period; t <= duration; t += period) {
      markers.push(Number(t.toFixed(4)))
    }
    return markers
  }, [duration, period])
  const amplitudeTicks = [-1, -0.5, 0, 0.5, 1]

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-slate-400">時間波形</p>
        <h2 className="text-xl font-semibold text-slate-900">{waveform.name} の波形プレビュー</h2>
        <p className="text-sm text-slate-500">
          横軸: 一定時間窓（{duration}s）での波形。周波数を下げると波形が横方向に伸び、周期の変化を直感的に把握できます。
        </p>
      </div>

      <div className="relative w-full">
        <svg
          role="img"
          aria-label="時間領域の波形"
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="w-full aspect-[24/7]"
          preserveAspectRatio="xMidYMid meet"
        >
          <line
            x1={PADDING.left}
            x2={SVG_WIDTH - PADDING.right}
            y1={PADDING.top + chartHeight / 2}
            y2={PADDING.top + chartHeight / 2}
            className="stroke-slate-300 stroke-[1]"
          />
          <line
            x1={PADDING.left}
            x2={PADDING.left}
            y1={PADDING.top}
            y2={SVG_HEIGHT - PADDING.bottom}
            className="stroke-slate-900 stroke-[1.5]"
          />

          {timeTicks.map((tick) => {
            const x = PADDING.left + (tick / duration) * chartWidth
            return (
              <g key={`time-${tick}`} className="text-slate-500">
                <line
                  x1={x}
                  x2={x}
                  y1={SVG_HEIGHT - PADDING.bottom}
                  y2={SVG_HEIGHT - PADDING.bottom + 10}
                  className="stroke-slate-400 stroke-[1]"
                />
                <text
                  x={x}
                  y={SVG_HEIGHT - PADDING.bottom + 28}
                  className="fill-slate-500 text-xs"
                  textAnchor="middle"
                >
                  t = {formatValue(tick)}s
                </text>
              </g>
            )
          })}

          {periodMarkers.map((tick, index) => {
            const x = PADDING.left + (tick / duration) * chartWidth
            return (
              <g key={`period-${tick}`} className="text-blue-500">
                <line
                  x1={x}
                  x2={x}
                  y1={PADDING.top}
                  y2={SVG_HEIGHT - PADDING.bottom}
                  className="stroke-blue-200 stroke-[1]"
                  strokeDasharray="4 4"
                />
                <text
                  x={x}
                  y={PADDING.top - 8}
                  className="fill-blue-600 text-xs font-semibold"
                  textAnchor="middle"
                >
                  {(index + 1).toFixed(0)}T
                </text>
              </g>
            )
          })}

          {amplitudeTicks.map((tick) => {
            const normalised = (tick + amplitudeLimit) / (2 * amplitudeLimit)
            const y = PADDING.top + (1 - normalised) * chartHeight
            return (
              <g key={`amp-${tick}`} className="text-slate-500">
                <line
                  x1={PADDING.left - 8}
                  x2={PADDING.left}
                  y1={y}
                  y2={y}
                  className="stroke-slate-400 stroke-[1]"
                />
                <text x={PADDING.left - 12} y={y + 4} className="fill-slate-500 text-xs" textAnchor="end">
                  {tick.toFixed(1)}
                </text>
              </g>
            )
          })}

          <polyline
            points={pathData}
            fill="none"
            stroke="url(#waveformGradient)"
            strokeWidth={3}
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          <defs>
            <linearGradient id="waveformGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>
          </defs>
        </svg>

        <div className="mt-4 text-sm text-slate-500">
          周期 T = {period.toFixed(2)} s / 基本角周波数 ω₀ = {omega0.toFixed(2)} rad/s
        </div>
      </div>
    </div>
  )
}

export default WaveformPreview
