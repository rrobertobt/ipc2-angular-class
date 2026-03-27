import { HttpClient } from "@angular/common/http";
import { Todo } from "../models/todo.model";
import { Injectable } from "@angular/core";
import { environment } from "../../environments/environment";

@Injectable({
  providedIn: 'root'
})
export class TodoService {
  private readonly apiUrl = `${environment.apiUrl}/api/tareas`

  constructor(
    private http: HttpClient
  ) {}

  getTareas() {
    return this.http.get<Todo[]>(this.apiUrl)
  }

  getTarea(id: number) {
    return this.http.get<Todo>(`${this.apiUrl}/${id}`) // -> http://localhost:8080/.../tareas/1
  }

  crearTarea(tarea: Todo) {
    return this.http.post<Todo>(this.apiUrl, tarea)
  }

  actualizarTarea(tarea: Todo) {
    return this.http.put<Todo>(`${this.apiUrl}/${tarea.id}`, tarea)
  }

  eliminarTarea(id: number) {
    return this.http.delete(`${this.apiUrl}/${id}`)
  }
}