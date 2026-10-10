# Plaza móvil

Aplicación móvil desarrollada con React Native, Expo y TypeScript.

## Requisitos

- Node.js y npm compatibles con Expo SDK 57.
- Expo Go en un teléfono Android o iPhone, o un emulador configurado.

## Instalación y ejecución

Desde la raíz del repositorio:

```sh
npm ci
npm start
```

Escaneá el código QR con Expo Go. El teléfono y la computadora deben estar en la misma red. Si no se conectan, ejecutá `npx expo start --tunnel`. Para abrir un emulador Android, usá `npm run android`; el simulador de iOS requiere macOS.

En PowerShell, si se bloquean los scripts, usá `npm.cmd` y `npx.cmd`.

## Verificación

```sh
npm test
npm run typecheck
npm run lint
```
