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
import { Textarea } from 'primeng/inputtextarea';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-parking-owner-register',
  templateUrl: './parking-owner-register.component.html',
  standalone: true,
  styleUrls: ['./parking-owner-register.component.css'],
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
    DropdownModule,
    Textarea
  ]
})
export class ParkingOwnerRegisterComponent {
  parkingOwnerForm!: FormGroup;
  isLoading = false;
  
  businessTypes = [
    { label: 'Individual Owner', value: 'individual' },
    { label: 'Parking Company', value: 'company' },
    { label: 'Shopping Mall', value: 'mall' },
    { label: 'Office Building', value: 'office' },
    { label: 'Residential Complex', value: 'residential' },
    { label: 'Other', value: 'other' }
  ];

  constructor(
    private fb: FormBuilder, 
    private auth: AuthService, 
    private router: Router, 
    private messageService: MessageService
  ) {
    this.parkingOwnerForm = this.fb.group({
      // Personal Information
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9+\-\s()]+$/)]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
      
      // IMPORTANT: Add role field for unified registration
      role: ['parkingowner'], 

      // Business Information
      businessName: ['', [Validators.required, Validators.minLength(3)]],
      businessType: ['', Validators.required],
      businessAddress: ['', [Validators.required, Validators.minLength(10)]],
      businessDescription: ['', [Validators.required, Validators.minLength(20)]],
      
      // Parking Facility Details
      totalSlots: ['', [Validators.required, Validators.min(1)]],
      hourlyRate: ['', [Validators.required, Validators.min(0)]],
      dailyRate: ['', [Validators.required, Validators.min(0)]],
      
      // Terms and Conditions
      acceptTerms: [false, [Validators.requiredTrue]],
      acceptPrivacy: [false, [Validators.requiredTrue]]
    }, { validators: this.passwordMatchValidator });
  }

  get firstName() { return this.parkingOwnerForm.get('firstName'); }
  get lastName() { return this.parkingOwnerForm.get('lastName'); }
  get email() { return this.parkingOwnerForm.get('email'); }
  get phone() { return this.parkingOwnerForm.get('phone'); }
  get password() { return this.parkingOwnerForm.get('password'); }
  get confirmPassword() { return this.parkingOwnerForm.get('confirmPassword'); }
  get businessName() { return this.parkingOwnerForm.get('businessName'); }
  get businessType() { return this.parkingOwnerForm.get('businessType'); }
  get businessAddress() { return this.parkingOwnerForm.get('businessAddress'); }
  get businessDescription() { return this.parkingOwnerForm.get('businessDescription'); }
  get totalSlots() { return this.parkingOwnerForm.get('totalSlots'); }
  get hourlyRate() { return this.parkingOwnerForm.get('hourlyRate'); }
  get dailyRate() { return this.parkingOwnerForm.get('dailyRate'); }
  get acceptTerms() { return this.parkingOwnerForm.get('acceptTerms'); }
  get acceptPrivacy() { return this.parkingOwnerForm.get('acceptPrivacy'); }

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

  // Update your existing onSubmit method in ParkingOwnerRegisterComponent
onSubmit() {
  if (this.parkingOwnerForm.valid) {
    this.isLoading = true;
    const formData = this.parkingOwnerForm.value;
    
    formData.role = 'ParkingOwner';
    // Call API to register parking owner
    this.auth.registerParkingOwner(formData).subscribe({
      next: (response) => {
        // Handle successful registration
        this.auth.handleAuthSuccess(response);
        
        this.isLoading = false;
        this.messageService.add({ 
          severity: 'success', 
          summary: 'Registration Successful',
          detail: 'Welcome! Your parking owner account has been created successfully.' 
        });
        
        setTimeout(() => {
          this.router.navigate(['/parking-owner/dashboard']);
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

  // Update your existing fillDemoData method
fillDemoData() {
  this.isLoading = true;
  
  // Get demo data from API
  this.auth.getParkingOwnerDemoData().subscribe({
    next: (demoData) => {
      this.parkingOwnerForm.patchValue(demoData);
      this.isLoading = false;
      this.messageService.add({ 
        severity: 'info', 
        summary: 'Demo Data Loaded',
        detail: 'Form filled with demo data' 
      });
    },
    error: (error) => {
      // Fallback to hardcoded demo data if API fails
      this.parkingOwnerForm.patchValue({
        firstName: 'John',
        lastName: 'Parking',
        email: 'john.parking@example.com',
        phone: '+1 (555) 123-4567',
        password: 'password123',
        confirmPassword: 'password123',
        businessName: 'Downtown Parking Solutions',
        businessType: 'company',
        businessAddress: '123 Main Street, Downtown, City, State 12345',
        businessDescription: 'Premium parking facility located in the heart of downtown. We offer secure, well-lit parking spaces with 24/7 access and CCTV surveillance.',
        totalSlots: 50,
        hourlyRate: 5,
        dailyRate: 25,
        acceptTerms: true,
        acceptPrivacy: true
      });
      this.isLoading = false;
      console.error('Demo data error:', error);
    }
  });
}
} 