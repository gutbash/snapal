import createMiddleware from 'next-intl/middleware';
import {routing} from './i18n/routing';

export default createMiddleware(routing);

export const config = {
  matcher: ['/', '/(en|es|zh|vi|ht|ar|km|ru|pt|fr|wo|ff|sw|ne|my|uk)/:path*']
};
