# Parking Spot Locator - Authentication System

A modern Angular application with comprehensive JWT-based authentication using PrimeNG components.

## Features

### 🔐 Authentication System
- **JWT-based authentication** with token refresh
- **User registration** with password confirmation
- **User login** with email/password
- **Forgot password** functionality
- **Role-based access control** (User/Admin)
- **Route protection** with AuthGuard and AdminGuard
- **Automatic token injection** via HTTP interceptor
- **Global error handling** with toast notifications

### 🎨 UI/UX Features
- **Modern design** with gradient backgrounds
- **Responsive layout** for mobile and desktop
- **PrimeNG components** for consistent UI
- **Form validation** with real-time feedback
- **Loading states** and animations
- **Toast notifications** for user feedback

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- Angular CLI (v19 or higher)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd parking-spot-locator
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm start
   ```

4. **Open your browser**
   Navigate to `http://localhost:4200`

## 📁 Project Structure

```
src/
├── app/
│   ├── core/
│   │   ├── guards/
│   │   │   ├── auth.guard.ts          # Route protection
│   │   │   └── admin.guard.ts         # Admin route protection
│   │   ├── interceptors/
│   │   │   ├── jwt.interceptor.ts     # JWT token injection
│   │   │   └── error.interceptor.ts   # Global error handling
│   │   └── services/
│   │       └── auth.service.ts        # Authentication logic
│   ├── features/
│   │   └── auth/
│   │       ├── login/
│   │       ├── signup/
│   │       └── forgot-password/
│   └── shared/
└── environments/
    ├── environment.ts                 # Development config
    └── environment.prod.ts            # Production config
```

## 🔧 Configuration

### Environment Variables

Update `src/environments/environment.ts`:
```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api'  // Your API URL
};
```

### API Endpoints

The authentication system expects these endpoints:

- `POST /api/auth/login` - User login
- `POST /api/auth/signup` - User registration
- `POST /api/auth/forgot-password` - Password reset request
- `POST /api/auth/reset-password` - Password reset
- `POST /api/auth/refresh` - Token refresh

## 🧪 Testing

### Test Credentials

For development, you can use these test credentials:

**Regular User:**
- Email: `john@example.com`
- Password: `password123`

**Admin User:**
- Email: `admin@example.com`
- Password: `admin123`

### Quick Fill Buttons

The login and signup forms include "Fill Test Credentials" buttons for easy testing.

## 🔒 Security Features

### JWT Token Management
- **Automatic token injection** in HTTP requests
- **Token refresh** on 401 errors
- **Token expiration** validation
- **Secure storage** in localStorage

### Route Protection
- **AuthGuard** protects authenticated routes
- **AdminGuard** protects admin-only routes
- **Automatic redirect** to login for unauthorized access

### Form Validation
- **Real-time validation** with error messages
- **Password strength** requirements
- **Email format** validation
- **Password confirmation** matching

## 🎨 Styling

### Design System
- **PrimeNG Lara Light Blue** theme
- **Custom CSS** for authentication pages
- **Responsive design** with mobile-first approach
- **Smooth animations** and transitions

### Color Scheme
- **Primary**: Blue (#3B82F6)
- **Success**: Green (#10B981)
- **Error**: Red (#DC2626)
- **Background**: Gradient (Blue to Purple)

## 📱 Responsive Design

The authentication system is fully responsive:
- **Desktop**: Full-width cards with side-by-side layout
- **Tablet**: Adjusted spacing and font sizes
- **Mobile**: Stacked layout with optimized touch targets

## 🔄 State Management

### User State
- **BehaviorSubject** for reactive user state
- **Automatic persistence** in localStorage
- **Real-time updates** across components

### Authentication Flow
1. User submits credentials
2. JWT tokens received and stored
3. User state updated
4. Automatic redirect to dashboard
5. Protected routes become accessible

## 🚨 Error Handling

### Global Error Interceptor
- **HTTP error** interception
- **User-friendly** error messages
- **Automatic logout** on 401 errors
- **Toast notifications** for feedback

### Form Error Handling
- **Field-level** validation errors
- **Real-time** error display
- **Clear error** messages
- **Form submission** prevention

## 🔧 Development

### Adding New Features
1. Create components in `src/app/features/`
2. Add routes to `app-routing.module.ts`
3. Implement guards for protection
4. Update navigation as needed

### Customization
- **Theme colors**: Update CSS variables
- **API endpoints**: Modify environment files
- **Validation rules**: Update form validators
- **UI components**: Replace PrimeNG components

## 📦 Build & Deploy

### Development Build
```bash
npm run build
```

### Production Build
```bash
npm run build --configuration production
```

### Serve Production Build
```bash
npm run serve:ssr:parking-spot-locator
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the code examples

---

**Built with ❤️ using Angular and PrimeNG**
