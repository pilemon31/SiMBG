import { createRequire } from 'node:module'
import env from '#start/env'
import app from '@adonisjs/core/services/app'
import { defineConfig } from '@adonisjs/lucid'

/**
 * Turso (libSQL) dipakai jika TURSO_DATABASE_URL diisi, misalnya di Render.
 * Driver @libsql/sqlite3 membaca token dari query string URL.
 */
// Test selalu memakai SQLite lokal, karena test suite me-rollback semua migrasi.
const tursoUrl = app.inTest ? undefined : env.get('TURSO_DATABASE_URL')
const tursoToken = env.get('TURSO_AUTH_TOKEN')
const tursoFilename =
  tursoUrl && tursoToken
    ? `${tursoUrl}${tursoUrl.includes('?') ? '&' : '?'}authToken=${encodeURIComponent(tursoToken)}`
    : tursoUrl

/**
 * @libsql/sqlite3 memakai shim fetch berbasis node-fetch yang menggantung di
 * Node 24 saat respons cukup besar (puluhan baris). Ganti dengan fetch
 * bawaan Node sebelum koneksi pertama dibuat.
 */
if (tursoUrl) {
  const shim = createRequire(import.meta.url)('@libsql/isomorphic-fetch')
  Object.assign(shim, {
    fetch: globalThis.fetch,
    Request: globalThis.Request,
    Headers: globalThis.Headers,
  })
}

const dbConfig = defineConfig({
  /**
   * Default connection used for all queries.
   */
  connection: tursoUrl ? 'libsql' : 'sqlite',

  /**
   * Pretty-print SQL debug output in development logs.
   */
  prettyPrintDebugQueries: true,

  connections: {
    /**
     * SQLite connection (default).
     */
    sqlite: {
      client: 'better-sqlite3',
      connection: {
        filename: app.tmpPath(env.get('DB_FILE', 'db.sqlite3')),
      },
      useNullAsDefault: true,
      migrations: {
        naturalSort: true,
        paths: ['database/migrations'],
      },
      /**
       * Model ditulis manual di app/models, jadi tidak perlu schema otomatis.
       */
      schemaGeneration: { enabled: false },
      /**
       * Emit SQL queries to the logger in development.
       */
      debug: app.inDev,
    },

    /**
     * PostgreSQL connection.
     * Install package to switch: npm install pg
     */
    // pg: {
    //   client: 'pg',
    //   connection: {
    //     host: env.get('DB_HOST'),
    //     port: env.get('DB_PORT'),
    //     user: env.get('DB_USER'),
    //     password: env.get('DB_PASSWORD'),
    //     database: env.get('DB_DATABASE'),
    //   },
    //   migrations: {
    //     naturalSort: true,
    //     paths: ['database/migrations'],
    //   },
    //   debug: app.inDev,
    // },

    /**
     * MySQL / MariaDB connection.
     * Install package to switch: npm install mysql2
     */
    // mysql: {
    //   client: 'mysql2',
    //   connection: {
    //     host: env.get('DB_HOST'),
    //     port: env.get('DB_PORT'),
    //     user: env.get('DB_USER'),
    //     password: env.get('DB_PASSWORD'),
    //     database: env.get('DB_DATABASE'),
    //   },
    //   migrations: {
    //     naturalSort: true,
    //     paths: ['database/migrations'],
    //   },
    //   debug: app.inDev,
    // },

    /**
     * Microsoft SQL Server connection.
     * Install package to switch: npm install tedious
     */
    // mssql: {
    //   client: 'mssql',
    //   connection: {
    //     server: env.get('DB_HOST'),
    //     port: env.get('DB_PORT'),
    //     user: env.get('DB_USER'),
    //     password: env.get('DB_PASSWORD'),
    //     database: env.get('DB_DATABASE'),
    //   },
    //   migrations: {
    //     naturalSort: true,
    //     paths: ['database/migrations'],
    //   },
    //   debug: app.inDev,
    // },

    /**
     * libSQL (Turso) connection, aktif jika TURSO_DATABASE_URL diisi.
     */
    libsql: {
      client: 'libsql',
      connection: {
        filename: tursoFilename ?? '',
      },
      useNullAsDefault: true,
      migrations: {
        naturalSort: true,
        paths: ['database/migrations'],
      },
      schemaGeneration: { enabled: false },
      debug: app.inDev,
    },
  },
})

export default dbConfig
