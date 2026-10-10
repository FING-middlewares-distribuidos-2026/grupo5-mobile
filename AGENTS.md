# Repository Guidelines

## Project Structure & Module Organization

This is a React Native app built with Expo Router and TypeScript. Routes live in `src/app/`; feature UI and state live in `src/features/`; reusable UI lives in `src/components/`. Keep models, validation, and the `SocialRepository` contract in `src/domain/`, with local persistence and image access in `src/data/`. Shared colors and spacing are in `src/theme/`. Put app icons and splash images in `assets/images/`, Jest tests in `tests/`, and demo behavior notes in `docs/demo.md`.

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

The history currently has one Spanish, descriptive commit (`Primera version app movil (sin backend)`), so there is no established prefix scheme. Write short, specific commit subjects. In pull requests, explain the behavior changed, list checks run, link the relevant issue when one exists, and include screenshots for UI changes.

## Configuration & Data

The current app uses local demo data through `SocialRepository`; select a future backend adapter in `src/data/repository.ts`. Do not commit Expo tokens, signing keys, or personal credentials. See `docs/demo.md` for demo accounts and data limits.
