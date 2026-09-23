import axios from 'axios';

/**
 * Mirrors org.pomodoro.service.shared.exception.ApiError. The backend answers every failure in
 * this one shape, so the frontend has one thing to parse.
 */
export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors?: ApiFieldError[];
}

/**
 * Turns anything thrown by axios into a sentence worth showing a user.
 *
 * Field errors are joined rather than dropped: the 422 that says a password is too short says so
 * per field, and "The details supplied are not valid" on its own helps nobody.
 */
export const messageOf = (error: unknown, fallback = 'Something went wrong.'): string => {
  if (axios.isAxiosError<ApiError>(error)) {
    const body = error.response?.data;

    if (body?.fieldErrors?.length) {
      return body.fieldErrors.map((fieldError) => fieldError.message).join(' ');
    }

    if (body?.message) {
      return body.message;
    }

    if (!error.response) {
      return 'Could not reach the server.';
    }
  }

  return fallback;
};

export const statusOf = (error: unknown): number | undefined =>
  axios.isAxiosError(error) ? error.response?.status : undefined;
