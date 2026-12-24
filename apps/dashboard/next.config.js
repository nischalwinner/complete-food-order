/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async headers() {
    // Only the guest pages may be shown inside other websites. Staff pages must not be.
    return [{ source: "/((?!r/|order/|booking/).*)", headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }] }];
  }
};

module.exports = nextConfig;
