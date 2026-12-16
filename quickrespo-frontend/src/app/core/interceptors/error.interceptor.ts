import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const message =
        err.error?.message ||
        (err.status === 0
          ? 'Unable to connect to server. Please check your connection.'
          : 'Something went wrong. Please try again.');

      return throwError(() => ({
        status: err.status,
        code: err.error?.code || 'REQUEST_FAILED',
        message,
        raw: err,
      }));
    })
  );
};
