/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // three.js ships ESM; transpile R3F ecosystem packages for safety.
  transpilePackages: ['three'],
};

export default nextConfig;
