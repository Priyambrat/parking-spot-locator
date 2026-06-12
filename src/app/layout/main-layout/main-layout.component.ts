import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  templateUrl: './main-layout.component.html',
  styleUrls: ['./main-layout.component.scss'],
  imports: [CommonModule, RouterModule, ButtonModule],
})
export class MainLayoutComponent {
  constructor(private router: Router) {}

  logout() {
    localStorage.removeItem('token'); // or call AuthService.logout()
    this.router.navigate(['/auth/login']);
  }
}
