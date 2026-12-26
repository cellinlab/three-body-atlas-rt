import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { homedir, tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const [action, ...args] = process.argv.slice(2)
const cache = join(homedir(), 'Library', 'Caches', 'asia-rt')
const host = resolve(process.env.THREERT_ROOT || join(cache, 'engine'))
const env = { ...process.env }
if (!process.env.THREERT_ROOT && existsSync(join(cache, 'cargo', 'bin', 'cargo'))) {
  env.CARGO_HOME = join(cache, 'cargo')
  env.RUSTUP_HOME = join(cache, 'rust')
  env.PATH = env.CARGO_HOME + '/bin:' + env.PATH
}
function run(cmd, argv, cwd = root, settings = env) {
  const p = spawnSync(cmd, argv, { cwd, stdio: 'inherit', env: settings })
  if (p.error) throw p.error
  if (p.status !== 0) process.exit(p.status ?? 1)
}
function build(out, settings) {
  if (!existsSync(join(host, 'cli', 'threert.ts')))
    throw Error('Set THREERT_ROOT to your ThreeRT source checkout. See README.')
  run(
    process.execPath,
    ['cli/threert.ts', 'build', 'desktop', '--renderer', 'hybrid', '--project', root, '--out', out],
    host,
    settings,
  )
}
const dir = join(root, '.threert', 'desktop')
if (action === 'build') build(dir, env)
else if (action === 'run') {
  if (!existsSync(join(dir, 'threert-hybrid'))) build(dir, env)
  run(
    join(dir, 'threert-hybrid'),
    args.length ? args : ['--window', '--mode', 'hybrid', '--live', '--shortcuts', '--size', '1440x850@1'],
  )
} else if (action === 'film') {
  const start = Number(args[0] ?? 0),
    end = Number(args[1] ?? 120)
  if (!(start >= 0 && start < end && end <= 120)) throw Error('Use start and end in seconds within 0–120.')
  const work = mkdtempSync(join(tmpdir(), 'atlas-film-'))
  const frames = join(work, 'frames'),
    out = join(work, 'build')
  mkdirSync(frames)
  console.log('Working directory', work)
  build(out, { ...env, VITE_FILM_START: String(start) })
  run(join(out, 'threert-hybrid'), [
    '--sequence',
    frames,
    '--mode',
    'hybrid',
    '--live',
    '--denoiser',
    'temporal',
    '--ray-scale',
    start < 71 && end > 36 ? '1' : '0.5',
    '--render-scale',
    '1',
    '--quality',
    'medium',
    '--size',
    '2560x1072',
    '--frames',
    String(Math.round((end - start) * 24)),
    '--timeout',
    '3600',
  ])
  mkdirSync(join(root, 'out'), { recursive: true })
  run('ffmpeg', [
    '-n',
    '-framerate',
    '24',
    '-i',
    join(frames, '%05d.png'),
    '-ss',
    String(start),
    '-i',
    join(root, 'public', 'audio', 'asia-one-zh.m4a'),
    '-map',
    '0:v',
    '-map',
    '1:a',
    '-t',
    String(end - start),
    '-c:a',
    'aac',
    '-b:a',
    '224k',
    '-vf',
    'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-colorspace',
    'bt709',
    '-color_primaries',
    'bt709',
    '-color_trc',
    'bt709',
    '-c:v',
    'libx264',
    '-crf',
    '14',
    '-movflags',
    '+faststart',
    join(root, 'out', 'asia-one-v6-zh-' + start + '-' + end + '.mp4'),
  ])
} else throw Error('Expected build, run or film')
