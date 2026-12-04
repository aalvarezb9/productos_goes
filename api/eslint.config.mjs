// @ts-check
import eslint from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['eslint.config.mjs'],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  eslintPluginPrettierRecommended,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
      sourceType: 'commonjs',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-unsafe-argument': 'error',
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        { allowExpressions: true, allowTypedFunctionExpressions: true },
      ],
      "prettier/prettier": ["error", { endOfLine: "auto" }],
    },
  },
  {
    // Mapeo entidad -> DTO: solo con plainToInstance y decoradores en el DTO.
    // La carga (src/load) queda fuera: sus .map construyen valores de inserción
    // y el resumen, no convierten entidades en DTOs de salida.
    files: ['src/**/*.service.ts'],
    ignores: ['src/load/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'FunctionDeclaration[id.name=/^to[A-Za-z0-9]*(Dto|Response)$/]',
          message:
            'No uses funciones de mapeo manuales (toXxxDto) en los servicios: usa plainToInstance(Dto, entidad, TO_DTO_OPTIONS) con @Expose()/@Transform() en el DTO.',
        },
        {
          selector:
            'VariableDeclarator[id.name=/^to[A-Za-z0-9]*(Dto|Response)$/]',
          message:
            'No uses funciones de mapeo manuales (toXxxDto) en los servicios: usa plainToInstance(Dto, entidad, TO_DTO_OPTIONS) con @Expose()/@Transform() en el DTO.',
        },
        {
          selector:
            "CallExpression[callee.property.name='map'] > ArrowFunctionExpression[body.type='ObjectExpression']",
          message:
            'No conviertas entidades a DTO con .map(x => ({ ... })) en un servicio: usa plainToInstance(Dto, entidades, TO_DTO_OPTIONS) con @Expose()/@Transform() en el DTO.',
        },
      ],
    },
  },
);
