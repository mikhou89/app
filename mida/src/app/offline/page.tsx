'use client';
import { WifiOff } from 'lucide-react';
import { EmptyState } from '@/components/ui';
import { useT } from '@/lib/i18n';
export default function Offline() {
  const { t } = useT();
  return <div className="pt-16"><EmptyState icon={<WifiOff />} title="MIDA" sub={t('offline')} action={<a href="/" className="btn btn-primary">{t('retry')}</a>} /></div>;
}
