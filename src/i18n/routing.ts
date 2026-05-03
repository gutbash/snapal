import {defineRouting} from 'next-intl/routing';
import {createNavigation} from 'next-intl/navigation';

export const routing = defineRouting({
  locales: ['en', 'es', 'zh', 'vi', 'ht', 'ar', 'km', 'ru', 'pt', 'fr', 'wo', 'ff', 'sw', 'ne', 'my', 'uk'],
  defaultLocale: 'en'
});

export const {Link, redirect, usePathname, useRouter, getPathname} =
  createNavigation(routing);
