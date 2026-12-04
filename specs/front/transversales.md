# Requisitos transversales del Front

Los tres los pidió el autor y se aplican a todas las pantallas. Se resuelven en un solo punto, para que ninguna pantalla pueda olvidarlos.

## T1 · Indicador de carga en toda petición

**Casos de uso:** cualquier acción del usuario que llame al backend (iniciar sesión, listar, consultar, crear, editar, eliminar, cargar categorías y subcategorías).

**T1.1** Dada una petición al backend, cuando se envía, entonces se muestra el indicador de carga (un `Spinner` de react-bootstrap sobre una capa que bloquea la interfaz) de inmediato, sin retardo.

**T1.2** Dado el indicador visible, cuando la petición termina, entonces desaparece, tanto si terminó bien como con un error de la API o con un fallo de red.

**T1.3** Dadas varias peticiones simultáneas, cuando termina una pero queda otra en curso, entonces el indicador sigue visible hasta que termina la última.

**T1.4** Dada ninguna petición en curso, entonces el indicador no está en la página.

**T1.5** Dado el indicador visible, entonces es accesible: tiene `role="status"` y un texto "Cargando…" para lectores de pantalla, y mientras está visible no se puede interactuar con la página (evita enviar dos veces un formulario o un borrado).

**T1.6** Dada cualquier función de la capa de API (login, listar, consultar, crear, editar, eliminar, categorías y subcategorías), cuando se llama, entonces activa el indicador mientras espera. Nadie llama a `fetch` fuera del cliente HTTP (lo impide ESLint).

## T2 · Ocultar lo que no se puede hacer

**Casos de uso:** un usuario con el rol `manager` entra al sistema; un usuario sin sesión intenta entrar a una pantalla protegida.

**T2.1** Dada la tabla de permisos, entonces el rol `admin` puede `view`, `create`, `edit` y `delete`, el rol `manager` solo puede `view`, y sin sesión no se puede nada.

**T2.2** Dado un usuario sin permiso para una acción, cuando se muestra una pantalla, entonces el botón, el enlace o la columna de esa acción **no existe en la página**: se oculta, no se deshabilita ni se oculta solo con estilos.

**T2.3** Dado un usuario sin permiso para una acción, entonces no puede llegar a ella: crear y editar son una modal sin ruta propia, y el botón que la abre no existe para él (T2.2). Si una pantalla exigiera una acción (`AuthenticatedPage action`), quien no la tiene iría al listado.

**T2.4** Dado un usuario sin sesión, cuando entra a una pantalla protegida, entonces se le redirige a `/login`.

**T2.5** Dado el rol de la sesión, entonces se obtiene del payload del JWT solo para decidir qué se muestra; la API sigue imponiendo los permisos (403).

**T2.6** Dada la matriz completa de acciones por rol, entonces cada botón restringido existe para quien tiene el permiso y no existe para quien no lo tiene.

## T3 · Todo error o mensaje en un toast

**Casos de uso:** una petición falla; el usuario completa una acción con éxito; algo inesperado ocurre en el navegador; el usuario intenta enviar un formulario incompleto.

**T3.1** Dado un error de la API (400, 401, 403, 404, 409 o 500), cuando llega la respuesta, entonces se muestra un toast `danger` con el `message` de la envoltura de error, sin que la pantalla tenga que pedirlo.

**T3.2** Dado un fallo de red, entonces se muestra un toast con "No se pudo conectar con el servidor".

**T3.3** Dado un error de la API que trae `detail` (errores inesperados), entonces el toast incluye un desplegable "Ver detalle técnico" con él, para que soporte lo identifique rápido (HU-02.10).

**T3.4** Dada una acción con éxito (iniciar y cerrar sesión, crear, actualizar y eliminar un producto), entonces se muestra un toast `success` con el texto de la tabla de textos fijos.

**T3.5** Dado un error inesperado del navegador (`error` o `unhandledrejection`), entonces se muestra un toast con "Ocurrió un error inesperado".

**T3.6** Dado un formulario con campos inválidos, cuando se intenta enviar, entonces se muestra un toast "Revisa los campos marcados", y además cada campo inválido muestra su error junto a él.

**T3.7** Dado un toast, entonces se puede cerrar con un botón; todos se cierran solos a los 4 segundos, errores incluidos; hay como máximo 4 visibles; un mensaje idéntico a uno ya visible no se duplica.

**T3.8** Dado un toast, entonces es accesible: `role="alert"`, con `aria-live` asertivo para los errores y cortés para el resto, y un botón de cierre con nombre accesible "Cerrar".

**T3.9** Dada cualquier función de la API, cuando responde con un 4xx, un 5xx o falla la red, entonces se muestra un toast. Nadie usa `alert(...)` (lo impide ESLint).
