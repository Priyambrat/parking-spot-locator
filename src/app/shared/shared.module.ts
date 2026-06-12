import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MenubarModule } from 'primeng/menubar';
import { ButtonModule } from 'primeng/button';
import { RouterModule } from '@angular/router';

@NgModule({
  declarations: [],  
  imports: [
    CommonModule,
    MenubarModule,
    ButtonModule,
    RouterModule
  ],
  exports: []
})
export class SharedModule { }
