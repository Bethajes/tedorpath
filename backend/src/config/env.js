import 'dotenv/config'

/**
 * Central place for reading environment variables.
 *
 * The process should fail fast on a missing DATABASE_URL rather than throwing
 * a confusing driver error on the first request.
 */

function requireEnv(name) {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }
  return value
}

export const env = {
  get nodeEnv() {
    return process.env.NODE_ENV ?? 'development'
  },
  get isProduction() {
    return this.nodeEnv === 'production'
  },
  get port() {
    const raw = process.env.PORT
    if (!raw) return 4000
    const parsed = Number.parseInt(raw, 10)
    if (Number.isNaN(parsed)) {
      throw new Error(`PORT must be a number, received "${raw}"`)
    }
    return parsed
  },
  get databaseUrl() {
    return requireEnv('DATABASE_URL')
  },
  /** Allowed browser origins. An empty list means "no cross-origin access". */
  get corsOrigins() {
    return (process.env.CORS_ORIGINS ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
  },
  /**
   * How long a newly issued sign-in session stays valid.
   *
   * Sessions are opaque random tokens stored hashed, so there is no signing
   * secret to keep and nothing to rotate here: revocation is a database write
   * and expiry is a timestamp on the row.
   */
  get sessionTtlDays() {
    const raw = process.env.SESSION_TTL_DAYS
    if (!raw) return 30
    const parsed = Number.parseInt(raw, 10)
    if (Number.isNaN(parsed) || parsed <= 0) {
      throw new Error('SESSION_TTL_DAYS must be a positive whole number of days')
    }
    return parsed
  },
  /**
   * Google sign-in (OAuth 2.0 / OpenID Connect).
   *
   * Both belong in the backend environment and nowhere else: everything named
   * `VITE_*` is inlined into the browser bundle. Leaving `googleClientId` empty
   * simply switches the provider off — the sign-in buttons stay in the UI and
   * the endpoint answers with a clear "not configured" rather than pretending.
   */
  get googleClientId() {
    return process.env.GOOGLE_CLIENT_ID?.trim() ?? ''
  },
  /**
   * Whether to *offer* Google sign-in.
   *
   * Requires a client id, and can be switched off explicitly with
   * `GOOGLE_AUTH_ENABLED=false` while the OAuth client is still being set up.
   * That matters: the sign-in page only shows a provider the server says it can
   * handle, so a half-configured integration disappears from the UI instead of
   * sending visitors to a Google error page.
   */
  get googleAuthEnabled() {
    const flag = process.env.GOOGLE_AUTH_ENABLED?.trim().toLowerCase()
    if (flag === 'false' || flag === '0' || flag === 'off' || flag === 'no') return false
    return Boolean(this.googleClientId)
  },
  /**
   * Optional. PKCE means a public client does not need a secret, but a
   * confidential "Web application" client is issued one and Google will refuse
   * the token exchange without it.
   */
  get googleClientSecret() {
    return process.env.GOOGLE_CLIENT_SECRET?.trim() ?? ''
  },
  /**
   * Optional. Defaults to this server's own origin + /api/auth/google/callback.
   * Set it when the API sits behind a proxy, where the request's host is not
   * the address the browser will come back to. It has to match a redirect URI
   * registered in the Google Cloud console exactly.
   */
  get googleRedirectUri() {
    return process.env.GOOGLE_REDIRECT_URI?.trim() ?? ''
  },
  /**
   * Where the browser goes once sign-in finishes.
   *
   * Google sends the callback to this server, but the visitor has to end up back
   * on the website, so the redirect target has to be the app's public origin.
   * Set it when the API is on a different host from the frontend; otherwise the
   * first entry of CORS_ORIGINS is used, which is the frontend in practice.
   */
  get frontendUrl() {
    return process.env.FRONTEND_URL?.trim().replace(/\/+$/, '') ?? ''
  },
  /**
   * Where uploaded profile photos are written and served from.
   *
   * Defaults to `uploads/` beside the backend so a fresh clone works with no
   * configuration at all. The directory is served as read-only static content
   * and is created on demand.
   *
   * Local disk suits one copy of the app. To run several, or on a host without
   * a disk, set S3_BUCKET and files go to object storage instead.
   */
  get uploadDir() {
    return process.env.UPLOAD_DIR?.trim() || 'uploads'
  },
  /** Private tutor documents. Must never be inside a served directory. */
  get privateUploadDir() {
    return process.env.PRIVATE_UPLOAD_DIR?.trim() || 'private-uploads'
  },
  /** S3-compatible bucket for uploads. Unset means the folders above. */
  get s3Bucket() {
    return process.env.S3_BUCKET?.trim() ?? ''
  },
  get s3Endpoint() {
    return requireEnv('AWS_ENDPOINT_URL_S3').replace(/\/+$/, '')
  },
  get s3Credentials() {
    return {
      accessKeyId: requireEnv('AWS_ACCESS_KEY_ID'),
      secretAccessKey: requireEnv('AWS_SECRET_ACCESS_KEY'),
      region: process.env.AWS_REGION?.trim() || 'us-east-1',
    }
  },
  /** Built frontend to serve. Unset means the API runs on its own. */
  get frontendDist() {
    return process.env.FRONTEND_DIST?.trim() ?? ''
  },
  /** Canonical public origin: canonical links, sitemap, emails, callbacks. */
  get siteUrl() {
    return this.frontendUrl || this.corsOrigins[0]?.replace(/\/+$/, '') || `http://localhost:${this.port}`
  },
  /** Reverse proxies in front of this process, for the real client address. */
  get trustProxy() {
    const hops = Number.parseInt(process.env.TRUST_PROXY ?? '0', 10)
    return Number.isInteger(hops) && hops > 0 ? hops : false
  },
  get smtpUrl() {
    return process.env.SMTP_URL?.trim() ?? ''
  },
  get mailFrom() {
    return process.env.MAIL_FROM?.trim() ?? ''
  },
  get telegramBotToken() {
    return process.env.TELEGRAM_BOT_TOKEN?.trim() ?? ''
  },
  get telegramAdminChatId() {
    return process.env.TELEGRAM_ADMIN_CHAT_ID?.trim() ?? ''
  },
  get chapaSecretKey() {
    return process.env.CHAPA_SECRET_KEY?.trim() ?? ''
  },
  /** Separate secret set in the Chapa dashboard; falls back to the API key. */
  get chapaWebhookSecret() {
    return process.env.CHAPA_WEBHOOK_SECRET?.trim() || this.chapaSecretKey
  },
  /** Search engine ownership tokens. */
  get googleSiteVerification() {
    return process.env.GOOGLE_SITE_VERIFICATION?.trim() ?? ''
  },
  get bingSiteVerification() {
    return process.env.BING_SITE_VERIFICATION?.trim() ?? ''
  },
  /** Fails a misconfigured production start loudly instead of limping on. */
  assertProductionReady() {
    if (!this.isProduction) return
    if (!this.frontendUrl.startsWith('https://')) {
      throw new Error('FRONTEND_URL must be set to the public https:// address in production.')
    }
  },
}
