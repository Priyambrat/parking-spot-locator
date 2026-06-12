import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="search-container">
      <h2>Find Parking</h2>
      <p>Search for available parking spots near your destination.</p>
      <div class="search-content">
        <p>Search functionality coming soon...</p>
      </div>
    </div>
  `,
  styles: [`
    .search-container {
      padding: 2rem;
      max-width: 1200px;
      margin: 0 auto;
    }
    
    h2 {
      color: #1e293b;
      margin-bottom: 0.5rem;
    }
    
    p {
      color: #64748b;
      margin-bottom: 2rem;
    }
    
    .search-content {
      background: white;
      padding: 2rem;
      border-radius: 12px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      text-align: center;
    }
  `]
})
export class SearchComponent {} 