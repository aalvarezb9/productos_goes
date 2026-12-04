import nextJest from 'next/jest.js';

// next/jest compila TypeScript y JSX con el mismo SWC que usa Next, y se encarga
// de los archivos de estilos e imágenes, que en las pruebas no se cargan.
const createJestConfig = nextJest({ dir: './' });

/** @type {import('jest').Config} */
const config = {
  testEnvironment: '<rootDir>/jest.environment.mjs',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testMatch: ['<rootDir>/src/**/*.spec.{ts,tsx}'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.spec.{ts,tsx}',
    '!src/testing/**',
  ],
  coverageDirectory: 'coverage',
};

export default createJestConfig(config);
