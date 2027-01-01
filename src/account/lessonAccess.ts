import { routeFromPath } from '../model';

export function signInReturnPath(value: unknown): string | null {
  if (value === '/home' || value === '/lessons' || value === '/progress') return value;
  if (typeof value === 'string' && /^\/quiz(?:\/(?:pre|post)(?:\/(?:3(?:\/(?:classification|3\.4\.[1-4]))?|4(?:\/(?:clustering|4\.4\.[12]))?))?)?$/.test(value)) return value;
  if (typeof value !== 'string' || !/^\/lessons\/[1-9]\d*(?:\/[\w][\w.-]*){0,3}\/?$/.test(value)) return null;
  return routeFromPath(value).unit !== undefined ? value : null;
}

export function accountPath(returnTo: string | null) {
  return returnTo ? `/account?${new URLSearchParams({ returnTo })}` : '/account';
}
