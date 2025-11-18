import { useMemo, useState } from 'react'
import type { FourierCoefficient } from '../lib/waveforms'

interface SpectrumChartProps {
  coefficients: FourierCoefficient[]
  maxMagnitude: number
  omegaRange: { min: number; max: number }
}

interface PlotPoint {
  coeff: FourierCoefficient
  x: number
  y: number
}

const SVG_WIDTH = 960
const SVG_HEIGHT = 360
const PADDING = { top: 24, right: 36, bottom: 56, left: 72 }

const lerp = (start: number, end: number, t: number) => start + (end - start) * t

const formatValue = (value: number) => {
  if (Math.abs(value) < 1e-3) return value.toExponential(2)
  return value.toFixed(2)
}

function SpectrumChart({ coefficients, maxMagnitude, omegaRange }: SpectrumChartProps) {
  const [hovered, setHovered] = useState<PlotPoint | null>(null)
  const safeMaxMagnitude = maxMagnitude > 0 ? maxMagnitude : 1

  const chartMetrics = useMemo(() => {
    const span = Math.max(omegaRange.max - omegaRange.min, 1e-6)
    const chartWidth = SVG_WIDTH - PADDING.left - PADDING.right
    const chartHeight = SVG_HEIGHT - PADDING.top - PADDING.bottom

    const points: PlotPoint[] = coefficients.map((coeff) => {
      const relativeX = (coeff.omega - omegaRange.min) / span
      const clampedRatio = Math.min(Math.max(relativeX, 0), 1)
      const x = PADDING.left + clampedRatio * chartWidth
      const magnitudeRatio = Math.min(coeff.magnitude / safeMaxMagnitude, 1)
      const y = PADDING.top + (1 - magnitudeRatio) * chartHeight
      return { coeff, x, y }
    })

    return { points, chartWidth, chartHeight, span }
  }, [coefficients, omegaRange, safeMaxMagnitude])

  const baselineY = SVG_HEIGHT - PADDING.bottom
  const freqTicks = 7
  const magTicks = 4

  const omegaTicks = useMemo(() => {
    return Array.from({ length: freqTicks }, (_, index) => {
      const t = freqTicks === 1 ? 0 : index / (freqTicks - 1)
      return lerp(omegaRange.min, omegaRange.max, t)
    })
  }, [omegaRange])

  const magnitudeTicks = useMemo(() => {
    return Array.from({ length: magTicks + 1 }, (_, index) => {
      const t = index / magTicks
      return safeMaxMagnitude * t
    })
  }, [safeMaxMagnitude])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-slate-400">スペクトル</p>
          <h2 className="text-xl font-semibold text-slate-900">複素係数 |cₙ| の分布</h2>
          <p className="text-sm text-slate-500">横軸: ωₙ = n·ω₀, 縦軸: |cₙ|</p>
        </div>
        <p className="text-sm font-semibold text-slate-600">
          最大振幅 |cₙ| = {formatValue(safeMaxMagnitude)}
        </p>
      </div>

      <div className="relative w-full">
        <svg
          role="img"
          aria-label="複素フーリエ係数のスペクトル分布"
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="w-full aspect-[8/3]"
          preserveAspectRatio="xMidYMid meet"
        >
          <line
            x1={PADDING.left}
            x2={SVG_WIDTH - PADDING.right}
            y1={baselineY}
            y2={baselineY}
            className="stroke-slate-900 stroke-[1.5]"
          />
          <line
            x1={PADDING.left}
            x2={PADDING.left}
            y1={PADDING.top}
            y2={baselineY}
            className="stroke-slate-900 stroke-[1.5]"
          />

          {omegaTicks.map((tick) => {
            const span = Math.max(omegaRange.max - omegaRange.min, 1e-6)
            const relativeX = (tick - omegaRange.min) / span
            const x = PADDING.left + relativeX * chartMetrics.chartWidth
            return (
              <g key={`omega-${tick}`} className="text-slate-500">
                <line
                  x1={x}
                  x2={x}
                  y1={baselineY}
                  y2={baselineY + 10}
                  className="stroke-slate-400 stroke-[1]"
                />
                <text x={x} y={baselineY + 28} className="fill-slate-500 text-xs" textAnchor="middle">
                  {formatValue(tick)}
                </text>
              </g>
            )
          })}

          {magnitudeTicks.map((tick) => {
            const chartHeight = chartMetrics.chartHeight
            const y = baselineY - (tick / safeMaxMagnitude) * chartHeight
            return (
              <g key={`mag-${tick}`} className="text-slate-500">
                <line
                  x1={PADDING.left - 8}
                  x2={PADDING.left}
                  y1={y}
                  y2={y}
                  className="stroke-slate-400 stroke-[1]"
                />
                <text x={PADDING.left - 12} y={y + 4} className="fill-slate-500 text-xs" textAnchor="end">
                  {formatValue(tick)}
                </text>
                <line
                  x1={PADDING.left}
                  x2={SVG_WIDTH - PADDING.right}
                  y1={y}
                  y2={y}
                  className="stroke-slate-200 stroke-[0.8]"
                  strokeDasharray="6 6"
                />
              </g>
            )
          })}

          {chartMetrics.points.map((point) => (
            <g
              key={point.coeff.n}
              className="group focus:outline-none"
              tabIndex={0}
              onMouseEnter={() => setHovered(point)}
              onMouseLeave={() =>
                setHovered((current) => (current?.coeff.n === point.coeff.n ? null : current))
              }
              onFocus={() => setHovered(point)}
              onBlur={() => setHovered((current) => (current?.coeff.n === point.coeff.n ? null : current))}
            >
              <line
                x1={point.x}
                x2={point.x}
                y1={baselineY}
                y2={point.y}
                className="stroke-blue-500 stroke-[3]"
              />
              <circle
                cx={point.x}
                cy={point.y}
                r={6}
                className="fill-blue-500 stroke-white stroke-2 transition duration-150 ease-out group-focus:outline-none group-hover:fill-blue-600"
              />
            </g>
          ))}
        </svg>

        {hovered && (
          <div
            className="pointer-events-none absolute min-w-[170px] -translate-y-full translate-x-3 rounded-2xl border border-slate-900/10 bg-slate-900/95 p-3 text-xs text-white shadow-2xl transition"
            style={{
              left: `${(hovered.x / SVG_WIDTH) * 100}%`,
              top: `${(hovered.y / SVG_HEIGHT) * 100}%`,
            }}
          >
            <p className="text-sm font-semibold">n = {hovered.coeff.n}</p>
            <p>ωₙ = {formatValue(hovered.coeff.omega)}</p>
            <p>|cₙ| = {formatValue(hovered.coeff.magnitude)}</p>
            <p>Re = {formatValue(hovered.coeff.re)}</p>
            <p>Im = {formatValue(hovered.coeff.im)}</p>
            <p>位相 = {formatValue(hovered.coeff.phase)} rad</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default SpectrumChart
