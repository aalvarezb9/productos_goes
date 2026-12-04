'use client';

import type { JSX } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import { z } from 'zod';
import { login } from '@/api/auth';
import { ApiError } from '@/api/errors';
import { useAuth } from '@/hooks/useAuth';
import { notify } from '@/notifications/notification-store';

const loginSchema = z.object({
  username: z.string().trim().min(1, 'El usuario es obligatorio'),
  // La contraseña se envía tal cual: puede llevar espacios a propósito.
  password: z.string().min(1, 'La contraseña es obligatoria'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

/**
 * Formulario de acceso. Con un campo vacío no envía la petición y marca cada
 * campo junto a él, además del toast resumen. Los errores de la API (usuario
 * inexistente, contraseña incorrecta, red) ya salen en un toast desde el
 * cliente HTTP, así que aquí solo se evita que escapen como errores sin
 * capturar. Quien navega tras iniciar sesión es el guard de `/login`.
 */
export function LoginForm(): JSX.Element {
  const { signIn } = useAuth();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  });

  const onValid = async ({
    username,
    password,
  }: LoginFormValues): Promise<void> => {
    try {
      const { accessToken } = await login({ username, password });
      signIn({ token: accessToken, username });
    } catch (error) {
      // El cliente ya mostró el toast de un error de la API; cualquier otro es inesperado.
      if (!(error instanceof ApiError)) {
        throw error;
      }
    }
  };

  const onInvalid = (): void => {
    notify.error('Revisa los campos marcados');
  };

  return (
    <Form
      noValidate
      onSubmit={(event) => void handleSubmit(onValid, onInvalid)(event)}
    >
      <Form.Group className="mb-3" controlId="login-username">
        <Form.Label>Usuario</Form.Label>
        <Form.Control
          type="text"
          autoComplete="username"
          isInvalid={!!errors.username}
          aria-invalid={errors.username ? true : undefined}
          aria-describedby={
            errors.username ? 'login-username-error' : undefined
          }
          {...register('username')}
        />
        {errors.username && (
          <Form.Control.Feedback type="invalid" id="login-username-error">
            {errors.username.message}
          </Form.Control.Feedback>
        )}
      </Form.Group>

      <Form.Group className="mb-4" controlId="login-password">
        <Form.Label>Contraseña</Form.Label>
        <Form.Control
          type="password"
          autoComplete="current-password"
          isInvalid={!!errors.password}
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={
            errors.password ? 'login-password-error' : undefined
          }
          {...register('password')}
        />
        {errors.password && (
          <Form.Control.Feedback type="invalid" id="login-password-error">
            {errors.password.message}
          </Form.Control.Feedback>
        )}
      </Form.Group>

      <Button type="submit" className="w-100">
        Iniciar sesión
      </Button>
    </Form>
  );
}
