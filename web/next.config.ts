import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Imagen mínima para Docker (se completa en la parte de Docker del plan).
  output: 'standalone',
  reactStrictMode: true,
};

export default nextConfig;
