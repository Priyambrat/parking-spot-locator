import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { MessageService } from 'primeng/api';
import { InputTextModule } from 'primeng/inputtext';
import { CardModule } from 'primeng/card';
import { PasswordModule } from 'primeng/password';
import { MessageModule } from 'primeng/message';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { CheckboxModule } from 'primeng/checkbox';
import { DropdownModule } from 'primeng/dropdown';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-user-register',
  templateUrl: './user-register.component.html',
  standalone: true,
  styleUrls: ['./user-register.component.css'],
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
    CheckboxModule,
    DropdownModule
  ]
})
export class UserRegisterComponent {
  userForm!: FormGroup;
  isLoading = false;
  
  cities = [
    { label: 'New York', value: 'new-york' },
    { label: 'Los Angeles', value: 'los-angeles' },
    { label: 'Chicago', value: 'chicago' },
    { label: 'Houston', value: 'houston' },
    { label: 'Phoenix', value: 'phoenix' },
    { label: 'Philadelphia', value: 'philadelphia' },
    { label: 'San Antonio', value: 'san-antonio' },
    { label: 'San Diego', value: 'san-diego' },
    { label: 'Dallas', value: 'dallas' },
    { label: 'San Jose', value: 'san-jose' }
  ];

  constructor(
    private fb: FormBuilder, 
    private auth: AuthService, 
    private router: Router, 
    private messageService: MessageService
  ) {
    this.userForm = this.fb.group({
      // Personal Information
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9+\-\s()]+$/)]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
      
      // IMPORTANT: Add role field for unified registration
      role: ['user'], // This will be set automatically

      // Location Information
      city: ['', Validators.required],
      address: ['', [Validators.required, Validators.minLength(10)]],
      
      // Terms and Conditions
      acceptTerms: [false, [Validators.requiredTrue]],
      acceptPrivacy: [false, [Validators.requiredTrue]]
    }, { validators: this.passwordMatchValidator });
  }

  get firstName() { return this.userForm.get('firstName'); }
  get lastName() { return this.userForm.get('lastName'); }
  get email() { return this.userForm.get('email'); }
  get phone() { return this.userForm.get('phone'); }
  get password() { return this.userForm.get('password'); }
  get confirmPassword() { return this.userForm.get('confirmPassword'); }
  get city() { return this.userForm.get('city'); }
  get address() { return this.userForm.get('address'); }
  get acceptTerms() { return this.userForm.get('acceptTerms'); }
  get acceptPrivacy() { return this.userForm.get('acceptPrivacy'); }

  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password');
    const confirmPassword = form.get('confirmPassword');
    
    if (password && confirmPassword && password.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }
    
    if (confirmPassword?.errors?.['passwordMismatch']) {
      delete confirmPassword.errors['passwordMismatch'];
      if (Object.keys(confirmPassword.errors).length === 0) {
        confirmPassword.setErrors(null);
      }
    }
    
    return null;
  }

  onSubmit() {
    if (this.userForm.valid) {
      this.isLoading = true;
      const formData = this.userForm.value;
      
      // Ensure role is set to user
      formData.role = 'user';
      
      // Call API to register user
      this.auth.registerUser(formData).subscribe({
        next: (response) => {
          // Handle successful registration
          this.auth.handleAuthSuccess(response);
          
          this.isLoading = false;
          this.messageService.add({ 
            severity: 'success', 
            summary: 'Registration Successful',
            detail: 'Welcome! Your account has been created successfully.' 
          });
          
          setTimeout(() => {
            this.router.navigate(['/user/dashboard']);
          }, 1500);
        },
        error: (error) => {
          // Handle registration error
          this.isLoading = false;
          console.error('Registration error:', error);
          
          let errorMessage = 'An error occurred during registration';
          if (error.error?.message) {
            errorMessage = error.error.message;
          } else if (error.error?.errors) {
            // Handle validation errors
            const validationErrors = Object.values(error.error.errors).flat();
            errorMessage = validationErrors.join(', ');
          }
          
          this.messageService.add({ 
            severity: 'error', 
            summary: 'Registration Failed',
            detail: errorMessage
          });
        }
      });
    }
  }

  // UPDATED: Use unified demo data endpoint
  fillDemoData() {
    this.isLoading = true;
    
    // Get demo data from unified API
    this.auth.getDemoData('user').subscribe({
      next: (demoData) => {
        this.userForm.patchValue(demoData);
        this.isLoading = false;
        this.messageService.add({ 
          severity: 'info', 
          summary: 'Demo Data Loaded',
          detail: 'Form filled with demo data' 
        });
      },
      error: (error) => {
        // Fallback to hardcoded demo data if API fails
        this.userForm.patchValue({
          firstName: 'John',
          lastName: 'Doe',
          email: 'john.doe@example.com',
          phone: '+1 (555) 123-4567',
          password: 'password123',
          confirmPassword: 'password123',
          role: 'user', // Add role to demo data
          city: 'new-york',
          address: '123 Main Street, New York, NY 10001',
          acceptTerms: true,
          acceptPrivacy: true
        });
        this.isLoading = false;
        console.error('Demo data error:', error);
      }
    });
  }
} 