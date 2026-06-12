import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';

@Component({
  selector: 'app-analytics',
  template: `
    <div class="container">
      <p-card header="Analytics & Reports">
        <p>Analytics and reports component will be implemented here.</p>
      </p-card>
    </div>
  `,
  standalone: true,
  imports: [CommonModule, CardModule]
})
export class AnalyticsComponent {} 