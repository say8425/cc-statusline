# cc-statusline

[English](../README.md) | [한국어](README.ko.md) | [日本語](README.ja.md) | [中文](README.zh.md) | Español

Línea de estado personalizada para Claude Code.

[![Claude Code](https://img.shields.io/badge/Claude_Code-D97757?style=flat&logo=claude&logoColor=white)](https://code.claude.com/docs/en/statusline)
[![npm](https://img.shields.io/npm/v/%40say8425%2Fcc-statusline?logo=npm&logoColor=%23CC3534&color=%23CC3534)](https://www.npmjs.com/package/@say8425/cc-statusline)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Bun](https://img.shields.io/badge/Bun-black?style=flat&logo=bun)](https://bun.sh)

## Instalación

Agrega lo siguiente a `~/.claude/settings.json`:

```json
{
  "statusLine": {
    "type": "command",
    "command": "bunx @say8425/cc-statusline",
    "padding": 0
  }
}
```

## Capturas de pantalla

### Solo Git diff

![scenario1_diff_only](scenario1_diff_only.png)

### Solo PR

![scenario2_pr_only](scenario2_pr_only.png)

### Git diff + PR

![scenario3_diff_pr](scenario3_diff_pr.png)

### Worktree

![worktree_diff](worktree_diff.png)

### Worktree + Métricas de Uso

![worktree_usage](worktree_usage.png)

### Métricas de Uso

![Captura de pantalla de la línea de estado con métricas de uso](usage_metrics.png)

## Características

- **Tiempo de sesión**: Tiempo transcurrido de la sesión actual
- **Costo**: Costo de la sesión en USD — oculto por defecto, usa `CC_STATUSLINE_SHOW_COST=1` para mostrarlo (ver [Configuración](#configuración))
- **Contexto**: Uso de tokens con porcentaje (codificado por colores)
- **Modelo**: Nombre del modelo en uso y reasoning effort (p. ej., `Fable 5 high`), seguido de `ultra` en sesiones ultracode
- **Git Diff**: Cantidad de archivos, inserciones, eliminaciones
- **Visor de Diff clicable**: Haz clic en `✏️` para abrir un visor de diff local en tu navegador (ver [Visor de Diff](#visor-de-diff))
- **PR URL**: Hipervínculo OSC 8 clickeable
- **Soporte de Worktree**: Muestra el nombre real del proyecto en sesiones `cc --worktree`
- **TrueColor**: Colores dinámicos basados en umbrales
- **Hora de reinicio**: Hora de reinicio del límite de 5 horas (HH:MM)
- **Uso del bloque**: Porcentaje de utilización de 5 horas
- **Temporizador de reinicio semanal**: Tiempo de reinicio del límite semanal (MM/DD(vie) HH:MM — el nombre del día sigue tu configuración regional)
- **Uso semanal**: Porcentaje de utilización de 7 días
- **Reloj**: Fecha y hora actuales en el extremo izquierdo de la tercera línea — formato configurable (ver [Reloj](#reloj))
- **Nombre de sesión**: La dirección de mención de esta sesión, mostrada como `@"nombre"` — pégala en otra sesión de Claude para enviarle mensajes a esta

## Guía de Emojis

| Emoji | Descripción                          |
| ----- | ------------------------------------ |
| 📁    | Nombre de la carpeta del proyecto (haz clic para abrir el gestor de archivos) |
| 🌲    | Nombre del worktree (haz clic para abrir la carpeta del worktree) |
| 🌿    | Rama Git actual                      |
| ⏱️    | Tiempo transcurrido de sesión        |
| 💰    | Costo de sesión en USD — oculto por defecto (ver [Configuración](#configuración)) |
| 🧠    | Uso de ventana de contexto           |
| 🤖    | Modelo actual y effort               |
| `@`   | Nombre de sesión — la dirección de mención |
| ⏳    | Hora de reinicio                     |
| 📊    | Utilización de 5 horas %             |
| ⏰    | Tiempo de reinicio semanal           |
| 📅    | Utilización de 7 días %              |
| 🕐    | Fecha y hora actuales (ver [Reloj](#reloj)) |
| ✏️    | Cambios sin confirmar (haz clic para abrir el visor de diff)                |
| 📎    | Enlace de Pull Request — estado entre corchetes (`[Open]`/`[Draft]`/`[Merged]`/`[Closed]`) más un resumen de CI entre paréntesis (`(N passed)`/`(N running)`/`(N failed)`) cuando existen checks |

## Configuración

El comportamiento por defecto se basa únicamente en el JSON que Claude Code entrega por stdin, así que no hay nada que configurar. Estas variables de entorno ajustan lo que se renderiza:

| Variable de entorno | Efecto |
| ------------------- | ------ |
| `CC_STATUSLINE_SHOW_COST=1` | Muestra el segmento de costo de sesión `💰` (oculto por defecto) |
| `CC_STATUSLINE_CLOCK_FORMAT` | Cambia el formato del reloj `🕐`, o lo oculta con un valor vacío (predeterminado: `yyyy. mm. dd(ee) hh:mm:ss`) |
| `CC_STATUSLINE_DIFF_PORT` | Cambia el puerto del visor de diff (predeterminado: `49573`) |
| `CC_STATUSLINE_DIFF_DISABLE=1` | Desactiva el visor de diff por completo |

Defínelas donde se ejecute el comando del statusline — por ejemplo en `~/.claude/settings.json`:

```json
{
  "statusLine": {
    "type": "command",
    "command": "CC_STATUSLINE_SHOW_COST=1 bunx @say8425/cc-statusline",
    "padding": 0
  }
}
```

### Reloj

Claude Code solo vuelve a ejecutar el statusline cuando hay eventos, así que el reloj se detiene mientras la sesión está inactiva. Para que los segundos sigan avanzando, define `refreshInterval` como `1`:

```json
{
  "statusLine": {
    "type": "command",
    "command": "CC_STATUSLINE_CLOCK_FORMAT='mm/dd(ee) hh:mm:ss' bunx @say8425/cc-statusline",
    "padding": 0,
    "refreshInterval": 1
  }
}
```

| Token | Significado | Ejemplo |
| ----- | ----------- | ------- |
| `yyyy`, `yy` | Año | `2026`, `26` |
| `mm` | Minutos justo después de `hh` o justo antes de `ss`; en otro caso, mes | `03` |
| `dd` | Día | `04` |
| `ee` | Nombre del día de la semana según tu configuración regional | `mié` |
| `hh` | Horas (24 horas) | `05` |
| `ss` | Segundos | `07` |

Los tokens no distinguen mayúsculas de minúsculas. Encierra entre comillas simples el texto que no deba leerse como token. Las letras sin comillas pueden leerse como tokens (`Week` contiene `ee`). Si el formato lleva comillas simples, encierra todo el valor entre comillas dobles escapadas en el JSON: `CC_STATUSLINE_CLOCK_FORMAT=\"hh'h' mm'm'\"`.

## Visor de Diff

Haz clic en `✏️` en el statusline para abrir un visor de diff local en tu navegador. El visor lo proporciona [diffdeck](https://github.com/say8425/diffdeck) ([`@say8425/diffdeck`](https://www.npmjs.com/package/@say8425/diffdeck) en npm), instalado automáticamente como dependencia de tiempo de ejecución de cc-statusline — el statusline lo inicia como un daemon en segundo plano y enlaza a él desde el punto de entrada `✏️`.

![diff_viewer](diff_viewer.png)

- **Dos modos de diff**: `Working tree` (contra HEAD) y `vs <base>` (merge-base contra la rama objetivo del PR o la rama predeterminada). Después de hacer commit, el punto de entrada se mantiene como `✏️ vs <base>` — al hacer clic, el visor se abre en modo base, así tu diff nunca desaparece a mitad de la revisión.

![diff_vs_base](diff_vs_base.png)

- **Diff de imágenes**: las imágenes binarias modificadas (png/jpg/gif/webp/avif/bmp/ico) se muestran en línea en el flujo del diff, en el mismo orden que el árbol de archivos — paneles Old/New lado a lado sobre un fondo de tablero de ajedrez, plegables como cualquier otro archivo

![image_diff](image_diff.png)
- Alternancia de vista **Unified / Split**
- **Modo Watch**: actualización automática (~2s de sondeo) que detecta cambios preservando la posición de desplazamiento
- **Árbol de archivos**: alternancia de posición izquierda/derecha, ancho ajustable arrastrando, flatten (colapsar directorios vacíos) y ocultar la barra lateral
- **Plegado de archivos**: haz clic en la cabecera de un archivo para plegarlo/desplegarlo; los lockfiles y los archivos con más de 1.500 líneas modificadas comienzan plegados
- **Búsqueda integrada** (`Cmd/Ctrl+F`): busca en todo el diff, incluidas las líneas eliminadas, con navegación entre coincidencias y resaltado
- **Copiar ruta**: pasa el cursor sobre la cabecera de un archivo para copiar su ruta relativa
- **diff-grab**: selecciona código en el diff (arrastrando el texto para una selección precisa a nivel de carácter, o con el botón `+` del margen para líneas completas), escribe un prompt y pulsa Enter — la ruta del archivo, el rango de líneas, el fragmento de código y tu prompt se copian al portapapeles, listos para pegar en un agente como Claude Code
- Alternancia para **incluir archivos sin seguimiento**

## Cómo Funciona

Casi todo lo que muestra el statusline proviene del JSON que Claude Code pasa por stdin — consulta la [documentación oficial de statusline](https://code.claude.com/docs/en/statusline) para el esquema completo. Los pocos valores que stdin no incluye se leen localmente, como se describe a continuación.

### Métricas de Uso

Claude Code pasa `rate_limits` en el JSON de stdin (CLI 2.1.80+). La línea de uso aparece automáticamente siempre que está presente, sin flags ni configuración adicional:

1. **Utilización de 5 horas** - Porcentaje de uso del bloque de facturación actual (`rate_limits.five_hour.used_percentage`)
2. **Utilización de 7 días** - Porcentaje de uso semanal (`rate_limits.seven_day.used_percentage`)
3. **Temporizador de reinicio** - Tiempo exacto de reinicio (`rate_limits.five_hour.resets_at`), formato `HH:MM`
4. **Temporizador de reinicio semanal** - Tiempo de reinicio del límite semanal (`rate_limits.seven_day.resets_at`), formato `MM/DD(día) HH:MM`. El nombre del día sigue la configuración regional que definen `LC_ALL` / `LC_TIME` / `LANG` (ej., `02/15(jue) 17:00` con `es_ES.UTF-8`, `02/15(Thu) 17:00` con `en_US.UTF-8`). Si ninguna de las tres tiene un valor utilizable (sin definir, vacío, o `C`/`POSIX`, que significan «no localizar»), se recurre a la configuración regional predeterminada del runtime (`en-US` con el Bun actual). La Terminal de macOS deja `LANG` vacío salvo que se active «Set locale environment variables on startup»

> [!NOTE]
> `rate_limits` solo está disponible para suscriptores de Claude.ai (Pro/Max) después de la primera respuesta de la API.

### Modelo y Ultracode

El nombre del modelo y el effort provienen de `model.display_name` y `effort.level` (el effort solo se envía en modelos compatibles). Ultracode no se expone en stdin, así que el statusline lee la última marca de activación o desactivación de ultracode que Claude Code escribe en el transcript de la sesión (`transcript_path`) y muestra `ultra` con cualquier nivel de effort. La marca se escribe con la siguiente solicitud, así que después de `/effort ultracode` aparece al enviar un prompt. Mientras no haya marca, se usa la clave `ultracode` de los archivos de configuración de Claude Code (managed → local del proyecto → proyecto → usuario) como valor inicial de la sesión.

### Nombre de Sesión

El nombre de sesión es la dirección que usan otras sesiones de Claude para enviarle mensajes a esta: el nombre definido con `/rename` o `claude -n`; si no, el nombre visible por defecto como `my-app-3f`. El `session_name` de stdin no puede sustituirlo: en sesiones sin nombre contiene un título generado por IA, que no es una dirección, y nunca contiene el nombre visible por defecto. Por eso el statusline lee el registro local de sesiones de Claude Code (`<CLAUDE_CONFIG_DIR o ~/.claude>/sessions`) y toma la entrada que coincide con `session_id`. El nombre siempre va entre comillas, para que los nombres con espacios o caracteres no ASCII se puedan pegar tal cual en una mención, y el segmento se oculta si el registro no tiene la sesión. No depende de `rate_limits`.

### Visor de Diff

El statusline inicia diffdeck como un daemon en segundo plano bajo demanda en `127.0.0.1:49573` cuando el repositorio tiene algo que mostrar. Las solicitudes están protegidas por token y vinculadas a localhost.

Las dos variables `CC_STATUSLINE_DIFF_*` que lo controlan están en la tabla de [Configuración](#configuración).

> [!TIP]
> Abre el visor a través del enlace `✏️` en lugar de un marcador — el enlace siempre lleva un token actualizado y garantiza que el servidor esté en ejecución.

## Dependencias

- [Bun](https://bun.sh) - Runtime de JavaScript
- [gh](https://cli.github.com) - GitHub CLI (opcional, para PR URL)

## Umbrales de Color

| Métrica          | Normal (blanco) | Advertencia (amarillo) | Crítico (rojo) |
| ---------------- | --------------- | ---------------------- | -------------- |
| Contexto %       | < 50%           | 50-80%                 | > 80%          |
| Uso del bloque % | < 50%           | 50-80%                 | > 80%          |

## Licencia

MIT
