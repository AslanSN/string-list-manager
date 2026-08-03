# Gestor de lista de strings

> 🇬🇧 [English version](README.md)

Una aplicación pequeña para gestionar una lista de cadenas de texto, construida dos
veces sobre un mismo núcleo de dominio agnóstico del framework: una en **Vanilla
TypeScript** (DOM directo) y otra en **React** — tal como sugiere la prueba original.
Mismo diseño, mismo contrato de accesibilidad, misma suite de tests para ambas.

> Reescritura desde cero de
> [la prueba que resolví en 2022](https://github.com/AslanSN/Logitravel-Technical-Proof),
> que se conserva intacta en su propio repositorio para poder leer ambos lado a lado
> como un antes/después. Enunciado y referencia de diseño:
> [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md).

![Captura de la aplicación](docs/design/design-reference.png)

## Demos en vivo

- **Vanilla TS**: <https://string-list-vanilla.vercel.app>
- **React**: <https://string-list-react.vercel.app>

Ambas se despliegan desde `master` en cada push (Vercel, un proyecto por app).

## Cómo revisar esto en ~30 minutos

Orden sugerido — todo lo demás es material de apoyo:

1. [`packages/domain/src`](packages/domain/src) (~160 líneas + tests): todas las
   reglas de negocio, y el modelo de undo que corrige el bug conceptual de la
   versión de 2022.
2. Una app de punta a punta — [`apps/vanilla/src`](apps/vanilla/src) o
   [`apps/react/src`](apps/react/src) (~300 líneas cada una) — y un vistazo a la
   otra: implementan el mismo contrato sobre el mismo dominio.
3. [`tests/ui-behavior.ts`](tests/ui-behavior.ts): una única spec de comportamiento
   que ambas apps deben pasar, incluidas sesiones solo-teclado y recuperación de foco.
4. [`e2e/`](e2e) + [`docs/adr/`](docs/adr): los gates de navegador/accesibilidad y
   las cinco decisiones que más preguntas levantarían (cada ADR son ~25 líneas).
5. `git log --oneline` se lee como la historia del desarrollo.

## Funcionalidad respecto al enunciado

- **Añadir** entradas mediante un diálogo; las entradas vacías o de solo espacios se
  rechazan con un error inline y anunciado. _(obligatorio)_
- **Seleccionar** uno o varios items — ratón o teclado — y **eliminarlos**; Delete
  está deshabilitado mientras no hay selección. _(obligatorio + multi-selección
  deseable)_
- **Doble click** sobre un item para eliminar solo ese. _(deseable)_
- **Deshacer** el último cambio con un botón dedicado. Undo revierte el último cambio
  de _contenido_; los clicks de selección quedan deliberadamente fuera del historial
  ([ADR-0004](docs/adr/0004-undo-excludes-selection.md)). _(deseable)_

## Puesta en marcha

Requiere Node ≥ 20.19 (ver `.nvmrc`).

```bash
npm install

npm run dev:vanilla   # o dev:react
npm test              # unit + integración (Vitest)
npm run test:coverage # + gate de coverage (el dominio debe mantenerse ≥95/90; hoy 100%)
npm run test:e2e      # Playwright E2E + gate de a11y, ambas apps, Chromium + Firefox
                      # (la primera vez: npx playwright install chromium firefox)
npm run verify        # el gate local completo: validate + coverage + build + e2e
```

## Arquitectura

```
packages/domain    Núcleo de dominio puro: validación, estado de la lista,
                   selección, undo. Cero dependencias; su tsconfig no incluye la
                   lib "DOM", así que la frontera dominio/UI la impone el
                   compilador, no una convención.
packages/styles    Tokens + CSS de componentes compartido por ambas UIs. Los
                   visuales de estado se anclan a atributos ARIA: un estado de
                   accesibilidad roto también se ve roto.
apps/vanilla       Sin framework: HTML semántico estático, un store observable de
                   ~25 líneas, módulos de vista pequeños, reconciliación DOM con
                   claves, delegación de eventos. ~2,3 kB de JS gzip.
apps/react         React 19: useReducer sobre el MISMO reducer de dominio, tres
                   componentes presentacionales. ~62 kB gzip.
e2e                Una única suite de Playwright para ambas apps (builds de
                   producción), más escaneos de axe-core que fallan ante
                   cualquier violación WCAG A/AA.
```

La tesis central: **las reglas de esta app no dependen del paradigma de UI.** Están
escritas una sola vez como un reducer puro sobre estado inmutable; cada UI es un
adaptador. Lo que difiere entre las dos apps es solo el renderizado y el cableado de
eventos — que es justamente la comparación interesante que la prueba invita a hacer
([ADR-0002](docs/adr/0002-shared-domain-core.md)).

**DDD, donde se gana su sitio:** las invariantes viven en el dominio (`parseItemText`
es la única fuente de verdad de "no se admiten entradas vacías" — el diálogo y el
reducer usan la misma función); la selección se modela aparte del contenido (un
`Set<ItemId>` junto a los items, no un flag dentro de cada uno — esa única decisión
de modelado es lo que hace trivial que "undo ignore la selección"); los ids se
generan en el borde porque los efectos no pertenecen al reducer. Sin repositories,
factories ni contenedores de DI: para una lista de strings serían decoración
([ADR-0005](docs/adr/0005-deliberate-simplicity.md)).

**SOLID, con honestidad:** responsabilidad única por módulo (validación /
transiciones / política de historial / un widget por fichero de vista); extensión
añadiendo acciones al reducer; interfaces de callbacks pequeñas en vez de pasar
stores; las dependencias apuntan en una sola dirección (UI → dominio, impuesto por el
compilador; los deep imports los bloquea el lint). LSP no se ejercita de forma
significativa — no hay jerarquías de subtipos, y afirmar lo contrario sería
documentación para el currículum.

## Testing

| Nivel       | Herramienta                      | Protege                                                                                                                                                                                             |
| ----------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit        | Vitest (node)                    | Reglas de dominio, escritas test-first: entradas de solo espacios, duplicados, ids desconocidos, undo sin historial, undo tras borrado múltiple, añadir tras undo, tope del historial               |
| Integración | Vitest (jsdom) + Testing Library | Una spec de comportamiento compartida que ambas apps deben pasar: flujo del diálogo, validación, estados disabled, borrado múltiple, doble click, undo, sesiones solo-teclado, recuperación de foco |
| E2E + a11y  | Playwright + axe-core            | Semántica real de `<dialog>`/foco en Chromium **y** Firefox, ambos builds de producción, más escaneos WCAG A/AA sobre el estado vacío, el poblado-con-selección y el diálogo abierto                |

- **El gate de coverage solo cubre el dominio** (95/90; hoy 100%). Un umbral global
  sobre el pegamento de UI es una métrica de vanidad — la corrección de la UI se
  asegura de forma conductual.
- **Cero `data-testid`** (lo impone `tests/conventions.test.ts`): toda query pasa por
  rol + nombre accesible, así que los tests fallan cuando falla la accesibilidad.
- El segundo motor de E2E se pagó solo de inmediato: Firefox mantiene el foco en los
  botones deshabilitados en vez de soltarlo a `<body>`, lo que dio forma al código de
  recuperación de foco.

## Accesibilidad y UX

- HTML semántico y `<dialog>` nativo (focus trap, Escape y restauración de foco los
  da la plataforma). La lista es un listbox multiselección WAI-ARIA con roving
  tabindex: flechas/Home/End mueven el foco, Space/Enter alternan la selección,
  Delete elimina la selección.
- El foco nunca queda huérfano: los borrados reenfocan a un vecino superviviente y,
  cuando no queda nada razonable (lista vaciada, un botón que se deshabilita a sí
  mismo), el foco se recupera en Add.
- La selección no es solo color (marca de verificación + `aria-selected`); los
  resultados se anuncian vía `aria-live`; tamaños en `rem` (compatibles con zoom);
  `prefers-reduced-motion` respetado; las entradas largas hacen wrap dentro de la
  lista scrollable en vez de romper el layout.

## Seguridad

La entrada del usuario es texto, nunca markup: `textContent` en vanilla, el escapado
por defecto de React, y ningún `innerHTML` en código de producción — más un test en
ambas apps que inyecta `<img onerror=…>` y comprueba que se renderiza inerte.
Dependencias de runtime: `react` y `react-dom`, solo en la app React.

## Limitaciones y trade-offs

- **Sin persistencia** y **sin redo** — el enunciado no pide ninguna de las dos; las
  costuras existen (el estado es un valor serializable, el historial ya es una pila).
- **Se permiten duplicados** — el enunciado no los prohíbe; esa es exactamente la
  razón de que los items tengan id en vez de compararse por texto.
- El flujo de alta vive en un modal por fidelidad al diseño de referencia; un input
  inline ahorraría un click
  ([ADR-0003](docs/adr/0003-add-dialog-design-fidelity.md)).
- jsdom aún no implementa los métodos de `<dialog>`, así que los tests de integración
  llevan un pequeño shim documentado; Playwright cubre el elemento real.

## Proceso de desarrollo

Esta prueba la resolví a mano en 2022. En lugar de repetirme, esta reescritura
muestra cómo entrego software hoy: un flujo aumentado con IA (Claude Code) bajo mi
dirección — yo fijo la arquitectura, los quality gates y los criterios de aceptación;
cada decisión está documentada en los ADRs y puedo defender cada una. Los trailers de
los commits lo reflejan con transparencia. La estrategia de testing replica la que
construí y operé en producción con mi último equipo.

## Architecture Decision Records

| ADR                                                    | Decisión                                                                            |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| [0001](docs/adr/0001-typescript-in-the-vanilla-app.md) | TypeScript en la app "Vanilla JS" — vanilla significa sin framework, no sin tooling |
| [0002](docs/adr/0002-shared-domain-core.md)            | Un núcleo de dominio compartido bajo dos UIs                                        |
| [0003](docs/adr/0003-add-dialog-design-fidelity.md)    | Flujo de alta en un diálogo modal (fidelidad al diseño)                             |
| [0004](docs/adr/0004-undo-excludes-selection.md)       | El historial de undo excluye los cambios de selección                               |
| [0005](docs/adr/0005-deliberate-simplicity.md)         | Lo que deliberadamente NO se usó                                                    |
