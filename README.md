# RevisaLab

[![Pruebas](https://github.com/bapabonm-debug/revisalab/actions/workflows/pruebas.yml/badge.svg?branch=main)](https://github.com/bapabonm-debug/revisalab/actions/workflows/pruebas.yml)

**Ecosistema en español para revisiones sistemáticas, de alcance (scoping) y narrativas**, de la pregunta al manuscrito, en un solo lugar y gratis.
Versión **0.9.1-beta**.

**Úsalo en línea:** https://bapabonm-debug.github.io/revisalab/ · **Código fuente:** https://github.com/bapabonm-debug/revisalab

RevisaLab funciona por completo en el navegador: no tiene servidor, cuentas ni analítica, y tus datos no salen de tu equipo.

## Qué incluye

- **Proyecto y protocolo:** tipo de revisión, pregunta (PICO, PICOS, PECO, PCC, SPIDER) y protocolo con los campos de PROSPERO y OSF, exportable a Word.
- **Búsqueda:** constructor de ecuaciones para 8 bases, recuento en vivo de PubMed, sugerencias MeSH y texto de métodos PRISMA-S.
- **Importación:** RIS, BibTeX, PubMed/MEDLINE, Web of Science, CSV/XLS de Scopus y BVS/LILACS, y PDF. Detecta duplicados y busca citas hacia atrás y hacia delante.
- **Cribado:** título/resumen y texto completo, atajos de teclado, etiquetas y orden inteligente que aprende de tus decisiones, con regla de parada estadística ([resultados](https://bapabonm-debug.github.io/revisalab/metodos.html#priorizacion)). Doble revisor con conflictos y kappa de Cohen, también con cada revisor en su propio equipo.
- **Diagrama PRISMA 2020 / PRISMA-ScR** automático.
- **Extracción:** visor de PDF con citas enlazadas a las variables y modo traslacional para estudios en animales.
- **Riesgo de sesgo y lectura crítica:** RoB 2, ROBINS-I, NOS, CASP, JBI, QUADAS-2, AMSTAR 2, SYRCLE y SANRA.
- **Síntesis:** metaanálisis con REML, DerSimonian-Laird o efecto fijo y Hartung-Knapp opcional; forest y funnel plot, Egger, subgrupos, sensibilidad y SWiM.
- **Manuscrito:** secciones según PRISMA, plantillas de revistas y listas de chequeo. Exporta a Word, LaTeX y material suplementario.
- **Referencias:** APA 7 y Vancouver, y verificación de DOI y retractaciones.
- **Progreso:** cronograma.
- **Copias:** historial de versiones.

## Siempre gratis

El núcleo de RevisaLab será siempre gratuito: todo lo que funciona en tu navegador, desde la importación y el cribado hasta el metaanálisis y la exportación del manuscrito. Si algún día hay servicios de pago (por ejemplo, sincronización en la nube), serán opcionales y no quitarán funciones del núcleo.

## Cómo usarlo

Abre `index.html` desde un servidor web estático: cualquier alojamiento de archivos (GitHub Pages, Netlify, el servidor de tu universidad) o, en local, `npx serve`, `python -m http.server` o similar.
No necesita compilación.

## Pruebas

```bash
npm test        # o: node tests/run.js   (Node 18 o superior, sin dependencias)
```

Las pruebas cubren:

- el metaanálisis, comparado con metafor (R) en 10 análisis de 4 conjuntos de datos; ver [metodos.html](metodos.html);
- los importadores y la deduplicación de 10 000 registros;
- las cuentas del diagrama PRISMA;
- el kappa de Cohen;
- el orden inteligente del cribado y su regla de parada;
- la fusión de decisiones entre revisores.

GitHub Actions las ejecuta en cada cambio y vuelve a calcular los valores de referencia con R y metafor.

## Servicios externos y claves de API

Las funciones en línea consultan NCBI E-utilities, OpenAlex y Crossref directamente desde el navegador.
Desde 2026, OpenAlex sin clave tiene un presupuesto diario muy pequeño compartido por toda la red, así que se recomienda que cada usuario añada su clave gratuita en **Ajustes → Conexiones**.
Las claves se guardan solo en el navegador del usuario.

## Privacidad, términos y licencia

- [Política de privacidad](privacidad.html)
- [Términos de uso](terminos.html)
- **Licencia:** [GNU AGPL-3.0](LICENSE). Puedes usar, estudiar, modificar y redistribuir RevisaLab libremente. Si ofreces una versión modificada a otras personas, también por internet, debes publicar su código fuente con la misma licencia.
- Copyright © 2026 Brayan Alejandro Pabón Martinez.
- Librerías de terceros: [vendor/LICENSES.md](vendor/LICENSES.md).

## Cómo contribuir

Lee [CONTRIBUTING.md](CONTRIBUTING.md) para avisar de un error o proponer un cambio.

## Cómo citar

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25472691.svg)](https://doi.org/10.5281/zenodo.25472691)

Pabón Martinez, B. A. (2026). *RevisaLab: ecosistema en español para revisiones sistemáticas, de alcance y narrativas* (versión 0.9.1-beta) [Software]. Zenodo. https://doi.org/10.5281/zenodo.25472691

Cita la versión que usaste: cada versión tiene su propio DOI en [Zenodo](https://doi.org/10.5281/zenodo.25472691). El DOI 10.5281/zenodo.25472691 lleva siempre a la versión más reciente. Ver también `CITATION.cff`.
