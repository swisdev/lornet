/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/games',
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      { source: '/', destination: '/games', basePath: false, permanent: false },
      { source: '/index', destination: '/games', basePath: false, permanent: false },
    ]
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    }]
  },
}

export default nextConfig
