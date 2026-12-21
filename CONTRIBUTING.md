# Cómo contribuir a RevisaLab

Gracias por ayudar a mejorar RevisaLab. No hace falta saber programar: avisar de un error o contar qué te resultó confuso también ayuda.

## Avisar de un error

Abre una [incidencia en GitHub](https://github.com/bapabonm-debug/revisalab/issues) e indica:

- qué hiciste, qué esperabas y qué ocurrió;
- la pestaña y la versión de RevisaLab (está en **Ajustes**);
- el navegador y el sistema operativo;
- si falla una importación, la base de datos de origen y un archivo pequeño (2 o 3 registros) que reproduzca el problema.

Las incidencias son públicas: no adjuntes datos confidenciales, claves de API ni PDF protegidos por derechos de autor.

**Problemas de seguridad:** no abras una incidencia. Escribe a bapabonm@gmail.com.

**Errores estadísticos:** son la máxima prioridad. Incluye los datos y el resultado que obtienes con otro programa (metafor, RevMan, Stata).

## Proponer un cambio en el código

1. Si el cambio es grande, abre antes una incidencia para comentarlo.
2. Haz un *fork* y crea una rama.
3. Abre la carpeta con un servidor estático, por ejemplo `python -m http.server`. No hay que compilar nada.
4. Ejecuta `npm test` (Node 18 o superior).
5. Abre una *pull request* que explique qué cambia y por qué. GitHub ejecuta las pruebas automáticamente.

Criterios:

- JavaScript sin dependencias nuevas ni paso de compilación. Las librerías se alojan en `vendor/`, nunca en una CDN.
- La interfaz, en español claro.
- Los datos del usuario no salen de su navegador. Toda consulta nueva a un servicio externo debe pasar por `js/api.js` y figurar en `privacidad.html`.
- El texto que venga de archivos importados se escapa siempre antes de mostrarlo.
- Un error corregido lleva una prueba que habría fallado antes.

## Cambios en el metaanálisis

`tests/metafor.test.js` compara RevisaLab con metafor (R) con una tolerancia de 0,000001. `npm test` usa los resultados guardados en `tests/metafor/referencia.json`, así que no necesitas R. GitHub Actions vuelve a calcularlos con R en cada cambio.

Para añadir un caso, edita `tests/metafor/generar.R` y regenera la referencia:

```bash
Rscript tests/metafor/generar.R
```

Si no tienes R, descarga el archivo `referencia-metafor` que genera GitHub Actions. No edites `referencia.json` a mano. Si cambia una fórmula, actualiza también `metodos.html`.

## Licencia

Al contribuir aceptas que tu aportación se publique con la licencia [AGPL-3.0](LICENSE) del proyecto.
