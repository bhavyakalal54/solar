import { useEffect, useState } from 'react';
import { bundledCatalog, loadCatalog } from '../services/api.js';

/** Planet facts from the API, with the bundled copy shown until it answers. */
export function useCatalog() {
  const [catalog, setCatalog] = useState(() => ({ source: 'loading', ...bundledCatalog() }));

  useEffect(() => {
    const controller = new AbortController();
    loadCatalog(controller.signal).then((result) => {
      if (!controller.signal.aborted) setCatalog(result);
    });
    return () => controller.abort();
  }, []);

  return catalog;
}
