import { Component } from '@angular/core';
import { ToastModule } from 'primeng/toast';
import { RouterModule } from '@angular/router';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  imports: [ToastModule, RouterModule],
  providers: [
    MessageService // ✅ register it here
  ]
})
export class AppComponent {
  title = 'parking-spot-locator';
}
