/**
 * Вход владельца по логину, а не по почте. В Supabase (Ирландия) хранится служебный адрес
 * «<логин>@owner.invalid» — несуществующий домен (RFC 2606), не указывает на человека, поэтому
 * персональных данных владельцев за рубежом нет. Настоящие контакты владельца — только в договоре.
 * Забытый пароль сбрасывает разработчик: pnpm studio:owner <студия>.
 */
export const OWNER_LOGIN_DOMAIN = "owner.invalid";

const LOGIN = /^[a-z0-9][a-z0-9._-]{1,40}$/;

export function isOwnerLogin(login: string): boolean {
  return LOGIN.test(login.trim().toLowerCase());
}

export function ownerLoginToEmail(login: string): string {
  const l = login.trim().toLowerCase();
  if (!LOGIN.test(l)) throw new Error("Логин: латиница, цифры, точка, дефис, от 2 символов");
  return `${l}@${OWNER_LOGIN_DOMAIN}`;
}

export function emailToOwnerLogin(email: string): string {
  return email.endsWith(`@${OWNER_LOGIN_DOMAIN}`) ? email.slice(0, -OWNER_LOGIN_DOMAIN.length - 1) : email;
}
