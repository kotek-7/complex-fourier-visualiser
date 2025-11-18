import { useMemo, useState, type ReactNode } from 'react'
import SpectrumChart from './components/SpectrumChart'
import WaveformPreview from './components/WaveformPreview'
import {
  computeFourierCoefficients,
  getWaveform,
  getWaveforms,
  type FourierCoefficient,
  type WaveformDefinition,
  type WaveformId,
} from './lib/waveforms'

const waveformOptions = getWaveforms()
const TWO_PI = Math.PI * 2
const OMEGA0_MIN = 0.1
const OMEGA0_MAX = 10
const TARGET_OMEGA_WINDOW = 60
const HARMONICS_MIN = 1
const HARMONICS_MAX = 296 

const formatNumber = (value: number) => {
  if (Math.abs(value) < 1e-3) return value.toExponential(2)
  return value.toFixed(3)
}

const ControlCard = ({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) => (
  <div className="rounded-2xl border border-white/70 bg-white/80 p-5 shadow-lg shadow-slate-900/5">
    <p className="text-sm font-semibold text-slate-500">{title}</p>
    <div className="mt-4">{children}</div>
    {description ? <p className="mt-3 text-sm text-slate-500">{description}</p> : null}
  </div>
)

function App() {
  const [waveformId, setWaveformId] = useState<WaveformId>('sine')
  const [omega0, setOmega0] = useState(1.2)

  const waveform = useMemo<WaveformDefinition>(() => getWaveform(waveformId), [waveformId])

  const harmonics = useMemo(() => {
    const candidate = Math.floor(TARGET_OMEGA_WINDOW / omega0)
    return Math.max(HARMONICS_MIN, Math.min(HARMONICS_MAX, candidate))
  }, [omega0])

  const coefficients = useMemo<FourierCoefficient[]>(
    () => computeFourierCoefficients(waveform, harmonics, omega0),
    [waveform, harmonics, omega0],
  )

  const maxMagnitude = useMemo(
    () => coefficients.reduce((max, coeff) => Math.max(max, coeff.magnitude), 0),
    [coefficients],
  )

  const period = TWO_PI / omega0
  const omegaDisplayRange = useMemo(() => {
    const dynamicLimit = harmonics * omega0
    const limit = Math.max(TARGET_OMEGA_WINDOW, dynamicLimit) * 1.05
    return { min: -limit, max: limit }
  }, [harmonics, omega0])

  return (
    <div className="min-h-screen pb-16">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10">
        <header className="rounded-3xl border border-white/60 bg-white/80 p-8 shadow-xl shadow-slate-900/10 backdrop-blur">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.4em] text-slate-400">
              複素フーリエ級数の可視化
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-900 md:text-4xl">
              周期関数スペクトル インタラクティブビューア
            </h1>
          </div>
          <p className="mt-4 text-base text-slate-600">
            典型的な周期関数の複素フーリエ係数<code className="mx-1 rounded bg-slate-100 px-1">c_n</code>
            と対応する角周波数
            <code className="mx-1 rounded bg-slate-100 px-1">ω_n</code>
            の分布と、元の波形の時間領域波形を同時に観察できます。波形・周波数・高調波数を調整し、スペクトルとの対応を確かめてみましょう。
          </p>
        </header>

        <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <ControlCard title="波形" description={waveform.description}>
            <select
              id="waveform"
              className="w-full rounded-xl border border-slate-200 bg-white/60 p-2 text-base text-slate-900 shadow-inner focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              value={waveformId}
              onChange={(event) => setWaveformId(event.target.value as WaveformId)}
            >
              {waveformOptions.map((wave) => (
                <option value={wave.id} key={wave.id}>
                  {wave.name}
                </option>
              ))}
            </select>
          </ControlCard>

          <ControlCard title="基準角周波数 ω₀" description="ω₀ を変更すると周期 T = 2π / ω₀ が変化します。">
            <input
              id="omega"
              className="w-full accent-blue-600"
              type="range"
              min={OMEGA0_MIN}
              max={OMEGA0_MAX}
              step="0.1"
              value={omega0}
              onChange={(event) => setOmega0(parseFloat(event.target.value))}
            />
            <div className="mt-3 flex flex-wrap items-center justify-between text-sm text-slate-600">
              <span>ω₀ = {omega0.toFixed(2)} rad/s</span>
              <span>T = {period.toFixed(2)} s</span>
            </div>
          </ControlCard>

          <ControlCard
            title="表示中の高調波レンジ"
            description="基準角周波数に応じて自動で調整します。"
          >
            <div className="text-sm text-slate-600">
              <p className="font-semibold text-slate-800">
                n = -{harmonics} ... +{harmonics}（{harmonics * 2 + 1} 本）
              </p>
              <p className="mt-2">
                ωₙ ≈ ±{(harmonics * omega0).toFixed(2)} rad/s をカバー（必要に応じてスケールが拡張）します。
              </p>
              <p className="mt-2 text-xs text-slate-500">
                ω₀ を小さくすると高調波の本数が自動的に増え、広い帯域を観察できます。
              </p>
            </div>
          </ControlCard>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-white/70 bg-white/90 p-6 shadow-xl shadow-slate-900/10">
            <WaveformPreview waveform={waveform} omega0={omega0} />
          </div>
          <div className="rounded-3xl border border-white/70 bg-white/90 p-6 shadow-xl shadow-slate-900/10">
            <SpectrumChart
              coefficients={coefficients}
              maxMagnitude={maxMagnitude}
              omegaRange={omegaDisplayRange}
            />
          </div>
        </section>

        <section className="rounded-3xl border border-white/70 bg-white/90 p-6 shadow-xl shadow-slate-900/10">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.2em] text-slate-400">詳細</p>
              <h2 className="text-xl font-semibold text-slate-900">複素係数一覧</h2>
            </div>
            <p className="text-sm text-slate-500">
              ω₀ = {omega0.toFixed(2)} rad/s, T = {period.toFixed(2)} s, n 範囲: ±{harmonics}
            </p>
          </div>
          <div className="overflow-auto rounded-2xl border border-slate-100">
            <table className="min-w-full divide-y divide-slate-200 text-sm text-slate-700">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left">n</th>
                  <th className="px-4 py-3 text-left">ωₙ (rad/s)</th>
                  <th className="px-4 py-3 text-left">|cₙ|</th>
                  <th className="px-4 py-3 text-left">Re[cₙ]</th>
                  <th className="px-4 py-3 text-left">Im[cₙ]</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coefficients.map((coeff) => (
                  <tr key={coeff.n} className="even:bg-slate-50/60">
                    <td className="px-4 py-2 font-semibold text-slate-900">{coeff.n}</td>
                    <td className="px-4 py-2">{formatNumber(coeff.omega)}</td>
                    <td className="px-4 py-2">{formatNumber(coeff.magnitude)}</td>
                    <td className="px-4 py-2">{formatNumber(coeff.re)}</td>
                    <td className="px-4 py-2">{formatNumber(coeff.im)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}

export default App
