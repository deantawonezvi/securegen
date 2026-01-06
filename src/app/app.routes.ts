import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'capture',
    pathMatch: 'full'
  },
  {
    path: 'capture',
    loadComponent: () => import('./pages/capture.page').then(m => m.CapturePageComponent)
  },
  {
    path: 'enroll',
    loadComponent: () => import('./components/enrollment.component').then(m => m.EnrollmentComponent)
  },
  {
    path: 'verify',
    loadComponent: () => import('./components/verification.component').then(m => m.VerificationComponent)
  },
  {
    path: 'device',
    loadComponent: () => import('./components/device-status.component').then(m => m.DeviceStatusComponent)
  },
  {
    path: '**',
    redirectTo: 'capture'
  }
];
