import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import tseslint from 'typescript-eslint';

export default defineConfig([
  ...nextVitals,
  ...tseslint.configs.recommendedTypeChecked,
  eslintPluginPrettierRecommended,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // Las mismas reglas de tipado que el backend: sin `any` y con tipos de retorno.
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-unsafe-argument': 'error',
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        { allowExpressions: true, allowTypedFunctionExpressions: true },
      ],
      'prettier/prettier': ['error', { endOfLine: 'auto' }],
    },
  },
  {
    // Toda petición pasa por el cliente HTTP único (`src/api/client.ts`): es lo
    // que alimenta el indicador de carga y el toast de error. Y ningún aviso va
    // en un `alert`: todo mensaje sale en un toast. Las pruebas pueden llamar a
    // `fetch` para comprobar su propia simulación.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/api/client.ts', 'src/**/*.spec.{ts,tsx}', 'src/testing/**'],
    rules: {
      'no-restricted-globals': [
        'error',
        {
          name: 'fetch',
          message:
            'Usa el cliente HTTP de src/api/client.ts: así la petición muestra el indicador de carga y los errores salen en un toast.',
        },
        {
          name: 'alert',
          message:
            'Usa notify de src/notifications: todo mensaje sale en un toast.',
        },
      ],
      'no-restricted-properties': [
        'error',
        ...['window', 'globalThis', 'self'].flatMap((object) => [
          {
            object,
            property: 'fetch',
            message:
              'Usa el cliente HTTP de src/api/client.ts: así la petición muestra el indicador de carga y los errores salen en un toast.',
          },
          {
            object,
            property: 'alert',
            message:
              'Usa notify de src/notifications: todo mensaje sale en un toast.',
          },
        ]),
      ],
    },
  },
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'coverage/**',
    'next-env.d.ts',
    'eslint.config.mjs',
  ]),
]);
