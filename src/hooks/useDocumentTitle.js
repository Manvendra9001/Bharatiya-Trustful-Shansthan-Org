import { useEffect } from 'react';

const BASE_TITLE = 'Bharatiya Trustful Sansthan';

/**
 * Sets the browser document title for the current route.
 */
export function useDocumentTitle(pageTitle) {
  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} | ${BASE_TITLE}` : BASE_TITLE;
  }, [pageTitle]);
}
