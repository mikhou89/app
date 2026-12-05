import Link from 'next/link';
export default function NotFound() {
  return <div className="pt-20 text-center"><p className="font-display text-5xl font-bold text-forest-800">404</p><Link href="/" className="btn btn-primary mt-6">MIDA</Link></div>;
}
