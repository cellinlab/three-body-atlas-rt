// Rebuild the 84 s mix from locally supplied production stems.
// vo*.wav are dry mono narration, radio-*.mp3 are announcement voices.
// v3score.wav, v3street.wav, v3cloud.wav and v3port.wav are separate stereo takes.
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
const directory = process.argv[2]
if (!directory) throw Error('Provide the directory containing the dry recordings and ambience')
const cues = [
  ['radio-0', 0.12, 4.829],
  ['vo0', 5.68, 5.18],
  ['vo1', 11.41, 4.076],
  ['vo8', 16.3, 4.513],
  ['vo2', 25.97, 4.098],
  ['vo9', 30.58, 5.404],
  ['vo3', 36.55, 4.294],
  ['vo4', 43.03, 5.381],
  ['radio-1', 49.15, 3.843],
  ['radio-2', 53.64, 2.937],
  ['vo5', 58.51, 4.296],
  ['vo10', 66.55, 3.655],
  ['vo6', 71.08, 3.244],
  ['vo7', 76.24, 3.219],
]
const args = ['-nostdin', '-hide_banner', '-v', 'error']
const parts = [],
  voice = [],
  fx = []
let next = 0
function input(file) {
  args.push('-i', resolve(directory, file))
  return '[' + next++ + ':a]'
}
function add(group, source, start, filters) {
  const name = 's' + parts.length
  parts.push(
    source +
      filters +
      ',aresample=48000,asetpts=N/SR/TB,adelay=' +
      Math.round(start * 1000) +
      ':all=1,asetpts=N/SR/TB[' +
      name +
      ']',
  )
  group.push('[' + name + ']')
}
for (const [file, start] of cues) {
  const pa = file.startsWith('radio')
  const eq = pa
    ? 'highpass=f=300,lowpass=f=4500,equalizer=f=1850:t=q:w=1.6:g=3,acompressor=threshold=0.1:ratio=3:attack=8:release=95,aecho=0.92:0.85:43|97:0.19|0.086'
    : 'highpass=f=73'
  add(
    voice,
    input(file + (pa ? '.mp3' : '.wav')),
    start,
    eq + ',loudnorm=I=' + (pa ? -21 : -19) + ':LRA=7:TP=-3.5,pan=stereo|c0=c0|c1=c0',
  )
}
add(fx, input('v3street.wav'), 0.71, 'volume=0.8dB,afade=t=in:d=0.18,afade=t=out:st=17:d=4')
add(fx, input('v3cloud.wav'), 16.39, 'volume=-4.8dB,afade=t=in:d=1.6,afade=t=out:st=5.12:d=1.02:curve=hsin')
add(fx, input('v3port.wav'), 49.66, 'volume=-1.35dB,afade=t=in:d=0.25,afade=t=out:st=15:d=4')
// Short air-pressure releases under the three solar shutdowns and a low
// ventilation bed fading along the axis into the port.
function air(start, len, lo, hi, attack, release, gain, pan = 0) {
  const source = 'anoisesrc=c=pink:r=48000:seed=' + (891 + parts.length) + ':d=' + len + ','
  add(
    fx,
    source,
    start,
    'highpass=f=' +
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
  )
}
air(0, 19, 31, 95, 1, 3, 0.167)
air(1, 19.6, 262, 1740, 1.8, 4, 0.043, -0.31)
// The wind folds into low pressure, then leaves a short gap before the strings.
air(21.35, 1.89, 29, 112, 0.63, 0.68, 0.288)
air(23.46, 1.84, 29, 92, 0.13, 1.64, 0.41)
air(23.55, 17.9, 45, 420, 2.2, 3, 0.136, 0.33)
air(24.2, 15.4, 275, 2720, 4.2, 3.1, 0.035, -0.4)
for (const off of [37.83, 39.23, 40.63]) air(off, 1.44, 29, 88, 0.115, 1.31, 0.55)
air(41.36, 12.5, 38, 153, 1.54, 2.7, 0.32)
air(44.6, 8.3, 115, 1510, 4.3, 1.7, 0.076, 0.32)
air(65.8, 16.8, 34, 71, 0.8, 5, 0.23)
air(65.95, 6.8, 71, 520, 0.72, 5.65, 0.07, -0.37)
// Ramp down before dialogue, follow pauses and release smoothly after lines.
const duck = cues
  .map(([, t, d]) => 'clip((t-' + (t - 0.39) + ')/0.36,0,1)*clip((' + (t + d + 0.69) + '-t)/0.69,0,1)')
  .join('+')
const score = input('v3score.wav')
const chain = (list, name) =>
  parts.push(
    list.join('') +
      'amix=inputs=' +
      list.length +
      ':normalize=0,apad=whole_dur=84,atrim=end=84,asetpts=N/SR/TB[' +
      name +
      ']',
  )
chain(voice, 'words')
chain(fx, 'air')
parts.push(
  score +
    "atrim=start=0.235,aresample=48000,asetpts=N/SR/TB,volume='(0.71+0.65*clip((t-23.05)/0.42,0,1)*clip((26.28-t)/1.03,0,1)+0.65*clip((19-t)/4,0,1)+0.31*clip((t-32)/2,0,1)*clip((52-t)/2,0,1))*(1-0.55*min(1," +
    duck +
    "))':eval=frame,afade=t=out:st=81.55:d=2.2[score]",
)
parts.push('[score][air]amix=inputs=2:normalize=0,asplit[bed][alt]')
const output =
  'alimiter=limit=0.82:attack=5:release=90:level=false:latency=true,apad=whole_dur=84,atrim=end=84,asetpts=N/SR/TB'
parts.push('[bed][words]amix=inputs=2:normalize=0,' + output + '[mix]')
parts.push('[alt]' + output + '[me]')
mkdirSync('public/audio', { recursive: true })
args.push('-filter_complex', parts.join(';'))
for (const [key, path] of [
  ['mix', 'public/audio/asia-one-zh.m4a'],
  ['me', resolve(directory, 'music-effects.m4a')],
])
  args.push(
    '-map',
    '[' + key + ']',
    '-ar',
    '48000',
    '-c:a',
    'aac',
    '-b:a',
    '256k',
    '-movflags',
    '+faststart',
    '-y',
    path,
  )
const result = spawnSync('ffmpeg', args, { stdio: 'inherit' })
if (result.status !== 0) throw result.error || Error('Mix failed')
