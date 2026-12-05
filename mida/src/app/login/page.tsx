'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Logo, PageHeader, toast } from '@/components/ui';
import { cloudEnabled, sb, startSync } from '@/lib/cloud';
import { useT } from '@/lib/i18n';

export default function Login() {
  const { t } = useT();
  const router = useRouter();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  if (!cloudEnabled) return <div><PageHeader title={t('sign_in')} back /><p className="card p-4 text-sm text-muted">{t('auth_not_configured')}</p></div>;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const c = sb()!;
    const { error, data } = mode === 'in' ? await c.auth.signInWithPassword({ email, password }) : await c.auth.signUp({ email, password });
    setBusy(false);
    if (error) return toast(error.message, 'err');
    if (mode === 'up' && !data.session) return toast(t('check_email'));
    await startSync();
    router.replace('/profile/');
  };
  return (
    <div>
      <PageHeader title={mode === 'in' ? t('sign_in') : t('create_account')} back />
      <div className="mb-6 flex justify-center"><Logo size={72} /></div>
      <form onSubmit={submit} className="space-y-3">
        <input className="input" type="email" autoComplete="email" required placeholder={t('email')} value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="input" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} required minLength={8} placeholder={t('password')} value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? t('loading') : mode === 'in' ? t('sign_in') : t('create_account')}</button>
      </form>
      <button className="btn btn-ghost mt-3 w-full text-sm" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>{mode === 'in' ? t('create_account') : t('have_account')}</button>
    </div>
  );
}
