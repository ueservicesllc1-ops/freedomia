# Informe de desarrollo — Freedom AI · 15 abril 2026

Este documento resume la aplicación, el trabajo realizado en la sesión del 15/04/2026 y propuestas para continuar. **Búsqueda rápida mañana:** abre `docs/informe-desarrollo-2026-04-15.md` o busca en el repo `informe-desarrollo-2026-04-15`.

---

## 1. Qué es la aplicación

**Freedom AI** (`freedomia`, v0.1.0) es una aplicación web construida con **Next.js 16** (App Router), **React 19** y **Tailwind CSS 4**. Combina:

- **Chat con IA** (Anthropic y otros proveedores según configuración), con historial y agentes.
- **Experiencia tipo IDE** en la ruta `/chat`: explorador de archivos del proyecto, editor **Monaco** (mismo nivel que VS Code en editor), panel inferior (terminal simulado / búsqueda / salida / problemas), paleta de comandos, atajos de teclado y menús de barra superior (Archivo, Editar, Selección, **View**, **Go**, **Run**, más Terminal y Ayuda como placeholders).

**Objetivo de producto:** trabajar código y conversar con el modelo en un solo flujo, con sensación cercana a Cursor/VS Code.

**Stack relevante:** Firebase (auth), APIs propias bajo `/api`, lectura/escritura de archivos del workspace en servidor (según flags de entorno), terminal por API (`exec` one-shot, no PTY completo).

---

## 2. Qué se hizo hoy (resumen técnico)

### 2.1 Menús y contextos

- Menús **View**, **Go** y **Run** con estilo oscuro tipo VS Code/Cursor, atajos visibles y acciones registradas desde la página `/chat` vía contextos React (`IdeViewProvider`, `IdeGoProvider`, `IdeRunProvider`, etc.).
- **View:** paleta, explorador, paneles, minimapa, word wrap, etc.
- **Go:** navegación atrás/adelante, quick open (Ctrl+P / Ctrl+T), símbolos en workspace, comandos Monaco (definición, referencias, línea, problemas, etc.), cambios Git vía `GET /api/ide/git/hunks`, integración con chat (“añadir símbolo”).
- **Run:** depuración “ligera”: ejecutar comando según `launch.json` (o plantilla por defecto), parar con `AbortSignal`, reinicio, breakpoints visuales en el margen (F9 / clic), habilitar/deshabilitar/eliminar, `launch.json` (abrir + añadir configuración si escritura habilitada), enlace a marketplace de debuggers.

### 2.2 Terminal y API

- `POST /api/terminal/exec` con `signal: request.signal` (abort al parar), timeout ampliado para sesiones largas.
- Panel de terminal con `ref` imperativo (`appendLine`, `runCommand` con `AbortSignal`).

### 2.3 Otros

- **Breakpoints:** decoraciones Monaco (`globals.css` clases `.ide-bp-active` / `.ide-bp-disabled`); no sustituyen un depurador real (no pausan Node en el navegador).
- **`.env.local` (local, no versionado):** `TERMINAL_EXEC_ENABLED=true` y `IDE_FILE_WRITE_ENABLED=true` para terminal y escritura de `launch.json`.
- **Git:** commit `4fa94b5` en `main` y push a `origin` (`.env.local` no se sube por `.gitignore`).

---

## 3. Limitaciones conocidas (para no sorprenderse mañana)

- El terminal **no es un PTY completo**; son comandos one-shot en el cwd del servidor.
- Los **breakpoints** son visuales (y metadatos en sesión); no hay protocolo DAP ni pausa real del proceso sin integrar un depurador.
- **Go → Step / Continue** con depuración real: deshabilitados hasta tener adaptador de depuración.
- **Run** depende de `TERMINAL_EXEC_ENABLED`; escritura de `.vscode/launch.json` de `IDE_FILE_WRITE_ENABLED`.

---

## 4. Recomendaciones para mañana (prioridad sugerida)

1. **Despliegue / CI:** definir en el hosting (Vercel u otro) variables equivalentes a `TERMINAL_EXEC_ENABLED` / `IDE_FILE_WRITE_ENABLED` solo si el entorno es seguro; en producción suele ir todo en `false` o restringido.
2. **Documentación de usuario:** una página corta en `/settings` o docs internos explicando menús Run/View y requisitos de `.env`.
3. **Depuración real (opcional, grande):** evaluar integración futura con inspector Node o DAP (alcance fuera de un día).
4. **Pruebas:** smoke tests E2E para `/chat` (abrir menú, ejecutar comando mock si el entorno no tiene terminal).
5. **Menús Terminal y Help:** sustituir botones placeholder por acciones reales (p. ej. panel terminal, enlaces a docs).
6. **Persistencia de breakpoints:** `localStorage` o snapshot del workspace para no perderlos al recargar.
7. **Seguridad:** revisar lista blanca de comandos en `terminal/exec` si se amplía el uso.

---

## 5. Cómo retomar este informe

- Ruta del archivo: **`docs/informe-desarrollo-2026-04-15.md`**
- En Cursor/VS Code: buscar `informe-desarrollo-2026-04-15` o `INFORME`.
- Rama y último commit conocido en esta sesión: **`main`**, commit **`4fa94b5`**.

---

*Generado automáticamente como parte del seguimiento de desarrollo del 15 de abril de 2026.*
