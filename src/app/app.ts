import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TodoViewComponent } from './components/todo-view/todo-view.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, TodoViewComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('servlets-class-frontend');
}
