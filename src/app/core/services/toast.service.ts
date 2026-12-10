import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

export type ToastVariant = 'info' | 'success' | 'warning' | 'danger';

@Injectable({ providedIn: 'root' })
export class ToastService {
    private readonly snackBar = inject(MatSnackBar);
    private readonly platformId = inject(PLATFORM_ID);

    show(message: string, variant: ToastVariant = 'info', duration = 3500): void {
        if (!isPlatformBrowser(this.platformId)) return;

        const panelClass =
            variant === 'success'
                ? ['snack-success']
                : variant === 'danger'
                  ? ['snack-danger']
                  : variant === 'warning'
                    ? ['snack-warning']
                    : [];

        this.snackBar.open(message, 'Fermer', {
            duration,
            horizontalPosition: 'end',
            verticalPosition: 'bottom',
            panelClass,
        });
    }
}
