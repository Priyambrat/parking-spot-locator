import { Component, OnInit } from '@angular/core';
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
import { AvatarModule } from 'primeng/avatar';
import { TabViewModule } from 'primeng/tabview';
import { DialogModule } from 'primeng/dialog';
import { UserService, UpdateUserProfileDto, UserProfileResponseDto } from '../../../core/services/user.service';

@Component({
  selector: 'app-user-profile',
  templateUrl: './Profile-component.html',
  standalone: true,
  styleUrls: ['./Profile-component.css'],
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
    AvatarModule,
    TabViewModule,
    DialogModule
  ]
})
export class UserProfileComponent implements OnInit {
  profileForm!: FormGroup;
  passwordForm!: FormGroup;
  isLoading = false;
  isSaving = false;
  showDeleteDialog = false;
  activeSection = 'profile';
  
  // User data
  userData: any = {};
  profileImage: string | null = null;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private messageService: MessageService,
    private userService: UserService
  ) {
    this.initializeForms();
  }

  ngOnInit() {
    this.loadUserData();
  }

  initializeForms() {
    // Profile form
    this.profileForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9+\-\s()]+$/)]],
      city: ['', Validators.required],
      address: ['', [Validators.required, Validators.minLength(10)]]
    });

    // Password form
    this.passwordForm = this.fb.group({
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });
  }

  loadUserData() {
    this.isLoading = true;
    this.userService.getProfile().subscribe({
      next: (res: any) => {
        // Handle both wrapped and direct responses
        const userData = (res as any)?.data || res;
        
        if (!userData) {
          this.isLoading = false;
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Invalid profile data received.'
          });
          return;
        }

        this.userData = userData;
        this.profileForm.patchValue({
          firstName: userData.firstName || '',
          lastName: userData.lastName || '',
          email: userData.email || '',
          phone: userData.phone || '',
          city: userData.city || '',
          address: userData.address || ''
        });
        this.profileImage = userData.profilePictureUrl || null;
        this.isLoading = false;
      },
      error: (err) => {
        this.isLoading = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: err?.error?.message || 'Failed to load profile data.'
        });
      }
    });
  }

  // Form getters
  get firstName() { return this.profileForm.get('firstName'); }
  get lastName() { return this.profileForm.get('lastName'); }
  get email() { return this.profileForm.get('email'); }
  get phone() { return this.profileForm.get('phone'); }
  get city() { return this.profileForm.get('city'); }
  get address() { return this.profileForm.get('address'); }

  get currentPassword() { return this.passwordForm.get('currentPassword'); }
  get newPassword() { return this.passwordForm.get('newPassword'); }
  get confirmPassword() { return this.passwordForm.get('confirmPassword'); }

  passwordMatchValidator(form: FormGroup) {
    const newPassword = form.get('newPassword');
    const confirmPassword = form.get('confirmPassword');
    
    if (newPassword && confirmPassword && newPassword.value !== confirmPassword.value) {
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

  onProfileUpdate() {
    if (this.profileForm.valid) {
      this.isSaving = true;
      const formData: UpdateUserProfileDto = this.profileForm.value;
      this.userService.updateProfile(formData).subscribe({
        next: (res: any) => {
          // Handle both wrapped and direct responses
          const userData = (res as any)?.data || res;
          this.userData = userData;
          this.isSaving = false;
          this.messageService.add({
            severity: 'success',
            summary: 'Profile Updated',
            detail: 'Your profile has been updated successfully.'
          });
        },
        error: (err) => {
          this.isSaving = false;
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: err?.error?.message || 'Failed to update profile.'
          });
        }
      });
    } else {
      this.markFormGroupTouched(this.profileForm);
    }
  }

  onPasswordChange() {
    if (this.passwordForm.valid) {
      this.isSaving = true;
      const changePasswordDto = this.passwordForm.value;
      this.userService.changePassword(changePasswordDto).subscribe({
        next: (res) => {
          this.isSaving = false;
          this.passwordForm.reset();
          this.messageService.add({
            severity: 'success',
            summary: 'Password Changed',
            detail: 'Your password has been changed successfully.'
          });
        },
        error: (err) => {
          this.isSaving = false;
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: err?.error?.message || 'Failed to change password.'
          });
        }
      });
    } else {
      this.markFormGroupTouched(this.passwordForm);
    }
  }

  deleteAccount() {
    this.isSaving = true;
    this.userService.deleteAccount().subscribe({
      next: (res) => {
        this.isSaving = false;
        this.showDeleteDialog = false;
        this.messageService.add({
          severity: 'success',
          summary: 'Account Deleted',
          detail: 'Your account has been deleted successfully.'
        });
        setTimeout(() => {
          this.logout();
        }, 1500);
      },
      error: (err) => {
        this.isSaving = false;
        this.showDeleteDialog = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: err?.error?.message || 'Failed to delete account.'
        });
      }
    });
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/auth/login']);
  }

  onProfileImageChange(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.isSaving = true;
      this.userService.uploadProfilePicture(file).subscribe({
        next: (res: any) => {
          // Handle both wrapped and direct responses
          const responseData = (res as any)?.data || res;
          const profilePictureUrl = responseData?.profilePictureUrl || responseData;
          
          this.profileImage = profilePictureUrl;
          this.userData.profilePictureUrl = profilePictureUrl;
          this.isSaving = false;
          this.messageService.add({
            severity: 'success',
            summary: 'Photo Updated',
            detail: 'Profile photo updated successfully.'
          });
        },
        error: (err) => {
          this.isSaving = false;
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: err?.error?.message || 'Failed to upload profile picture.'
          });
        }
      });
    }
  }

  removeProfileImage() {
    this.isSaving = true;
    this.userService.removeProfilePicture().subscribe({
      next: (res) => {
        this.profileImage = null;
        this.userData.profilePictureUrl = null;
        this.isSaving = false;
        this.messageService.add({
          severity: 'success',
          summary: 'Photo Removed',
          detail: 'Profile photo has been removed.'
        });
      },
      error: (err) => {
        this.isSaving = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: err?.error?.message || 'Failed to remove profile picture.'
        });
      }
    });
  }

  private markFormGroupTouched(formGroup: FormGroup) {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();
    });
  }
}