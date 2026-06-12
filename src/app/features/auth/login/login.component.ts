import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MessageService } from 'primeng/api';
import { AuthService } from '../../../core/services/auth.service';
import { ToastModule } from 'primeng/toast';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { CheckboxModule } from 'primeng/checkbox';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  standalone: true,
  styleUrls: ['./login.component.css'],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    CardModule,
    InputTextModule,
    PasswordModule,
    ButtonModule,
    MessageModule,
    ToastModule,
    RouterModule,
    ProgressSpinnerModule,
    CheckboxModule
  ]
})
export class LoginComponent {
  
  loginForm!: FormGroup;
  isLoading = false;
  
  constructor(
    private fb: FormBuilder, 
    private auth: AuthService, 
    private router: Router, 
    private messageService: MessageService
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });
  }
  
  get email() {
    return this.loginForm.get('email');
  }
  
  get password() {
    return this.loginForm.get('password');
  }

  onSubmit() {
    debugger
    if (this.loginForm.valid) {
      this.isLoading = true;
      const { email, password } = this.loginForm.value;
      
      // Call API to login
      this.auth.login({ email, password }).subscribe({
        next: (response) => {
          debugger
          // Handle successful login
          this.auth.handleAuthSuccess(response);
          
          this.isLoading = false;
          this.messageService.add({ 
            severity: 'success', 
            summary: 'Login Successful',
            detail: 'Welcome back!' 
          });
          
          // Navigate based on user type
          setTimeout(() => {
            switch (response.user.role) {
              case 'Admin':
                this.router.navigate(['/admin/dashboard']);
                break;
              case 'ParkingOwner':
                this.router.navigate(['/parking-owner/dashboard']);
                break;
              default:
                this.router.navigate(['user/dashboard']);
            }
          }, 1000);
        },
        error: (error) => {
          // Handle login error
          this.isLoading = false;
          console.error('Login error:', error);
          
          let errorMessage = 'Invalid email or password. Please try again.';
          if (error.error?.message) {
            errorMessage = error.error.message;
          }
          
          this.messageService.add({ 
            severity: 'error', 
            summary: 'Login Failed',
            detail: errorMessage
          });
        }
      });
    }
  }

  // For testing purposes - you can remove this in production
  fillTestCredentials() {
    this.loginForm.patchValue({
      email: 'john.doe@example.com',
      password: 'password123'
    });
  }

  fillParkingOwnerCredentials() {
    this.loginForm.patchValue({
      email: 'john.parking@example.com',
      password: 'password123'
    });
  }

  fillAdminCredentials() {
    this.loginForm.patchValue({
      email: 'admin@example.com',
      password: 'admin123'
    });
  }
}