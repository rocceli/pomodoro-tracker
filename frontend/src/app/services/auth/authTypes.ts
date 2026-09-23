/** Mirrors org.pomodoro.service.auth.register.RegisterRequest. */
export interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
}

/** Mirrors org.pomodoro.service.auth.login.LoginRequest. */
export interface LoginRequest {
  email: string;
  password: string;
}

/** Mirrors org.pomodoro.service.auth.register.AuthResponse. */
export interface AuthResponse {
  token: string;
  expiresInSeconds: number;
  userId: number;
  email: string;
  displayName: string;
}
