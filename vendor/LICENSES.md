# Librerías de terceros incluidas

RevisaLab aloja estas librerías en `vendor/` (versiones fijadas) en lugar de cargarlas desde una CDN, para que
un cambio o un compromiso de la CDN no afecte a la aplicación. Para actualizar una, sustituye el archivo, comprueba
la aplicación y ejecuta `npm test`.

| Archivo | Proyecto | Versión | Licencia | Origen |
|---|---|---|---|---|
| lucide.min.js | Lucide (iconos) | 0.460.0 | ISC | https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js |
| papaparse.min.js | Papa Parse | 5.4.1 | MIT | https://cdn.jsdelivr.net/npm/papaparse@5.4.1/papaparse.min.js |
| xlsx.full.min.js | SheetJS Community Edition | 0.20.2 | Apache-2.0 | https://cdn.sheetjs.com/xlsx-0.20.2/package/dist/xlsx.full.min.js |
| pdf.min.js, pdf.worker.min.js | PDF.js (Mozilla) | 3.11.174 | Apache-2.0 | https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/ |
| docx.umd.js | docx | 8.5.0 | MIT | https://unpkg.com/docx@8.5.0/build/index.umd.js |
| jszip.min.js | JSZip | 3.10.1 | MIT o GPL-3.0 (doble licencia; se usa bajo MIT) | https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js |

Huellas SHA-256 (para verificar que los archivos no han cambiado):

```
docx.umd.js        02D568D203C0180A…
jszip.min.js       ACC7E41455A80765…
lucide.min.js      1B22C6C04A1C69B7…
papaparse.min.js   B8E870C5D2B29772…
pdf.min.js         5B5799E6F8C68066…
pdf.worker.min.js  FEABDF309770ED24…
xlsx.full.min.js   0DCBC967984DE297…
```
(Primeros 16 caracteres; la huella completa se obtiene con `Get-FileHash -Algorithm SHA256` o `sha256sum`.)
