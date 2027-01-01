import { loadEnv, defineConfig } from '@medusajs/framework/utils'
import { join } from 'node:path'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

const testFiles = process.env.TESTHEALER_API_TEST === '1' ? process.env.TESTHEALER_API_FILES_DIRECTORY : undefined

module.exports = defineConfig({
  admin: {
    disable: process.env.TESTHEALER_API_TEST === '1',
  },
  ...(testFiles && {
    modules: [{
      resolve: '@medusajs/medusa/file',
      options: {
        providers: [{
          resolve: '@medusajs/medusa/file-local',
          id: 'local',
          options: {
            upload_dir: join(testFiles, 'public'),
            private_upload_dir: join(testFiles, 'private'),
          },
        }],
      },
    }],
  }),
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
    }
  }
})
