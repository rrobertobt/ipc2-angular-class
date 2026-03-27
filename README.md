# Documentación — Autenticación JWT en Angular

## Índice
1. [Resumen de cambios](#1-resumen-de-cambios)
2. [Estructura nueva](#2-estructura-nueva)
3. [Modelos](#3-modelos)
4. [AuthService — gestión del token](#4-authservice--gestión-del-token)
5. [AuthInterceptor — el corazón de la integración JWT](#5-authinterceptor--el-corazón-de-la-integración-jwt)
6. [AuthGuard — protección de rutas](#6-authguard--protección-de-rutas)
7. [LoginComponent](#7-logincomponent)
8. [Rutas y configuración global](#8-rutas-y-configuración-global)
9. [Cambios en componentes existentes](#9-cambios-en-componentes-existentes)
10. [Flujo completo de autenticación](#10-flujo-completo-de-autenticación)

---

## 1. Resumen de cambios

| Archivo | Cambio |
|---------|--------|
| `models/auth.model.ts` | Nuevo: interfaces `LoginRequest` y `LoginResponse` |
| `services/auth.service.ts` | Nuevo: gestión del token JWT |
| `interceptors/auth.interceptor.ts` | Nuevo: inyecta el token en cada petición HTTP |
| `guards/auth.guard.ts` | Nuevo: protege rutas que requieren sesión |
| `components/login/` | Nuevo componente de inicio de sesión |
| `app.routes.ts` | Rutas con lazy loading y guard |
| `app.config.ts` | Interceptor registrado globalmente |
| `app.html` | Cambiado a `<router-outlet>` |
| `app.ts` | Eliminado import de `TodoViewComponent` |
| `models/todo.model.ts` | Agregado campo `usuarioId` |
| `services/todo.service.ts` | URL actualizada a `/api/tareas` |
| `todo-view.component.ts` | Agrega manejo de errores y logout |
| `todo-view.component.html` | Estados: cargando, vacío, error |

---

## 2. Estructura nueva

```
src/app/
├── components/
│   ├── login/
│   │   ├── login.component.ts
│   │   └── login.component.html
│   └── todo-view/
│       ├── todo-view.component.ts   ← actualizado
│       └── todo-view.component.html ← actualizado
├── guards/
│   └── auth.guard.ts                ← nuevo
├── interceptors/
│   └── auth.interceptor.ts          ← nuevo
├── models/
│   ├── auth.model.ts                ← nuevo
│   └── todo.model.ts                ← actualizado
├── services/
│   ├── auth.service.ts              ← nuevo
│   └── todo.service.ts              ← actualizado
├── app.config.ts                    ← actualizado
├── app.routes.ts                    ← actualizado
├── app.html                         ← actualizado
└── app.ts                           ← actualizado
```

---

## 3. Modelos

```typescript
// models/auth.model.ts

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;   // el JWT que devuelve el backend
}
```

Y en `todo.model.ts` se agregó `usuarioId` para reflejar el campo que ahora devuelve el backend:

```typescript
export interface Todo {
  id?: number;
  usuarioId?: number;   // ← nuevo
  titulo: string;
  completada?: boolean;
}
```

---

## 4. AuthService — gestión del token

`AuthService` centraliza todo lo relacionado con la sesión del usuario:

```typescript
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  // Signal reactivo: true si hay sesión activa.
  // Se inicializa comprobando si ya hay un token guardado.
  isAuthenticated = signal<boolean>(!!this.getToken());

  login(credentials: LoginRequest) {
    return this.http.post<LoginResponse>('/api/auth/login', credentials).pipe(
      tap((res) => {
        localStorage.setItem('auth_token', res.token); // guardar en localStorage
        this.isAuthenticated.set(true);
      }),
    );
  }

  logout() {
    localStorage.removeItem('auth_token');
    this.isAuthenticated.set(false);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem('auth_token');
  }
}
```

**¿Por qué `localStorage`?**

`localStorage` persiste entre recargas de página (a diferencia de variables en memoria). Cuando el usuario recarga la app, `getToken()` aún devuelve el token y la sesión sigue activa. Si cerraran el navegador completamente y lo reabrieran, el token sigue ahí hasta que expire o el usuario haga logout.

**¿Por qué un `signal` para `isAuthenticated`?**

En lugar de verificar `localStorage` en cada componente, cualquier parte de la app puede leer `authService.isAuthenticated()` y reaccionar automáticamente cuando cambia (por ejemplo, para mostrar/ocultar elementos de la UI).

---

## 5. AuthInterceptor — el corazón de la integración JWT

Esta es la pieza más importante de la integración. El interceptor resuelve el problema de tener que agregar el token manualmente en cada llamada HTTP.

### El problema sin interceptor

```typescript
// Sin interceptor: tedioso y propenso a olvidarlo en alguna llamada
getTareas() {
  const token = localStorage.getItem('auth_token');
  return this.http.get<Todo[]>(this.apiUrl, {
    headers: { Authorization: `Bearer ${token}` }
  });
}

crearTarea(tarea: Todo) {
  const token = localStorage.getItem('auth_token');
  return this.http.post<Todo>(this.apiUrl, tarea, {
    headers: { Authorization: `Bearer ${token}` }
  });
}
// ... y así en cada método
```

### La solución con interceptor

```typescript
// interceptors/auth.interceptor.ts
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();

  // Si no hay token, dejar pasar la petición tal cual
  // (esto aplica al propio endpoint de login)
  if (!token) {
    return next(req);
  }

  // Clonar la petición y agregar el header Authorization
  const authReq = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });

  // Continuar con la petición modificada
  return next(authReq);
};
```

**¿Por qué se clona la petición?**

Los objetos `HttpRequest` en Angular son **inmutables** por diseño. No se puede modificar una petición directamente; hay que crear una copia con los cambios. `req.clone({ setHeaders: {...} })` crea esa copia sin alterar el original.

**¿Cómo funciona internamente?**

```
Llamada original:
  GET /api/tareas
  (sin headers de auth)
         │
         ▼
   authInterceptor
         │
         │ ¿Hay token? Sí
         │ req.clone({ Authorization: "Bearer eyJ..." })
         │
         ▼
  Petición modificada:
  GET /api/tareas
  Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...
         │
         ▼
     Servidor Java
     (AuthFilter verifica el token)
```

**¿Aplica a todas las peticiones?**

Sí, incluyendo la petición de login. Pero en ese caso `getToken()` retorna `null` (porque aún no hay token) y el interceptor deja pasar la petición sin modificar. Así no hay problema.

### Registro en app.config.ts

Para que Angular lo ejecute en cada petición, se registra en la configuración global de la app:

```typescript
// app.config.ts
export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    // withInterceptors recibe un array de funciones interceptoras
    provideHttpClient(withInterceptors([authInterceptor])),
  ],
};
```

El orden importa si hubiera múltiples interceptores: se ejecutan en el orden del array para las peticiones salientes, y en orden inverso para las respuestas entrantes.

---

## 6. AuthGuard — protección de rutas

El guard evita que usuarios no autenticados accedan a rutas protegidas.

```typescript
// guards/auth.guard.ts
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true; // dejar pasar
  }

  // No autenticado: redirigir al login
  return router.createUrlTree(['/login']);
};
```

Se aplica en la definición de la ruta:

```typescript
// app.routes.ts
{
  path: '',
  loadComponent: () => import('./components/todo-view/todo-view.component')
    .then(m => m.TodoViewComponent),
  canActivate: [authGuard],  // ← el guard protege esta ruta
}
```

**`CanActivateFn`** es el tipo funcional moderno de los guards en Angular (a partir de v15). Devuelve `true | false | UrlTree`. Un `UrlTree` redirige al usuario a otra ruta.

---

## 7. LoginComponent

El componente de login es sencillo: dos inputs, un botón y manejo de errores.

```typescript
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  username = signal('');
  password = signal('');
  cargando = signal(false);
  error = signal('');

  login() {
    this.cargando.set(true);
    this.error.set('');

    this.authService.login({ username: this.username(), password: this.password() }).subscribe({
      next: () => {
        this.router.navigate(['/']); // redirige a la lista de tareas
      },
      error: (err) => {
        this.cargando.set(false);
        if (err.status === 401) {
          this.error.set('Usuario o contraseña incorrectos.');
        } else {
          this.error.set('Error al conectar con el servidor.');
        }
      },
    });
  }
}
```

El código de estado HTTP `401 Unauthorized` indica credenciales incorrectas. Cualquier otro error (500, timeout, red caída) muestra un mensaje genérico.

---

## 8. Rutas y configuración global

```typescript
// app.routes.ts
export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./components/todo-view/...').then(m => m.TodoViewComponent),
    canActivate: [authGuard],  // protegida: requiere estar autenticado
  },
  {
    path: 'login',
    loadComponent: () => import('./components/login/...').then(m => m.LoginComponent),
    // sin guard: pública
  },
  {
    path: '**',
    redirectTo: '',  // cualquier ruta desconocida va a la raíz
  },
];
```

Se usa **lazy loading** (`loadComponent` con `import()`) para que Angular solo descargue el código del componente cuando el usuario navega a esa ruta, en lugar de incluirlo todo en el bundle inicial.

---

## 9. Cambios en componentes existentes

### TodoViewComponent

Se agregaron tres cosas:

1. **Signal `error`** para mostrar mensajes de error al usuario
2. **Manejo del `error` en cada operación** (`cargarTareas`, `agregarTarea`, etc.)
3. **Botón de logout** que llama a `authService.logout()`

```typescript
error = signal<string>('');

cargarTareas(): void {
  this.cargando.set(true);
  this.error.set('');
  this.todoService.getTareas().subscribe({
    next: (data) => { ... },
    error: () => {
      this.error.set('No se pudieron cargar las tareas.');
      this.cargando.set(false);
    },
  });
}
```

El template ahora muestra tres estados adicionales:
- **Mensaje de error** con botón "Reintentar"
- **Estado vacío** cuando no hay tareas
- **Estado de carga** con texto "Cargando..."

### TodoService

Solo se actualizó la URL del endpoint, de `/tareas` a `/api/tareas`:

```typescript
// Antes:
private readonly apiUrl = 'http://localhost:8080/ejemploservlets_war_exploded/tareas'

// Después:
private readonly apiUrl = 'http://localhost:8080/ejemploservlets_war_exploded/api/tareas'
```

Esto es necesario porque el backend movió los endpoints de tareas bajo `/api/*` para que queden protegidos por el `AuthFilter`.

---

## 10. Flujo completo de autenticación

```
Usuario abre la app en "/"
        │
        ▼
   Router evalúa la ruta
        │
        ▼
   authGuard
        │
        ├─ ¿isAuthenticated()? No ──► redirige a /login
        │
        └─ ¿isAuthenticated()? Sí ──► activa TodoViewComponent
                                              │
                                              ▼
                                     ngOnInit → cargarTareas()
                                              │
                                              ▼
                                     TodoService.getTareas()
                                     this.http.get('/api/tareas')
                                              │
                                              ▼
                                     authInterceptor
                                     agrega header:
                                     Authorization: Bearer eyJ...
                                              │
                                              ▼
                                     Backend Java:
                                     AuthFilter verifica token
                                     → username = "admin"
                                     → TareaController devuelve
                                       solo las tareas de "admin"


──────────────────────────────────────────────────────────────

Usuario en /login envía credenciales
        │
        ▼
   AuthService.login()
   POST /api/auth/login  (sin token, interceptor lo deja pasar)
        │
        ▼
   Backend valida hash SHA-256
   devuelve { token: "eyJ..." }
        │
        ▼
   tap() guarda en localStorage
   isAuthenticated.set(true)
        │
        ▼
   router.navigate(['/'])
        │
        ▼
   authGuard: isAuthenticated() = true ──► TodoViewComponent
```
