/** URL of a file in public/assets, honouring a non-root deploy base. */
export const assetUrl = (path) => `${import.meta.env.BASE_URL}assets/${path}`;
