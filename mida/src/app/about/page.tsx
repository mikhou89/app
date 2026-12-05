'use client';
import { Logo, PageHeader } from '@/components/ui';
import { RECIPES } from '@/data/recipes';
import { PHOTOS } from '@/data/photos';
import { useT } from '@/lib/i18n';

export default function About() {
  const { t } = useT();
  const hero = PHOTOS.hero?.credit;
  return (
    <div>
      <PageHeader title={t('about')} back />
      <div className="card flex items-center gap-4 p-4">
        <Logo size={56} />
        <div><p className="font-display text-xl font-bold">MIDA · ميدَة</p><p className="text-sm text-muted">{t('tagline')}</p></div>
      </div>
      <h2 className="mt-6 mb-2 font-display text-lg font-bold">{t('data_sources')}</h2>
      <div className="card space-y-2 p-4 text-sm leading-relaxed">
        <p><b>{t('price_info_title')}</b> {t('price_info_body')}</p>
        <p>Nutrition : valeurs calculées à partir de tables de composition (CIQUAL / USDA), approximatives.</p>
        <p>Codes-barres : informations produit issues d’Open Food Facts (ODbL), interrogé depuis votre téléphone.</p>
        <p>OCR des tickets : Tesseract.js, exécuté localement sur l’appareil.</p>
        <p>MIDA n’est affilié ni à Carrefour, ni à Aziza, ni à MG. Les noms de marques appartiennent à leurs propriétaires.</p>
      </div>
      <h2 className="mt-6 mb-2 font-display text-lg font-bold">Photos</h2>
      <ul className="card divide-y divide-sand text-xs">
        {[...RECIPES.filter((r) => r.credit).map((r) => ({ id: r.id, name: r.name.fr, c: r.credit! })), ...(hero ? [{ id: 'hero', name: 'Accueil', c: hero }] : [])].map((x) => (
          <li key={x.id} className="px-4 py-2">
            <b>{x.name}</b> — « {x.c.title} » par {x.c.creator}, {x.c.license}. <a className="text-forest-600 underline" href={x.c.source} target="_blank" rel="noreferrer">source</a>
          </li>
        ))}
      </ul>
    </div>
  );
}
