import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './interceptors/auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Registramos el interceptor JWT aquí, a nivel de aplicación.
    // withInterceptors() acepta un array de HttpInterceptorFn.
    provideHttpClient(withInterceptors([authInterceptor])),
  ],
};
