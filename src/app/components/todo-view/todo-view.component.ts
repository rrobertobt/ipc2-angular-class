import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { TodoService } from '../../services/todo.service';
import { Todo } from '../../models/todo.model';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-todo-view',
  templateUrl: './todo-view.component.html',
  styleUrls: ['./todo-view.component.css'],
  imports: [FormsModule],
  standalone: true,
})
export class TodoViewComponent implements OnInit {
  private todoService = inject(TodoService);
  private authService = inject(AuthService);

  todos = signal<Todo[]>([]);
  cargando = signal<boolean>(false);
  error = signal<string>('');
  nuevaTarea = signal<string>('');

  pendientes = computed(() => {
    return this.todos().filter((t) => !t.completada).length;
  });

  cargarTareas(): void {
    this.cargando.set(true);
    this.error.set('');
    this.todoService.getTareas().subscribe({
      next: (data) => {
        this.todos.set(data);
        this.cargando.set(false);
      },
      error: () => {
        this.error.set('No se pudieron cargar las tareas.');
        this.cargando.set(false);
      },
    });
  }

  agregarTarea(): void {
    if (!this.nuevaTarea().trim()) return;

    const nuevaTarea: Todo = { titulo: this.nuevaTarea() };

    this.todoService.crearTarea(nuevaTarea).subscribe({
      next: () => {
        this.nuevaTarea.set('');
        this.cargarTareas();
      },
      error: () => {
        this.error.set('No se pudo crear la tarea.');
      },
    });
  }

  toggleCompletada(tarea: Todo): void {
    const tareaActualizada = { ...tarea, completada: !tarea.completada };
    this.todoService.actualizarTarea(tareaActualizada).subscribe({
      next: () => this.cargarTareas(),
      error: () => this.error.set('No se pudo actualizar la tarea.'),
    });
  }

  eliminarTarea(id: number): void {
    this.todoService.eliminarTarea(id).subscribe({
      next: () => this.cargarTareas(),
      error: () => this.error.set('No se pudo eliminar la tarea.'),
    });
  }

  onEnter(event: KeyboardEvent): void {
    if (event.key === 'Enter') this.agregarTarea();
  }

  setNuevaTarea(valor: string): void {
    this.nuevaTarea.set(valor);
  }

  logout(): void {
    this.authService.logout();
  }

  ngOnInit(): void {
    this.cargarTareas();
  }
}
