import LoginForm from './LoginForm';

type Search = Record<string, string | string[] | undefined>;

function pickNext(sp: Search): string {
  const raw = sp.next;
  const v = Array.isArray(raw) ? raw[0] : raw;
  if (typeof v === 'string' && v.startsWith('/')) return v;
  return '/';
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Search> | Search;
}) {
  const sp = await Promise.resolve(searchParams);
  return <LoginForm nextPath={pickNext(sp)} />;
}
