# RevisaLab — © 2026 Brayan Alejandro Pabón Martinez — SPDX-License-Identifier: AGPL-3.0-only
# Calcula con metafor los valores de referencia del motor de metaanálisis.
# Uso:  Rscript tests/metafor/generar.R [salida.json]
# Los datos salen de los paquetes metadat/metafor: no se transcriben a mano.
suppressPackageStartupMessages({ library(metafor); library(jsonlite) })
args <- commandArgs(trailingOnly = TRUE)
salida <- if (length(args)) args[1] else "tests/metafor/referencia.json"
# metafor detiene REML en 1e-5 por defecto: se afina para poder comparar a 1e-6
# (tolerancia proporcional a la escala de los datos, para que el algoritmo converja)
control_reml <- function(yi) list(threshold = 1e-10 * max(1, var(yi)), maxiter = 10000)

ajustar <- function(yi, vi, metodo, hk = FALSE) {
  if (metodo %in% c("REML", "DL")) {
    ctrl <- if (metodo == "REML") control_reml(yi) else list()
    rma(yi, vi, method = metodo, test = if (hk) "knha" else "z", control = ctrl)
  } else rma(yi, vi, method = "FE")
}
resumen <- function(r, aleatorio) {
  o <- list(k = r$k, mu = as.numeric(r$beta), se = r$se, z = r$zval, p = r$pval,
            lo = r$ci.lb, hi = r$ci.ub, tau2 = r$tau2, Q = r$QE, pQ = r$QEp)
  if (aleatorio && r$k >= 3) { # intervalo de Higgins et al. (2009): t con k - 2 gl
    h <- qt(.975, r$k - 2) * sqrt(r$tau2 + r$se^2); o$pil <- o$mu - h; o$pih <- o$mu + h
  }
  o
}
caso <- function(nombre, tipo, medida, filas, yi, vi, grupo = NULL) {
  yi <- as.numeric(yi); vi <- as.numeric(vi)
  if (!is.null(grupo)) filas$subgroup <- as.character(grupo)
  usar <- !is.na(yi) & !is.na(vi)
  y <- yi[usar]; v <- vi[usar]
  modelos <- list(REML = resumen(ajustar(y, v, "REML"), TRUE), DL = resumen(ajustar(y, v, "DL"), TRUE),
                  HK = resumen(ajustar(y, v, "REML", TRUE), TRUE), FE = resumen(ajustar(y, v, "FE"), FALSE))
  out <- list(nombre = nombre, type = tipo, measure = medida, rows = filas,
              yi = yi, vi = vi, modelos = modelos)
  if (length(y) >= 3) {
    e <- regtest(y, v, model = "lm")
    out$egger <- list(t = as.numeric(e$zval), p = as.numeric(e$pval), df = as.numeric(e$dfs))
    out$loo <- lapply(seq_along(y), function(i) { r <- ajustar(y[-i], v[-i], "REML"); list(mu = as.numeric(r$beta), se = r$se, tau2 = r$tau2) })
  }
  if (!is.null(grupo)) { # tau2 propia de cada subgrupo y contraste entre subgrupos
    g <- as.character(grupo)[usar]
    rs <- lapply(unique(g), function(x) ajustar(y[g == x], v[g == x], "REML"))
    m <- sapply(rs, function(r) as.numeric(r$beta)); s <- sapply(rs, function(r) r$se)
    b <- rma(m, s^2, method = "FE")
    out$sub <- list(grupos = unique(g), mu = m, se = s, Qb = b$QE, p = b$QEp)
  }
  out
}
binario <- function(nombre, d, medida, grupo = NULL) {
  es <- escalc(measure = medida, ai = d$ai, n1i = d$n1i, ci = d$ci, n2i = d$n2i, drop00 = medida != "RD")
  caso(nombre, "bin", medida, data.frame(e1 = d$ai, n1 = d$n1i, e2 = d$ci, n2 = d$n2i), es$yi, es$vi, grupo)
}
continuo <- function(nombre, d, medida) {
  es <- escalc(measure = medida, m1i = d$m1i, sd1i = d$sd1i, n1i = d$n1i, m2i = d$m2i, sd2i = d$sd2i, n2i = d$n2i)
  caso(nombre, "cont", medida, data.frame(m1 = d$m1i, sd1 = d$sd1i, n1 = d$n1i, m2 = d$m2i, sd2 = d$sd2i, n2 = d$n2i), es$yi, es$vi)
}

b <- dat.bcg
bcg <- data.frame(ai = b$tpos, n1i = b$tpos + b$tneg, ci = b$cpos, n2i = b$cpos + b$cneg)
niel <- dat.nielweise2007
norm <- dat.normand1999
hs <- dat.hackshaw1998
hy <- as.numeric(hs$yi); hv <- as.numeric(hs$vi); z <- qnorm(.975)

casos <- list(
  binario("dat.bcg · RR, subgrupos por asignación", bcg, "RR", b$alloc),
  binario("dat.bcg · OR", bcg, "OR"),
  binario("dat.bcg · RD", bcg, "RD"),
  binario("dat.bcg · RR, solo 2 estudios", bcg[1:2, ], "RR"),
  binario("dat.bcg · RR, solo 3 estudios", bcg[1:3, ], "RR"),
  binario("dat.nielweise2007 · OR, celdas con cero", niel, "OR"),
  binario("dat.nielweise2007 · RR, celdas con cero", niel, "RR"),
  continuo("dat.normand1999 · MD", norm, "MD"),
  continuo("dat.normand1999 · SMD", norm, "SMD"),
  caso("dat.hackshaw1998 · OR desde IC 95 %", "gen", "OR",
       data.frame(est = exp(hy), lo = exp(hy - z * sqrt(hv)), hi = exp(hy + z * sqrt(hv))), hy, hv)
)
ref <- list(metafor = as.character(packageVersion("metafor")), metadat = as.character(packageVersion("metadat")),
            R = as.character(getRversion()), casos = casos)
write_json(ref, salida, auto_unbox = TRUE, digits = NA, na = "null", pretty = TRUE)
cat("Referencia escrita en", salida, "con metafor", ref$metafor, "\n")
