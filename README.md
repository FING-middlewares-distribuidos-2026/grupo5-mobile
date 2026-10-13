# Plaza móvil

Aplicación React Native / Expo conectada al backend Spring Boot desplegado en Kubernetes. Comparte cuentas y publicaciones con la web.

## Desarrollo

Usar Node.js 22 (22.13 o posterior), npm y Expo Go compatible con SDK 57.

```sh
npm ci
cp .env.example .env.local
npm start
```

La dirección de ejemplo es `http://<HOST_CLUSTER>:8080/api/v1`. El dispositivo también debe tener acceso a esa red privada, directamente o mediante la red ZeroTier del proyecto. Que la PC tenga acceso no implica que el teléfono lo tenga.

Si necesitás el túnel del servidor de desarrollo de Expo, usá `npx expo start --tunnel`. Ese túnel transporta el bundle de desarrollo; **no publica la API**. Un APK instalado no necesita Metro ni una PC con Expo abierto.

## Funcionalidad

- Ingreso con email y contraseña y registro de cuentas reales.
- JWT guardado en SecureStore, restauración contra `/usuarios/me` y cierre de sesión al expirar. El backend no tiene renovación de tokens; es necesario ingresar nuevamente.
- Feed paginado de 20 publicaciones, refresco y carga de páginas adicionales.
- Publicaciones con texto, imagen o ambos; imágenes autenticadas mediante la API y caché temporal.
- Perfil con nombre, email e iniciales. El backend actual no permite editar avatares.

Las imágenes aceptadas son JPG, PNG, WEBP y GIF, hasta 10 MB por defecto en el backend. HEIC debe convertirse antes de seleccionarlo.

El límite de texto sigue las 500 unidades UTF-16 que valida Spring: un emoji puede ocupar dos unidades.

## Probar fuera de la red privada

El puente será:

```text
APK con datos móviles → HTTPS del túnel → PC con acceso por ZeroTier → Kubernetes
```

La PC debe permanecer encendida, con ZeroTier conectado y el proceso del túnel activo. El teléfono no necesita ZeroTier cuando utiliza la URL HTTPS pública. El túnel hace accesible temporalmente la API; la autenticación JWT continúa protegiendo las operaciones existentes.

### Cloudflare Quick Tunnel

Instalar `cloudflared` siguiendo la [documentación oficial](https://developers.cloudflare.com/tunnel/downloads/) y agregarlo al `PATH`.

```sh
cloudflared tunnel --url http://<HOST_CLUSTER>:8080
```

Copiar la URL HTTPS mostrada y comprobar:

```sh
curl https://TU-TUNEL.trycloudflare.com/actuator/health/liveness
```

Debe devolver `{"status":"UP"}`. Para la app, usar `https://TU-TUNEL.trycloudflare.com/api/v1`.

La URL cambia cuando se crea un nuevo túnel y deja de servir cuando se detiene el proceso. No requiere cuenta ni dominio. Evitar el modo `--allowed-mail`: requiere una interacción de navegador que el cliente móvil de esta app no implementa. [Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/).

Si aparece `lookup api.trycloudflare.com ... no such host`, hay un problema con el resolver DNS de la PC, anterior a la conexión con Kubernetes. Usar otro DNS para ese proceso o la alternativa SSH siguiente.

### Alternativa HTTPS por SSH

Si Cloudflare no puede crear el túnel:

```sh
ssh -o ServerAliveInterval=30 -o ExitOnForwardFailure=yes -R 80:<HOST_CLUSTER>:8080 nokey@localhost.run
```

La primera vez SSH pide confirmar la clave del host. Usar la URL **HTTPS** que imprime el servicio, agregar `/api/v1` para la app y mantener la terminal abierta. También es una dirección temporal. [Documentación de localhost.run](https://localhost.run/docs/http-tunnels/).

Si la IP deja de estar disponible pero la PC conserva acceso a Kubernetes, en otra terminal puede usarse:

```sh
kubectl -n twitter port-forward service/twitter-backend 8081:8080
```

En ese caso, el destino del túnel será `http://127.0.0.1:8081` para Cloudflare, o `80:127.0.0.1:8081` para SSH.

## Generar un APK con la URL elegida

La URL se incorpora al bundle al compilar. Cambiar `.env.local` **no cambia un APK ya instalado**. Una nueva URL de túnel requiere generar e instalar otro APK; conviene mantener el mismo túnel activo desde el build hasta terminar las pruebas.

El perfil `preview` de `eas.json` genera un APK y usa el entorno EAS `preview`. Configurar la variable en EAS, porque los archivos locales ignorados no se suben al build remoto:

```sh
npx eas-cli@latest login
npx eas-cli@latest env:set --environment preview --name EXPO_PUBLIC_API_BASE_URL --value https://TU-TUNEL.trycloudflare.com/api/v1 --visibility plaintext
npx eas-cli@latest build --platform android --profile preview
```

Para generar un APK destinado a la red privada, usar `http://<HOST_CLUSTER>:8080/api/v1` como valor. Android está configurado para aceptar HTTP, necesario para esa dirección académica. El túnel utiliza HTTPS.

Para probar con Expo Go, cambiar la variable en `.env.local` y recargar completamente la app. Si existe una variable del mismo nombre exportada en la terminal, esa variable puede tener precedencia. [Variables de Expo](https://docs.expo.dev/guides/environment-variables/) y [gestión de variables EAS](https://docs.expo.dev/eas/environment-variables/manage/).

## Verificación

```sh
npm test
npm run typecheck
npm run lint
npm run format:check
npx expo export --platform android
```

Comprobación en un APK instalado, con Wi-Fi apagado y datos móviles:

1. Abrir la URL de salud HTTPS del túnel desde el navegador del teléfono.
2. Crear una cuenta desde la app, cerrar sesión e ingresar otra vez.
3. Publicar texto, imagen sola y texto con imagen. Confirmar que aparecen al actualizar la web.
4. Crear una publicación desde la web y refrescar el feed móvil.
5. Cargar más páginas si hay más de 20 publicaciones.
6. Reiniciar la app y comprobar la sesión. Con JWT vencido debe volver al ingreso.
7. Detener el túnel y comprobar que se informa el error de conexión y se conserva el borrador. Reiniciarlo implica una nueva URL y otro APK.

Nunca agregar contraseñas, JWT o tokens de Expo a variables `EXPO_PUBLIC_` ni a Git. Las URLs son configuración pública.
