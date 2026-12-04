import path from 'node:path';
import { loadEnvConfig } from '@next/env';
import type { NextConfig } from 'next';

// El .env de la raíz del repositorio es el único lugar donde viven las
// variables (API, base de datos y Front): Next lo lee desde aquí, no desde web/.
loadEnvConfig(path.resolve(process.cwd(), '..'));

const nextConfig: NextConfig = {
  // Imagen mínima para Docker (se completa en la parte de Docker del plan).
  output: 'standalone',
  reactStrictMode: true,
};

export default nextConfig;
