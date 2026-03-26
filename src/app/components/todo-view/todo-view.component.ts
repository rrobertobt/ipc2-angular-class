import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { TodoService } from '../../services/todo.service';
import { Todo } from '../../models/todo.model';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-todo-view',
  templateUrl: './todo-view.component.html',
  styleUrls: ['./todo-view.component.css'],
  imports: [FormsModule],
  standalone: true,
})
export class TodoViewComponent implements OnInit {
  private todoService = inject(TodoService);

  todos = signal<Todo[]>([]);
  cargando = signal<boolean>(false);

  nuevaTarea = signal<string>('');

  pendientes = computed(() => {
    return this.todos().filter((t) => !t.completada).length;
  });

  cargarTareas(): void {
    this.cargando.set(true);
    this.todoService.getTareas().subscribe({
      next: (data) => {
        this.todos.set(data);
        this.cargando.set(false);
      },
      // error
    });
  }

  agregarTarea(): void {
    if (!this.nuevaTarea().trim()) return;

    const nuevaTarea: Todo = {
      titulo: this.nuevaTarea(),
    };

    this.todoService.crearTarea(nuevaTarea).subscribe({
      next: (tareaCreada) => {
        this.nuevaTarea.set('');
        this.cargarTareas();
      },
      // error
    });
  }

  toggleCompletada(tarea: Todo): void {
    const tareaActualizada = { ...tarea, completada: !tarea.completada };
    this.todoService.actualizarTarea(tareaActualizada).subscribe({
      next: (tarea) => {
        this.cargarTareas();
      },
      // error
    });
  }

  eliminarTarea(id: number): void {
    this.todoService.eliminarTarea(id).subscribe({
      next: () => {
        this.cargarTareas();
      },
      // error
    });
  }

  onEnter(event: KeyboardEvent): void {
    if (event.key === 'Enter') this.agregarTarea();
  }

  setNuevaTarea(valor: string): void {
    this.nuevaTarea.set(valor);
  }

  ngOnInit(): void {
    // cualquier otra acción que quieras realizar al iniciar el componente
    this.cargarTareas();
  }
}
