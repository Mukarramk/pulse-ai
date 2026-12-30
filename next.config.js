const isProd = process.env.NODE_ENV === 'production'

// Content Security Policy, shipped in REPORT-ONLY mode: browsers log violations to the console but
// block nothing. After a week of clean launch traffic (including a real Razorpay checkout), rename
// the header below to 'Content-Security-Policy' to enforce it.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://checkout.razorpay.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://api.razorpay.com https://lumberjack.razorpay.com",
  "frame-src https://api.razorpay.com https://checkout.razorpay.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ')

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // These pages read posts/ at request time, so the files must ship with them.
  outputFileTracingIncludes: {
    '/topics/[topic]': ['./posts/**/*.md'],
    '/deep-dives/[slug]': ['./posts/**/*.md'],
  },
  async headers() {
    const security = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(self "https://checkout.razorpay.com" "https://api.razorpay.com")' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
    ]
    // Prevent search engines from indexing non-production preview deployments.
    if (process.env.VERCEL_ENV === 'preview') {
      security.push({ key: 'X-Robots-Tag', value: 'noindex, nofollow' })
    }
    if (isProd) {
      // Enforced now: the directives that cannot break pages (no plugins, no <base> hijack, no framing).
      security.push({ key: 'Content-Security-Policy', value: "object-src 'none'; base-uri 'self'; frame-ancestors 'none'" })
      // Still report-only: the full script/style policy, until a week of real traffic shows it is clean.
      security.push({ key: 'Content-Security-Policy-Report-Only', value: csp })
    }
    return [{ source: '/:path*', headers: security }]
  },
}

module.exports = nextConfig
