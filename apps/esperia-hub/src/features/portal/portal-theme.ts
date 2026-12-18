import { cn } from '@esperia/shared-ux';

import styles from './portal.module.scss';

/**
 * Wrapper classes for the always-dark portal screens (sign-in, app launcher): `.dark` switches the
 * shadcn tokens and `dark:` variants, `.brand-dark` swaps in the Esperia brand palette.
 */
export const PORTAL_THEME = cn('dark brand-dark font-brand', styles.backdrop);

export { styles as portalStyles };
