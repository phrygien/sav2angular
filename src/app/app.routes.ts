import { type Routes } from '@angular/router';
import { authGuard, guestGuard, superAdminGuard } from './core/guards/auth.guard';
import { LoginComponent } from './features/auth/login.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { KanbanBoardComponent } from './features/kanban/kanban-board.component';
import { TicketDetailsComponent } from './features/kanban/ticket-details.component';
import { RedundantTicketsComponent } from './features/redundant/redundant-tickets.component';
import { SettingsComponent } from './features/settings/settings.component';
import { UserCreateComponent } from './features/users/user-create.component';
import { UserEditComponent } from './features/users/user-edit.component';
import { UsersListComponent } from './features/users/users-list.component';
import { AppShellComponent } from './shared/layout/app-shell.component';

export const routes: Routes = [
    {
        path: 'auth-login',
        component: LoginComponent,
        canActivate: [guestGuard],
        title: 'Connexion — CosmIA SAV',
    },
    {
        path: 'login',
        redirectTo: 'auth-login',
        pathMatch: 'full',
    },
    {
        path: 'register',
        redirectTo: 'auth-login',
        pathMatch: 'full',
    },
    {
        path: '',
        component: AppShellComponent,
        canActivate: [authGuard],
        children: [
            {
                path: '',
                component: DashboardComponent,
                canActivate: [superAdminGuard],
                title: 'Dashboard — CosmIA SAV',
            },
            {
                path: 'dashboard',
                component: DashboardComponent,
                canActivate: [superAdminGuard],
                title: 'Dashboard — CosmIA SAV',
            },
            {
                path: 'kanban',
                component: KanbanBoardComponent,
                data: { defaultLabel: '', lockedLabel: null },
                title: 'Toutes les demandes — CosmIA SAV',
            },
            {
                path: 'kanban-retour-retractation',
                component: KanbanBoardComponent,
                data: { defaultLabel: '6', lockedLabel: null },
                title: 'Retour & Rétractations — CosmIA SAV',
            },
            {
                path: 'kanban-changement-adresse',
                component: KanbanBoardComponent,
                data: { defaultLabel: '10', lockedLabel: '10' },
                title: "Changement d'adresse — CosmIA SAV",
            },
            {
                path: 'kanban-invertion-colis',
                component: KanbanBoardComponent,
                data: { defaultLabel: '11', lockedLabel: null },
                title: 'Inversion de colis — CosmIA SAV',
            },
            {
                path: 'kanban/details/:id',
                component: TicketDetailsComponent,
                title: 'Détail du ticket — CosmIA SAV',
            },
            {
                path: 'tiket-redondant',
                component: RedundantTicketsComponent,
                title: 'Tickets redondants — CosmIA SAV',
            },
            {
                path: 'users',
                component: UsersListComponent,
                canActivate: [superAdminGuard],
                title: 'Utilisateurs — CosmIA SAV',
            },
            {
                path: 'users/create',
                component: UserCreateComponent,
                canActivate: [superAdminGuard],
                title: 'Ajouter un utilisateur — CosmIA SAV',
            },
            {
                path: 'users/edit/:id',
                component: UserEditComponent,
                canActivate: [superAdminGuard],
                title: "Modifier l'utilisateur — CosmIA SAV",
            },
            {
                path: 'settings',
                redirectTo: 'settings/profile',
                pathMatch: 'full',
            },
            {
                path: 'settings/profile',
                component: SettingsComponent,
                data: { tab: 'profile' },
                title: 'Paramètres — Profil — CosmIA SAV',
            },
            {
                path: 'settings/appearance',
                component: SettingsComponent,
                data: { tab: 'appearance' },
                title: 'Paramètres — Apparence — CosmIA SAV',
            },
            {
                path: 'settings/security',
                component: SettingsComponent,
                data: { tab: 'security' },
                title: 'Paramètres — Sécurité — CosmIA SAV',
            },
        ],
    },
    {
        path: '**',
        redirectTo: 'kanban',
    },
];
