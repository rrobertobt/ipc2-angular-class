import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Guard de autenticación.
 *
 * Un guard es una función que Angular ejecuta antes de activar una ruta.
 * Si retorna true, la navegación continúa. Si retorna false (o un UrlTree),
 * Angular cancela la navegación y puede redirigir a otra ruta.
 *
 * Este guard protege las rutas que requieren estar autenticado:
 * si el usuario no tiene sesión activa, lo redirige al login.
 */
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }

  // No está autenticado: redirigir al login
  return router.createUrlTree(['/login']);
};
