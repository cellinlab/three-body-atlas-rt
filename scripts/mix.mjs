// Rebuild the playback mix from eight locally supplied mono WAV files, vo0.wav through vo7.wav.
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
const directory = process.argv[2]
if (!directory) throw Error('Provide a directory containing vo0.wav through vo7.wav')
const cues = [2.5, 12.4, 18.25, 27.95, 38.35, 48.8, 58.65, 65.55]
const args = ['-nostdin', '-hide_banner', '-v', 'error']
const parts = [],
  labels = []
function stem(chain, start) {
  const name = 's' + parts.length
  parts.push(
    chain + ',asetpts=N/SR/TB,adelay=' + Math.round(start * 1000) + ':all=1,asetpts=N/SR/TB[' + name + ']',
  )
  labels.push('[' + name + ']')
}
cues.forEach((start, i) => {
  args.push('-i', resolve(directory, 'vo' + i + '.wav'))
  stem('[' + i + ':a]highpass=f=78,loudnorm=I=-20:LRA=7:TP=-3,aresample=48000,pan=stereo|c0=c0|c1=c0', start)
})
// Filtered air and surface noise. Each event has its own bandwidth, stereo
// placement and envelope, leaving the long exterior shot almost silent.
function air(start, len, lo, hi, attack, release, gain, pan = 0) {
  const node = 'anoisesrc=c=pink:r=48000:seed=' + (8901 + parts.length) + ':d=' + len
  stem(
    node +
      ',highpass=f=' +
      lo +
      ',lowpass=f=' +
      hi +
      ',volume=' +
      gain +
      ',afade=t=in:curve=qsin:d=' +
      attack +
      ',afade=t=out:curve=qsin:st=' +
      (len - release) +
      ':d=' +
      release +
      ',pan=stereo|c0=' +
      (1 - pan) +
      '*c0|c1=' +
      (1 + pan) +
      '*c0',
    start,
  )
}
air(0, 35.9, 31, 110, 2.2, 4.6, 0.25)
air(0, 12.4, 84, 1510, 1.9, 1.25, 0.071, -0.45)
air(0.3, 11.9, 109, 1230, 2.3, 2.2, 0.065, 0.48)
air(0.7, 2.1, 112, 1670, 1.18, 0.91, 0.105, -0.55)
air(11.8, 7.3, 56, 190, 0.47, 2, 0.27, 0.33)
air(11.9, 5.9, 424, 3750, 0.3, 2.4, 0.069, 0.47)
air(11.92, 2.3, 330, 1560, 0.27, 1.91, 0.081, -0.68)
air(15.6, 8.62, 58, 672, 3.52, 4.67, 0.156, -0.31)
air(18.6, 13.5, 372, 2430, 4.33, 6.37, 0.045, 0.42)
for (const off of [30.7, 32.1, 33.5]) air(off, 1.78, 31, 71, 0.29, 1.48, 0.35)
air(35.92, 10.12, 33, 187, 1.45, 1.58, 0.27, 0.16)
air(36.1, 10.25, 111, 630, 2.31, 1.1, 0.085, -0.51)
air(44.3, 3.95, 74, 1142, 1.7, 2.02, 0.117, 0.47)
air(46, 9.2, 34, 98, 1.25, 3.75, 0.41)
air(47.56, 4.81, 89, 832, 1.34, 3.36, 0.17, 0.24)
air(48, 6.88, 124, 1742, 2.73, 4.08, 0.086, -0.46)
air(56.7, 14.8, 32, 69, 1.14, 6.11, 0.235)
air(56.6, 5.4, 72, 492, 0.6, 4.7, 0.092, -0.35)
parts.push(
  labels.join('') +
    'amix=inputs=' +
    labels.length +
    ':normalize=0,asetpts=N/SR/TB,apad=whole_dur=72,atrim=end=72,alimiter=limit=0.81:level=false:latency=true[mix]',
)
mkdirSync('public/audio', { recursive: true })
args.push(
  '-filter_complex',
  parts.join(';'),
  '-map',
  '[mix]',
  '-ar',
  '48000',
  '-c:a',
  'aac',
  '-b:a',
  '224k',
  '-movflags',
  '+faststart',
  '-y',
  'public/audio/asia-one-zh.m4a',
)
const p = spawnSync('ffmpeg', args, { stdio: 'inherit' })
if (p.status !== 0) throw p.error || Error('Mix failed')
