# Repository Guidelines

## Project Structure & Module Organization

This is a React Native app built with Expo Router and TypeScript, connected to the Spring Boot backend. Routes live in `src/app/`; feature UI and state live in `src/features/`; reusable UI lives in `src/components/`. Keep models, validation, and the `SocialRepository` contract in `src/domain/`, with the HTTP adapter, secure session storage, and image access in `src/data/`. Shared colors and spacing are in `src/theme/`. Put app icons and splash images in `assets/images/`, Jest tests in `tests/`, and setup and usage instructions in `README.md`.

## Build, Test, and Development Commands

- `npm ci`: install the locked dependency versions.
- `npm start`: start Expo and show the Expo Go QR code.
- `npm run android` / `npm run ios`: start on an available emulator or simulator; the iOS simulator requires macOS.
- `npm test`: run Jest tests serially.
- `npm run typecheck`: check TypeScript without emitting files.
- `npm run lint`: run Expo ESLint rules.
- `npm run format:check`: check Prettier formatting.

Run the last four checks before opening a pull request. For a release build, see the EAS commands and profiles in `README.md` and `eas.json`.

## Coding Style & Naming Conventions

Use TypeScript with strict types and the `@/` alias for imports from `src/`. Prettier specifies two-space indentation, single quotes, semicolons, and trailing commas; ESLint uses `eslint-config-expo`. Name React components and their files in PascalCase (for example, `PostComposer.tsx`); use camelCase for functions and data modules. Keep route filenames aligned with Expo Router conventions, including `_layout.tsx` and the `(tabs)` group.

## Testing Guidelines

Jest uses `jest-expo`; component tests use React Native Testing Library. Add behavior-focused files named `tests/*.test.ts` or `tests/*.test.tsx`. Cover validation and persistence changes at the repository layer, and user interactions at the component layer. No numeric coverage threshold is configured. Check gallery permissions, keyboard behavior, and persistence after restart on a device when those paths change.

## Commit & Pull Request Guidelines

Write short, specific commit subjects consistent with the module's history. In pull requests, explain the behavior changed, list checks run, link the relevant issue when one exists, and include screenshots for UI changes.

## Configuration & Data

The app uses the HTTP `SocialRepository` adapter selected in `src/data/repository.ts`. Configure `EXPO_PUBLIC_API_BASE_URL` through the ignored `.env.local` for Expo Go development via the PC LAN bridge on port 18080. APK builds use the private backend URL from the EAS `preview` environment. Follow the LAN setup in `README.md`; JWTs are stored with SecureStore. Do not commit Expo tokens, signing keys, or personal credentials. See `README.md` for private-network access, temporary HTTPS tunnels, and APK validation.

Never publish actual cluster or LAN IP addresses in tracked files, documentation, code, or examples. Use `<HOST_CLUSTER>` and `<IP_LAN_PC>` placeholders in documentation. Configure actual URLs only in ignored local environment files or EAS environments, and check tracked files and commits before publishing changes. Keep all `.env*` files, including examples, excluded from Git.
