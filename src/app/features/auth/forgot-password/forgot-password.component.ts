import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MessageService } from 'primeng/api';
import { AuthService } from '../../../core/services/auth.service';
import { ToastModule } from 'primeng/toast';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  standalone: true,
  styleUrls: ['./forgot-password.component.css'],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    CardModule,
    InputTextModule,
    ButtonModule,
    MessageModule,
    ToastModule,
    RouterModule,
    ProgressSpinnerModule
  ]
})
export class ForgotPasswordComponent {
  forgotPasswordForm!: FormGroup;
  isLoading = false;
  emailSent = false;
  
  constructor(
    private fb: FormBuilder, 
    private auth: AuthService, 
    private router: Router, 
    private messageService: MessageService
  ) {
    this.forgotPasswordForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
    });
  }
  
  get email() {
    return this.forgotPasswordForm.get('email');
  }

  onSubmit() {
    if (this.forgotPasswordForm.valid) {
      this.isLoading = true;
      const { email } = this.forgotPasswordForm.value;
      
      this.auth.forgotPassword(email!).subscribe({
        next: () => {
          this.isLoading = false;
          this.emailSent = true;
          this.messageService.add({ 
            severity: 'success', 
            summary: 'Email Sent', 
            detail: 'Password reset instructions have been sent to your email.' 
          });
        },
        error: (error) => {
          this.isLoading = false;
          console.error('Forgot password error:', error);
          this.messageService.add({ 
            severity: 'error', 
            summary: 'Error', 
            detail: error.error?.message || 'Failed to send reset email. Please try again.' 
          });
        }
      });
    }
  }

  goToLogin() {
    this.router.navigate(['/auth/login']);
  }
} 