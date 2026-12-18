import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@esperia/shared-ux';

import type { PortalApp } from './portal-apps';
import styles from './portal.module.scss';

/** One app tile on the launcher. An available app's link covers the whole card. */
export function AppCard({ app }: { app: PortalApp }) {
  const Icon = app.icon;
  return (
    <li
      style={{ '--app-accent': app.accent } as CSSProperties}
      className={cn(styles.card, app.to && styles.cardOpen)}
    >
      <span aria-hidden className={styles.cardGlow} />
      <span aria-hidden className={styles.cardIcon}>
        <Icon />
      </span>
      <span className={styles.cardTag}>{app.tag}</span>
      <h2 className="font-display mt-[18px] text-[1.2rem] font-bold">{app.name}</h2>
      <p className="text-muted-foreground mt-1.5 flex-1 text-[14.5px] leading-relaxed">
        {app.blurb}
      </p>
      {app.to ? (
        <Link to={app.to} className={styles.cardAction}>
          Open<span className="sr-only"> {app.name}</span>
          <ArrowUpRight aria-hidden />
        </Link>
      ) : (
        <p className={styles.cardAction}>Coming soon</p>
      )}
    </li>
  );
}
