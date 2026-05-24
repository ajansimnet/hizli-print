/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { serverActions: { allowedOrigins: ['*'] } },
  images: { domains: ['mfiypxhsgmisnbrtlliu.supabase.co'] }
}
module.exports = nextConfig
