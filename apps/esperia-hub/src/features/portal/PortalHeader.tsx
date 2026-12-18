import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@esperia/shared-ux';

import styles from './portal.module.scss';

function BrandLogo() {
  return (
    <img
      src="/brand/logo-tagline-dark.svg"
      width={1000}
      height={268}
      alt="Esperia Quantum"
      className={styles.logo}
      draggable={false}
    />
  );
}

/** The logo row shared by the sign-in page and the launcher. */
export function PortalHeader({
  logoLinksHome,
  className,
  children,
}: {
  /** Make the logo a link to the launcher (only for signed-in pages). */
  logoLinksHome?: boolean;
  className?: string;
  /** Shown at the right end of the row. */
  children?: ReactNode;
}) {
  return (
    <header className={className}>
      <div className={cn(styles.container, styles.headerRow)}>
        {logoLinksHome ? (
          <Link to="/" aria-label="Esperia Quantum: all apps" className="rounded-lg">
            <BrandLogo />
          </Link>
        ) : (
          <BrandLogo />
        )}
        <div className="flex-1" />
        {children}
      </div>
    </header>
  );
}
