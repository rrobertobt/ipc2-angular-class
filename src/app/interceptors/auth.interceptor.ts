import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

/**
 * Interceptor de autenticación JWT.
 *
 * Un interceptor HTTP es una función que se ejecuta automáticamente
 * en cada petición HTTP que hace la aplicación, antes de que llegue
 * al servidor. Sirve para modificar la petición o la respuesta.
 *
 * Este interceptor tiene una responsabilidad: si hay un token JWT
 * guardado, lo agrega al header "Authorization" de cada petición.
 *
 * Sin interceptor (tedioso y propenso a errores):
 *   this.http.get(url, { headers: { Authorization: `Bearer ${token}` } })
 *
 * Con interceptor (automático en cada petición):
 *   this.http.get(url)  ← el token se agrega solo
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();

  // Si no hay token, dejamos pasar la petición sin modificar
  // (por ejemplo, la petición al endpoint de login)
  if (!token) {
    return next(req);
  }

  // Clonamos la petición y le agregamos el header Authorization.
  // Las peticiones HTTP son inmutables en Angular, por eso hay que clonar.
  const authReq = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });

  return next(authReq);
};
