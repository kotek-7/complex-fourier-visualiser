const TWO_PI = Math.PI * 2
const SAMPLE_COUNT = 4096

export type WaveformId = 'sine' | 'square' | 'triangle' | 'sawtooth'

export interface WaveformDefinition {
  id: WaveformId
  name: string
  description: string
  sample: (t: number) => number
}

export interface FourierCoefficient {
  n: number
  omega: number
  re: number
  im: number
  magnitude: number
  phase: number
}

const wrapAngle = (t: number) => {
  const mod = t % TWO_PI
  return mod >= 0 ? mod : mod + TWO_PI
}

const waveforms: WaveformDefinition[] = [
  {
    id: 'sine',
    name: '正弦波',
    description: '純粋なサイン成分のみを含む基本波',
    sample: (t) => Math.sin(t),
  },
  {
    id: 'square',
    name: '矩形波',
    description: 'デューティ 50% のハードクリップ波形',
    sample: (t) => (Math.sin(t) >= 0 ? 1 : -1),
  },
  {
    id: 'triangle',
    name: '三角波',
    description: '偶関数で高調波が急速に減衰する滑らかな波形',
    sample: (t) => (2 / Math.PI) * Math.asin(Math.sin(t)),
  },
  {
    id: 'sawtooth',
    name: 'のこぎり波',
    description: '周期ごとに線形に立ち上がる鋸歯状波形',
    sample: (t) => wrapAngle(t) / Math.PI - 1,
  },
]

const waveformMap = new Map(waveforms.map((w) => [w.id, w]))

export const getWaveforms = () => waveforms

export const getWaveform = (id: WaveformId) => waveformMap.get(id) ?? waveforms[0]

export function computeFourierCoefficients(
  waveform: WaveformDefinition,
  harmonics: number,
  omega0: number,
): FourierCoefficient[] {
  const dt = TWO_PI / SAMPLE_COUNT
  const normaliser = dt / TWO_PI
  const coefficients: FourierCoefficient[] = []

  for (let n = -harmonics; n <= harmonics; n += 1) {
    let sumRe = 0
    let sumIm = 0

    for (let k = 0; k < SAMPLE_COUNT; k += 1) {
      const t = k * dt
      const value = waveform.sample(t)
      const angle = n * t
      sumRe += value * Math.cos(angle)
      sumIm -= value * Math.sin(angle)
    }

    const re = sumRe * normaliser
    const im = sumIm * normaliser
    const magnitude = Math.hypot(re, im)
    const phase = Math.atan2(im, re)

    coefficients.push({
      n,
      omega: n * omega0,
      re,
      im,
      magnitude,
      phase,
    })
  }

  return coefficients
}
