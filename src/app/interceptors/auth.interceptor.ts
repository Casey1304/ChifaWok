import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { API_BASE } from '../api-mode';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!API_BASE || !req.url.startsWith(`${API_BASE}/`) || req.url.startsWith(`${API_BASE}/auth/`)) {
    return next(req);
  }
  const authService = inject(AuthService);
  const user = authService.currentUser();

  if (user && user.token) {
    const cloned = req.clone({
      setHeaders: {
        Authorization: `Bearer ${user.token}`,
        'X-ChifaWok-Client': 'Web-Angular-SPA-18'
      }
    });
    return next(cloned);
  }

  return next(req);
};
