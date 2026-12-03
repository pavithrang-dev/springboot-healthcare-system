import { Routes } from '@angular/router';
import { inject } from '@angular/core';

import { authGuard, guestGuard, roleGuard } from './core/auth/auth.guards';
import { AuthService } from './core/auth/auth.service';

// Every screen is lazy-loaded (loadComponent): the browser downloads a feature's code only
// when a user with access first navigates there — a receptionist never downloads the list screen.
// Role rules mirror SecurityConfig.java.
export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Sign in · Healthcare',
    loadComponent: () => import('./auth/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: () => inject(AuthService).homeRoute() },
      {
        path: 'patients/register',
        canActivate: [roleGuard('RECEPTIONIST', 'ADMIN')],
        title: 'Register patient · Healthcare',
        loadComponent: () =>
          import('./patients/register/patient-register').then((m) => m.PatientRegister),
      },
      {
        path: 'patients/search',
        canActivate: [roleGuard('DOCTOR', 'ADMIN')],
        title: 'Find patient · Healthcare',
        loadComponent: () => import('./patients/search/patient-search').then((m) => m.PatientSearch),
      },
      {
        path: 'patients/:id',
        canActivate: [roleGuard('DOCTOR', 'ADMIN')],
        title: 'Patient record · Healthcare',
        loadComponent: () => import('./patients/detail/patient-detail').then((m) => m.PatientDetail),
      },
      {
        path: 'patients',
        canActivate: [roleGuard('DOCTOR', 'ADMIN')],
        title: 'Patients · Healthcare',
        loadComponent: () => import('./patients/list/patient-list').then((m) => m.PatientList),
      },
      {
        path: 'forbidden',
        title: 'Access denied · Healthcare',
        loadComponent: () => import('./pages/forbidden/forbidden').then((m) => m.Forbidden),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
