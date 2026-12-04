// ═══════════════════════════════════════════
//  WITHGRADLEMEMOIRE.JS — LOT 101 — Plugin Expo local
//  Applique AUTOMATIQUEMENT à chaque « npx expo prebuild --clean » :
//   1. la mémoire de Gradle (évite « OutOfMemoryError: Metaspace ») ;
//   2. android/local.properties (chemin du SDK Android), que le prebuild
//      --clean efface à chaque fois.
//  Plus aucune manipulation manuelle après un prebuild.
// ═══════════════════════════════════════════

const { withGradleProperties, withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const os = require('os');
const path = require('path');

const JVMARGS = '-Xmx4096m -XX:MaxMetaspaceSize=1536m';

/** Cherche le dossier du SDK Android sur cette machine (ou null). */
function trouverSdk() {
  const candidats = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk'),
    path.join(os.homedir(), 'AppData', 'Local', 'Android', 'Sdk'),
    path.join(os.homedir(), 'Android', 'Sdk'),
    path.join(os.homedir(), 'Library', 'Android', 'sdk'),
  ].filter(Boolean);
  return candidats.find(c => {
    try { return fs.existsSync(c); } catch (e) { return false; }
  }) || null;
}

/** Écrit android/local.properties si absent (ne touche pas à un fichier existant valide). */
function ecrireLocalProperties(dossierAndroid) {
  const fichier = path.join(dossierAndroid, 'local.properties');
  try {
    if (fs.existsSync(fichier) && /^\s*sdk\.dir\s*=/m.test(fs.readFileSync(fichier, 'utf8'))) return 'deja-present';
  } catch (e) { /* on réécrit */ }
  const sdk = trouverSdk();
  if (!sdk) {
    console.warn("withGradleMemoire : SDK Android introuvable — crée android/local.properties à la main (sdk.dir=...).");
    return 'sdk-introuvable';
  }
  fs.writeFileSync(fichier, `sdk.dir=${sdk.replace(/\\/g, '/')}\n`, 'utf8');
  console.log(`withGradleMemoire : android/local.properties créé (${sdk}).`);
  return 'cree';
}

const withGradleMemoire = config => {
  config = withGradleProperties(config, cfg => {
    cfg.modResults = cfg.modResults.filter(i => !(i.type === 'property' && i.key === 'org.gradle.jvmargs'));
    cfg.modResults.push({ type: 'property', key: 'org.gradle.jvmargs', value: JVMARGS });
    return cfg;
  });

  config = withDangerousMod(config, [
    'android',
    async cfg => {
      ecrireLocalProperties(cfg.modRequest.platformProjectRoot);
      return cfg;
    },
  ]);

  return config;
};

module.exports = withGradleMemoire;
module.exports.ecrireLocalProperties = ecrireLocalProperties;
module.exports.trouverSdk = trouverSdk;
