// LOT 115 — garde une photo choisie/prise dans le stockage de l'application
// (le fichier d'origine est temporaire et peut disparaître). Reste sur le
// téléphone, jamais envoyé sur internet. En cas de souci : on garde l'adresse
// d'origine, sans bloquer l'enregistrement.
import { Directory, File, Paths } from 'expo-file-system';

export async function conserverPhoto(uri, prefixe = 'photo') {
  if (!uri) return null;
  try {
    const dossier = new Directory(Paths.document, 'photos');
    if (!dossier.exists) dossier.create({ idempotent: true });
    const extension = (uri.split('?')[0].match(/\.(jpe?g|png|webp)$/i) || ['', 'jpg'])[1] || 'jpg';
    const destination = new File(dossier, `${prefixe}_${Date.now()}.${extension}`);
    await new File(uri).copy(destination); // SDK 56 : copie asynchrone
    return destination.uri;
  } catch (e) {
    return uri;
  }
}
