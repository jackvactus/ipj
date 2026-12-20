/** Réglages partagés de l'application installable (lisibles côté serveur comme côté navigateur). */

/** Couleur de la barre du navigateur et de l'application installée, alignée sur le fond de l'en-tête. */
export const THEME_COLORS = { light: "#f5f7fb", dark: "#0d121c" } as const;

/**
 * Capture l'invitation d'installation dès le chargement, avant React : le
 * navigateur ne l'envoie qu'une fois. Inséré tel quel dans <head>.
 */
export const INSTALL_CAPTURE = `window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__gnosisInstall=e;window.dispatchEvent(new Event('gnosis-install'))});window.addEventListener('appinstalled',function(){window.__gnosisInstall=null;window.dispatchEvent(new Event('gnosis-install'))});`;
