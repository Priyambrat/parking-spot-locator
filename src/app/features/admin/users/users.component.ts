import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule
  ],
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.css']
})
export class UsersComponent implements OnInit {
  users: any[] = [];
  loading = false;
  globalFilter: string = '';
  filteredUsers: any[] = [];
  pagedUsers: any[] = [];
  rows = 10; // Number of rows per page
  first = 0;
  currentPage = 0;

  // Edit Dialog
  editDialogVisible = false;
  editForm!: FormGroup;
  selectedUser: any = null;
  editLoading = false;

  // Toast message
  toastMessage: any = null;

  // Math reference for template
  Math = Math;

  // Dropdown options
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

  statusOptions = [
    { label: 'Active', value: 'active' },
    { label: 'Inactive', value: 'inactive' }
  ];

  constructor(
    private adminService: AdminService,
    private fb: FormBuilder
  ) {
    this.initializeEditForm();
  }

  ngOnInit() {
    this.loadUsers();
  }

  initializeEditForm() {
    this.editForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required]],
      city: ['', [Validators.required]],
      address: ['', [Validators.required, Validators.minLength(10)]],
      status: ['active', [Validators.required]]
    });
  }

  loadUsers() {
    this.loading = true;
    this.adminService.getAllUsers().subscribe({
      next: (response) => {
        this.users = response.data;
        this.applyFilterAndPaging();
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading users:', error);
        this.loading = false;
        this.showToast('error', 'Error', 'Failed to load users');
      }
    });
  }

  onFilterChange() {
    this.first = 0;
    this.currentPage = 0;
    this.applyFilterAndPaging();
  }

  goToPage(page: number) {
    this.currentPage = page;
    this.first = page * this.rows;
    this.applyFilterAndPaging();
  }

  clearFilter() {
    this.globalFilter = '';
    this.onFilterChange();
  }

  applyFilterAndPaging() {
    // Apply search filter
    if (this.globalFilter && this.globalFilter.trim() !== '') {
      const filter = this.globalFilter.trim().toLowerCase();
      this.filteredUsers = this.users.filter(user =>
        user.name.toLowerCase().includes(filter) ||
        user.email.toLowerCase().includes(filter) ||
        user.city.toLowerCase().includes(filter) ||
        user.address.toLowerCase().includes(filter) ||
        user.phone.toLowerCase().includes(filter) ||
        user.role.toLowerCase().includes(filter) ||
        user.status.toLowerCase().includes(filter)
      );
    } else {
      this.filteredUsers = [...this.users];
    }

    // Apply pagination
    const start = this.currentPage * this.rows;
    const end = start + this.rows;
    this.pagedUsers = this.filteredUsers.slice(start, end);
  }

  getUserInitials(name: string): string {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

  getRoleLabel(role: string): string {
    switch (role) {
      case 'Admin': return 'Admin';
      case 'parking-owner': return 'Parking Owner';
      case 'user': return 'User';
      default: return 'User';
    }
  }

  formatDate(date: string | Date): string {
    if (!date) return '';
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  }

  // Edit Dialog Methods
  openEditDialog(user: any) {
    this.selectedUser = user;
    this.editForm.patchValue({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      city: user.city,
      address: user.address,
      status: user.status
    });
    this.editDialogVisible = true;
  }

  openAddDialog() {
    // TODO: Implement add dialog
    this.showToast('info', 'Info', 'Add functionality coming soon!');
  }

  closeEditDialog() {
    this.editDialogVisible = false;
    this.selectedUser = null;
    this.editForm.reset();
  }

  saveChanges() {
    if (this.editForm.valid && this.selectedUser) {
      this.editLoading = true;
      const formData = this.editForm.value;
      
      this.adminService.updateUser(this.selectedUser.id, formData).subscribe({
        next: (response) => {
          this.showToast('success', 'Success', 'User updated successfully');
          this.editLoading = false;
          this.closeEditDialog();
          this.loadUsers();
        },
        error: (error) => {
          console.error('Error updating user:', error);
          this.editLoading = false;
          this.showToast('error', 'Error', error.error?.message || 'Failed to update user');
        }
      });
    }
  }

  deleteUser(id: number) {
    if (confirm('Are you sure you want to delete this user?')) {
      this.adminService.deleteUser(id).subscribe({
        next: (response) => {
          this.showToast('success', 'Success', 'User deleted successfully');
          this.loadUsers();
        },
        error: (error) => {
          console.error('Error deleting user:', error);
          this.showToast('error', 'Error', 'Failed to delete user');
        }
      });
    }
  }

  updateStatus(user: any) {
    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    
    this.adminService.updateUserStatus(user.id, newStatus).subscribe({
      next: (response) => {
        this.showToast('success', 'Success', `Status updated to ${newStatus}`);
        this.loadUsers();
      },
      error: (error) => {
        console.error('Error updating status:', error);
        this.showToast('error', 'Error', 'Failed to update status');
      }
    });
  }

  // Toast Methods
  showToast(type: string, title: string, message: string) {
    this.toastMessage = { type, title, message };
    
    // Auto hide after 5 seconds
    setTimeout(() => {
      this.hideToast();
    }, 5000);
  }

  hideToast() {
    this.toastMessage = null;
  }

  getToastIcon(type: string): string {
    switch (type) {
      case 'success': return 'pi-check-circle';
      case 'error': return 'pi-times-circle';
      case 'warning': return 'pi-exclamation-triangle';
      case 'info': return 'pi-info-circle';
      default: return 'pi-info-circle';
    }
  }

  // Utility methods for template
  isFirstPage(): boolean {
    return this.currentPage === 0;
  }

  isLastPage(): boolean {
    return this.currentPage >= Math.ceil(this.filteredUsers.length / this.rows) - 1;
  }

  getTotalPages(): number {
    return Math.ceil(this.filteredUsers.length / this.rows);
  }

  getStartRecord(): number {
    return (this.currentPage * this.rows) + 1;
  }

  getEndRecord(): number {
    return Math.min((this.currentPage + 1) * this.rows, this.filteredUsers.length);
  }

  // Form validation helpers
  isFieldInvalid(fieldName: string): boolean {
    const field = this.editForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getFieldError(fieldName: string): string {
    const field = this.editForm.get(fieldName);
    if (field?.errors) {
      if (field.errors['required']) return `${fieldName} is required`;
      if (field.errors['minlength']) return `${fieldName} must be at least ${field.errors['minlength'].requiredLength} characters`;
      if (field.errors['email']) return 'Please enter a valid email address';
      if (field.errors['min']) return `${fieldName} must be at least ${field.errors['min'].min}`;
    }
    return '';
  }

  // Keyboard event handlers
  onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && this.editDialogVisible) {
      this.closeEditDialog();
    }
  }

  // Prevent modal close on content click
  onModalContentClick(event: Event) {
    event.stopPropagation();
  }

  // Get user statistics
  getUserStats() {
    const stats = {
      total: this.users.length,
      active: this.users.filter(u => u.status === 'active').length,
      inactive: this.users.filter(u => u.status === 'inactive').length,
      admins: this.users.filter(u => u.role === 'admin').length,
      parkingOwners: this.users.filter(u => u.role === 'parking-owner').length,
      regularUsers: this.users.filter(u => u.role === 'user').length
    };
    return stats;
  }

  // Get city distribution
  getCityDistribution() {
    const cityCount: { [key: string]: number } = {};
    this.users.forEach(user => {
      cityCount[user.city] = (cityCount[user.city] || 0) + 1;
    });
    return cityCount;
  }

  // Export functionality (placeholder)
  exportUsers() {
    this.showToast('info', 'Export', 'Export functionality coming soon!');
  }
}