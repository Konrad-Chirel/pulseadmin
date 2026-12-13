export type UserStatus = 'Actif' | 'Suspendu' | 'En attente' | 'Invité';
export type UserPlan = 'Free' | 'Pro' | 'Team';
export type RoleId = 'super_admin' | 'admin' | 'support' | 'user' | string;

export type PermissionKey =
  | 'view_users'
  | 'toggle_user_status'
  | 'change_roles'
  | 'view_audit_logs'
  | 'export_csv'
  | 'edit_settings';

export interface PermissionMeta {
  key: PermissionKey;
  group: 'Gestion des comptes' | 'Plateforme';
  title: string;
  description: string;
}

export interface RoleItem {
  id: RoleId;
  name: string;
  description: string;
  icon: 'shield' | 'users' | 'headphones' | 'user' | 'key';
  isSystem?: boolean;
  isDefault?: boolean;
  baseMemberCount: number;
  permissions: Record<PermissionKey, boolean>;
}

export interface PlatformUser {
  id: string;
  name: string;
  initials: string;
  email: string;
  roleId: RoleId;
  roleLabel: string;
  status: UserStatus;
  plan: UserPlan;
  registeredAt: string; // DD/MM/YYYY
  registeredIso: string; // YYYY-MM-DD for sorting
  lastActive: string;
  lastActiveMinutes: number; // for sorting
  country: string;
  device: string;
  sessionsMonth: number;
  completedCourses: number;
  supportTickets: number;
  sessionVersion?: number;
  recentEvents: {
    title: string;
    detail: string;
    time: string;
  }[];
}

export type LogCategory =
  | 'Rôles'
  | 'Sécurité'
  | 'Comptes'
  | 'Connexions'
  | 'Paramètres'
  | 'Facturation';

export interface ActivityLog {
  id: string;
  dateIso: string; // YYYY-MM-DD for calendar period filtering
  dayGroup: string; // e.g. "Aujourd'hui · 10 déc. 2026"
  actorName: string;
  actorInitials: string;
  actorRole: string;
  verb: string;
  targetName: string;
  suffix?: string;
  subtitle: string;
  category: LogCategory;
  relativeTime: string;
  exactTime: string;
  fullDateTime: string;
  changeFrom?: string;
  changeTo?: string;
  reason?: string;
}

export interface SecurityAlert {
  id: string;
  title: string;
  targetEmail: string;
  targetUserId?: string;
  relativeTime: string;
  severity: 'warning' | 'danger';
  resolved?: boolean;
}

export type AccessMode = 'open' | 'manual' | 'invite';

export interface PlatformSettings {
  productName: string;
  logoInitials: string;
  logoDataUrl?: string;
  customDomain: string;
  supportEmail: string;
  localeTimezone: string;
  lastBackupAt?: string;
  apiKeySuffix?: string;
  accessMode: AccessMode;
  authMethods: {
    emailPassword: boolean;
    googleOAuth: boolean;
    magicLink: boolean;
    admin2FA: boolean;
  };
  allowedDomains: string[];
  restrictDomains: boolean;
  maintenanceMode: boolean;
  maintenanceWindow: string;
  security: {
    sessionTimeoutHours: number;
    maxLoginAttempts: number;
    enforceStrongPassword: boolean;
    notifyNewAdminLogin: boolean;
  };
  notifications: {
    emailSecurityAlerts: boolean;
    emailNewSignupsDigest: boolean;
    emailWeeklyReport: boolean;
    inAppRoleChanges: boolean;
  };
}

export interface AdminProfile {
  name: string;
  initials: string;
  email: string;
  role: string;
}

export interface ToastMessage {
  id: string;
  message: string;
  tone?: 'info' | 'success' | 'danger';
  undoLabel?: string;
  onUndo?: () => void;
}
