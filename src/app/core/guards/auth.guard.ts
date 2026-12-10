import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = async () => {
    const platformId = inject(PLATFORM_ID);
    if (!isPlatformBrowser(platformId)) return true;

    const auth = inject(AuthService);
    const router = inject(Router);
    await auth.ensureLoaded();

    if (!auth.authenticated()) {
        return router.createUrlTree(['/auth-login']);
    }
    return true;
};

export const guestGuard: CanActivateFn = async () => {
    const platformId = inject(PLATFORM_ID);
    if (!isPlatformBrowser(platformId)) return true;

    const auth = inject(AuthService);
    const router = inject(Router);
    await auth.ensureLoaded();

    if (auth.authenticated()) {
        return router.createUrlTree([auth.isSuperAdmin() ? '/dashboard' : '/kanban']);
    }
    return true;
};

export const superAdminGuard: CanActivateFn = async () => {
    const platformId = inject(PLATFORM_ID);
    if (!isPlatformBrowser(platformId)) return true;

    const auth = inject(AuthService);
    const router = inject(Router);
    await auth.ensureLoaded();

    if (!auth.authenticated()) {
        return router.createUrlTree(['/auth-login']);
    }
    if (!auth.isSuperAdmin()) {
        return router.createUrlTree(['/kanban']);
    }
    return true;
};
