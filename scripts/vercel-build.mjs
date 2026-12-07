/**
 * Build untuk Vercel (Build Output API v3).
 *
 * 1. Build AdonisJS ke folder build/ dan pasang dependensi production.
 * 2. Jalankan migrasi + seeder ke Turso (jika TURSO_DATABASE_URL diisi).
 * 3. Susun .vercel/output: file public/ sebagai aset statis, dan seluruh
 *    aplikasi sebagai satu fungsi serverless yang menangani rute lainnya.
 *
 * Dijalankan oleh Vercel lewat "buildCommand" di vercel.json.
 */
import { execSync } from 'node:child_process'
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { applyEnvDefaults } from '../vercel/env_defaults.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const buildDir = join(root, 'build')
const outputDir = join(root, '.vercel', 'output')
const funcDir = join(outputDir, 'functions', 'index.func')

const run = (command, cwd = root, env = process.env) => {
  console.log(`\n> ${command}`)
  execSync(command, { cwd, env, stdio: 'inherit' })
}

// 1. Build aplikasi dan dependensi production
run('node ace build')
run('npm ci --omit=dev', buildDir)

// 2. Migrasi dan seeder (seeder hanya mengisi tabel yang masih kosong)
applyEnvDefaults()
if (process.env.TURSO_DATABASE_URL) {
  run('node ace migration:run --force', buildDir)
  run('node ace db:seed', buildDir)
} else {
  console.warn('\nTURSO_DATABASE_URL kosong: migrasi dilewati.')
}

// 3. Susun output Vercel
rmSync(outputDir, { recursive: true, force: true })

cpSync(join(buildDir, 'public'), join(outputDir, 'static'), { recursive: true })

// Paket yang tidak dipakai saat runtime di Vercel (SQLite lokal, symlink .bin)
const skipped = [
  join('node_modules', '.bin'),
  join('node_modules', 'better-sqlite3'),
  'tests',
]
cpSync(buildDir, funcDir, {
  recursive: true,
  filter: (src) => {
    const rel = relative(buildDir, src)
    return !skipped.some((s) => rel === s || rel.startsWith(s + sep))
  },
})
cpSync(join(root, 'vercel', 'handler.mjs'), join(funcDir, '___vercel_handler.mjs'))
cpSync(join(root, 'vercel', 'env_defaults.mjs'), join(funcDir, 'env_defaults.mjs'))

const nodeMajor = process.versions.node.split('.')[0]
writeFileSync(
  join(funcDir, '.vc-config.json'),
  JSON.stringify(
    {
      runtime: `nodejs${nodeMajor}.x`,
      handler: '___vercel_handler.mjs',
      launcherType: 'Nodejs',
      shouldAddHelpers: false,
      supportsResponseStreaming: true,
      maxDuration: 30,
    },
    null,
    2
  )
)

writeFileSync(
  join(outputDir, 'config.json'),
  JSON.stringify(
    {
      version: 3,
      routes: [{ handle: 'filesystem' }, { src: '/(.*)', dest: '/index' }],
    },
    null,
    2
  )
)

mkdirSync(join(funcDir, 'tmp'), { recursive: true })
console.log('\nOutput Vercel siap di .vercel/output')
