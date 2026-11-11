export type UserRole = 'viewer' | 'operator' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  isDemoUser: boolean;
  avatarUrl?: string;
  emailVerified?: boolean;
  createdAt?: number;
}

export interface UserManagementRecord {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt: number;
  lastLogin: number;
  emailVerified?: boolean;
}
