# Twitter móvil

Aplicación React Native / Expo conectada al backend Spring Boot desplegado en Kubernetes. Comparte cuentas y publicaciones con la web.

## Desarrollo con Expo Go en la red local

Usar Node.js 22 (22.13 o posterior), npm y Expo Go compatible con SDK 57. El teléfono debe estar conectado al mismo router que la PC. La PC debe mantener su acceso al cluster mediante ZeroTier y tener `kubectl` configurado.

Desde el repositorio móvil, instalar dependencias:

```sh
npm ci
```

Crear `.env.local` con la dirección del puente local, incluyendo `/api/v1`:

```dotenv
EXPO_PUBLIC_API_BASE_URL=http://<IP_LAN_PC>:18080/api/v1
```

Los archivos `.env*`, incluidos los ejemplos, están excluidos de Git. `<IP_LAN_PC>` es un placeholder: reemplazarlo localmente por la IP de la PC que ejecute el puente. Las direcciones reales de la PC y del cluster se configuran fuera de Git; nunca deben publicarse en documentación, código ni ejemplos.

En una terminal, levantar el puente al servicio de Kubernetes:

```sh
read -r -p "IP local de la PC: " PC_LAN_IP
kubectl -n twitter port-forward --address "$PC_LAN_IP" service/twitter-backend 18080:8080
```

En otra terminal, desde el repositorio móvil, iniciar Expo anunciando la IP local:

```sh
read -r -p "IP local de la PC: " PC_LAN_IP
REACT_NATIVE_PACKAGER_HOSTNAME="$PC_LAN_IP" npx expo start --lan
```

Escanear el QR con Expo Go. También puede ingresarse `exp://<IP_LAN_PC>:8081` en Expo Go. Mantener abiertas ambas terminales durante las pruebas.

El puerto `18080` se utiliza para la API y el `8081` para Expo. El recorrido de las solicitudes es:

```text
Expo Go en el teléfono → IP local de la PC:18080 → Kubernetes
```

Si existe una variable `EXPO_PUBLIC_API_BASE_URL` exportada en la terminal, quitarla con `unset EXPO_PUBLIC_API_BASE_URL` antes de iniciar Expo para que use `.env.local`. Después de cambiar la URL, recargar completamente la app. [Variables de Expo](https://docs.expo.dev/guides/environment-variables/).

Para comprobar la conexión, abrir desde la PC y desde el navegador del teléfono:

```text
http://<IP_LAN_PC>:18080/actuator/health/liveness
```

Debe devolver `{"status":"UP"}`. Si el teléfono no llega, revisar que esté en la misma red, que el router permita comunicación entre clientes y que el firewall permita los puertos `18080` y `8081` desde la red local.

Si el pod del backend se reinicia, puede ser necesario volver a ejecutar `kubectl port-forward`.

## Funcionalidad

- Ingreso con email y contraseña y registro de cuentas reales.
- JWT guardado en SecureStore, restauración contra `/usuarios/me` y cierre de sesión al expirar. El backend no tiene renovación de tokens; es necesario ingresar nuevamente.
- Feed paginado de 20 publicaciones, refresco y carga de páginas adicionales.
- Publicaciones con texto, imagen o ambos; imágenes autenticadas mediante la API y caché temporal.
- Perfil con nombre, email e iniciales. El backend actual no permite editar avatares.

Las imágenes aceptadas son JPG, PNG, WEBP y GIF, hasta 10 MB por defecto en el backend. HEIC debe convertirse antes de seleccionarlo.

El límite de texto sigue las 500 unidades UTF-16 que valida Spring: un emoji puede ocupar dos unidades.

## APK conectado directamente al servidor

La aplicación se muestra como **Twitter**. Para actualizar el nombre en el lanzador de Android hay que generar e instalar un nuevo APK. Los identificadores de la aplicación y del almacenamiento se conservan para mantener la compatibilidad con la instalación y las sesiones actuales. Los cambios de interfaz se pueden probar en Expo Go.

El APK obtiene la URL del backend desplegado en el cluster de Kubernetes mediante `EXPO_PUBLIC_API_BASE_URL`, configurada en el entorno de EAS utilizado por el build. El formato de referencia es `http://<HOST_CLUSTER>:8080/api/v1`; `<HOST_CLUSTER>` es un placeholder, no una dirección real. El teléfono que ejecute ese APK debe tener acceso a la red privada del backend, directamente o mediante ZeroTier. Un APK instalado funciona independientemente del servidor de desarrollo de Expo.

El perfil `preview` de `eas.json` genera un APK y utiliza el entorno EAS `preview`. Configurar allí la URL privada antes del próximo build, ingresándola cuando el comando la solicite. La URL debe incluir `/api/v1`; no guardarla en archivos versionados:

```sh
npx eas-cli@latest login
read -r -p "URL del backend del cluster (incluyendo /api/v1): " BACKEND_BASE_URL
npx eas-cli@latest env:set --environment preview --name EXPO_PUBLIC_API_BASE_URL --value "$BACKEND_BASE_URL" --visibility plaintext
npx eas-cli@latest build --platform android --profile preview
```

El build remoto usa la variable de EAS; `.env.local` está ignorado y no se sube. La URL se incorpora al bundle al compilar: cambiar la variable de EAS no modifica un APK instalado. Para reemplazar un APK que apunta a un túnel público hay que generar e instalar uno nuevo. Las pruebas con Expo Go se realizan sin generar un APK. [Gestión de variables EAS](https://docs.expo.dev/eas/environment-variables/manage/).

Android está configurado para aceptar HTTP, necesario para acceder al backend y al puente local.

## Verificación

```sh
npm test
npm run typecheck
npm run lint
npm run format:check
```

Comprobaciones en Expo Go:

1. Abrir la URL de salud del puente desde el navegador del teléfono.
2. Abrir la app mediante el QR, crear una cuenta, cerrar sesión e ingresar nuevamente.
3. Publicar texto, imagen sola y texto con imagen; comprobar los resultados desde la web.
4. Crear una publicación desde la web y refrescar el feed móvil.
5. Cargar más páginas cuando haya más de 20 publicaciones.
6. Reiniciar la app y comprobar la sesión; con JWT vencido debe volver al ingreso.
7. Detener el puente y comprobar el mensaje de conexión y la conservación del borrador; volver a iniciarlo y reintentar.

Nunca agregar contraseñas, JWT o tokens de Expo a variables `EXPO_PUBLIC_` ni a Git. Las URLs se configuran localmente o en EAS.
