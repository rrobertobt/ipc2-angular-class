import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  username = signal('');
  password = signal('');
  cargando = signal(false);
  error = signal('');

  login() {
    if (!this.username().trim() || !this.password().trim()) return;

    this.cargando.set(true);
    this.error.set('');

    this.authService.login({ username: this.username(), password: this.password() }).subscribe({
      next: () => {
        this.router.navigate(['/']);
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

  onEnter(event: KeyboardEvent) {
    if (event.key === 'Enter') this.login();
  }
}
