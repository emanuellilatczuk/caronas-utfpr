import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';
import { rideDetailResolver } from './features/rides/resolvers/ride-detail.resolver';

const loadNotFoundComponent = () =>
  import('./shared/pages/not-found/not-found.component').then(
    (m) => m.NotFoundComponent
  );

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'home',
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/pages/login/login.component').then(
        (m) => m.LoginComponent
      ),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/pages/register/register.component').then(
        (m) => m.RegisterComponent
      ),
  },
  {
    path: 'home',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/home/pages/home/home.component').then(
        (m) => m.HomeComponent
      ),
  },
  {
    path: 'rides',
    pathMatch: 'full',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/rides/pages/my-rides/my-rides.component').then(
        (m) => m.MyRidesComponent
      ),
  },
  {
    path: 'rides/new',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/rides/pages/ride-form/ride-form.component').then(
        (m) => m.RideFormComponent
      ),
  },
  {
    path: 'rides/:id',
    canActivate: [authGuard],
    resolve: { resolution: rideDetailResolver },
    loadComponent: () =>
      import('./features/rides/pages/ride-detail/ride-detail.component').then(
        (m) => m.RideDetailComponent
      ),
  },
  {
    path: 'history',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/rides/pages/ride-history/ride-history.component').then(
        (m) => m.RideHistoryComponent
      ),
  },
  {
      path: 'profile',
      canActivate: [authGuard],
      loadComponent: () =>
        import('./features/profile/pages/profile-layout/profile-layout.component').then(
          (m) => m.ProfileLayoutComponent,
        ),
      children: [
        {
          path: '',
          pathMatch: 'full',
          loadComponent: () =>
            import('./features/profile/pages/profile-menu/profile-menu.component').then(
              (m) => m.ProfileMenuComponent,
            ),
        },
        {
          path: 'saved-routes',
          pathMatch: 'full',
          loadComponent: () =>
            import('./features/saved-routes/pages/saved-routes/saved-routes.component').then(
              (m) => m.SavedRoutesComponent,
            ),
        },
        {
          path: 'saved-routes/:id/edit',
          loadComponent: () =>
            import('./features/saved-routes/pages/saved-routes/saved-routes.component').then(
              (m) => m.SavedRoutesComponent,
            ),
        },
        {
          path: 'vehicles',
          pathMatch: 'full',
          loadComponent: () =>
            import('./features/vehicles/pages/vehicles/vehicles.component').then(
              (m) => m.VehiclesComponent,
            ),
        },
      ],
  },
  {
    path: 'saved-routes/new',
    pathMatch: 'full',
    redirectTo: '/home',
  },
  {
    path: 'not-found',
    loadComponent: loadNotFoundComponent,
  },
  {
    path: '**',
    loadComponent: loadNotFoundComponent,
  },
];
