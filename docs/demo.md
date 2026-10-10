# Demo móvil: datos simulados y límites

Este documento se creó antes del código de la app. `grupo5-mobile` es un proyecto React Native independiente de `grupo5-webapp`.

## Cuentas y datos

La primera versión incluye tres cuentas ficticias: `alex`, `luna` y `nico`, todas con contraseña `demo12345`. El login identifica al autor dentro de esta demo; no autentica personas reales. No se deben ingresar credenciales personales. El feed arranca con publicaciones de ejemplo y luego permite crear publicaciones propias. Los datos se comparten entre las cuentas del mismo dispositivo, pero no se sincronizan entre dispositivos.

La sesión, los perfiles y los posteos nuevos se guardan localmente con AsyncStorage. El cierre de sesión conserva perfiles y posteos; borrar los datos de la aplicación restablece la demo. La foto elegida desde la galería se copia al almacenamiento persistente de la app. Si se desinstala la app, también se pierden esos archivos.

## Reglas de la demo

Cada publicación admite texto, una imagen o ambos. Se rechazan publicaciones sin contenido. El máximo es de 500 puntos de código Unicode; si se supera, aparece un mensaje y no se publica. Cada tarjeta muestra el nick y la foto actual del autor, o un avatar con iniciales. El perfil permite elegir, reemplazar o quitar la foto. Al salir se descarta el borrador.

## Sustitución futura por Spring Boot

Las pantallas utilizan un contrato `SocialRepository` para sesión, login, logout, listado y creación de posteos, y actualización del avatar. La implementación local se selecciona en un único punto para poder sustituirla por una implementación HTTP. El backend tendrá que validar credenciales y longitud de publicaciones, autorizar operaciones y almacenar imágenes; los identificadores locales y las URI de archivos del dispositivo no son identificadores ni URL remotas. La sesión demo no es un token real.

Esta versión no incluye registro, likes, comentarios, seguidores ni notificaciones. La conexión a Spring Boot queda para una iteración posterior.
