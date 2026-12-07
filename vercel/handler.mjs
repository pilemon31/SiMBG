/**
 * Fungsi serverless Vercel yang menjalankan aplikasi AdonisJS.
 *
 * File ini disalin ke akar folder hasil build (lihat scripts/vercel-build.mjs),
 * jadi APP_ROOT menunjuk ke folder yang sama. Aplikasi di-boot sekali per
 * instance fungsi, lalu setiap request diteruskan ke HTTP server Adonis.
 */
import { applyEnvDefaults } from './env_defaults.mjs'

applyEnvDefaults()

const APP_ROOT = new URL('./', import.meta.url)

const IMPORTER = (filePath) => {
  if (filePath.startsWith('./') || filePath.startsWith('../')) {
    return import(new URL(filePath, APP_ROOT).href)
  }
  return import(filePath)
}

async function boot() {
  await import('reflect-metadata')
  const { Ignitor } = await import('@adonisjs/core/ignitor')

  const app = new Ignitor(APP_ROOT, { importer: IMPORTER })
    .tap((application) => {
      application.booting(async () => {
        await import('#start/env')
      })
    })
    .createApp('web')

  await app.init()
  await app.boot()

  let handle
  await app.start(async () => {
    const server = await app.container.make('server')
    await server.boot()
    handle = server.handle.bind(server)
  })

  return handle
}

let booting

export default async function handler(req, res) {
  booting ??= boot().catch((error) => {
    booting = undefined
    throw error
  })
  const handle = await booting
  return handle(req, res)
}
