/** Admin profile structure returned by `/api/v1/admin/me`. */
export interface AdminProfile {
  id: string;
  email: string;
  full_name: string;
  name?: string;
  role: string;
  status: string;
  avatarUrl?: string;
}

/** Envelope response for the authenticated admin profile endpoint. */
export interface AdminMeResponse {
  data: AdminProfile;
  message?: string;
}

/** Client-side normalized admin user stored in Zustand and localStorage. */
export interface User {
  id: string;
  email: string;
  name: string;
  full_name?: string;
  role: string;
  status?: string;
  avatarUrl?: string;
}

/** Credentials submitted on the admin login form. */
export interface LoginCredentials {
  email: string;
  password: string;
}

/** Response payload returned after initial email/password login. */
export interface LoginResponse {
  data?: {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    token_type: string;
    user: User;
  };
}

/** Payload submitted when verifying a login OTP code. */
export interface VerifyOtpPayload {
  email: string;
  otp: string;
}

/** Payload for requesting a new OTP code. */
export interface ResendOtpPayload {
  email: string;
}

/** Token and user payload returned upon OTP verification. */
export interface AuthResponse {
  user?: User;
  token?: string;
  accessToken?: string;
  refreshToken?: string;
  message?: string;
}

/** Token payload returned from the refresh-token endpoint. */
export interface RefreshTokenResponse {
  token?: string;
  accessToken?: string;
  refreshToken?: string;
  user?: User;
  message?: string;
}

