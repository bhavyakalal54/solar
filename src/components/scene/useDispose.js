import { useEffect } from 'react';

/** Frees GPU memory for a geometry or material created by the component. */
export function useDispose(resource) {
  useEffect(() => () => resource.dispose(), [resource]);
}
