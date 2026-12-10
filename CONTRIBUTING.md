# Contributing to BriefReady

Thank you for contributing! This project follows a professional build workflow to keep code quality high and releases predictable.

## Prerequisites

- Node.js 18.18 or newer
- npm (comes with Node.js)
- Git

## Getting Started

```bash
# 1. Clone the repository
git clone <repository-url>
cd zeroassume

# 2. Install dependencies
make install
# or: npm ci

# 3. Set up environment variables
cp .env.example .env.local
# Edit .env.local and add your GEMINI_API_KEY (optional for local-only mode)

# 4. Start the development server
make dev
# or: npm run dev
```

## Available Commands

| Command                                        | Description                                            |
| ---------------------------------------------- | ------------------------------------------------------ |
| `make dev` / `npm run dev`                     | Start dev server with Turbopack                        |
| `make build` / `npm run build`                 | Production build (runs typecheck + lint + tests first) |
| `make start` / `npm start`                     | Start production server                                |
| `make lint` / `npm run lint`                   | Run ESLint                                             |
| `make lint:fix` / `npm run lint:fix`           | Auto-fix lint issues                                   |
| `make typecheck` / `npm run typecheck`         | TypeScript type checking                               |
| `make test` / `npm test`                       | Run test suite once                                    |
| `make test:watch` / `npm run test:watch`       | Run tests in watch mode                                |
| `make test:coverage` / `npm run test:coverage` | Run tests with coverage                                |
| `make format` / `npm run format`               | Format code with Prettier                              |
| `make format:check` / `npm run format:check`   | Check formatting                                       |
| `make ci` / `npm run ci`                       | Full CI pipeline locally                               |
| `make clean`                                   | Remove build artifacts                                 |
| `make reset`                                   | Clean + reinstall dependencies                         |
| `make analyze`                                 | Build with bundle analyzer                             |

## Pre-Commit Hooks

This project uses **Husky** + **lint-staged**. On every commit:

1. ESLint auto-fixes staged TypeScript/JavaScript files
2. Prettier formats staged files
3. The commit proceeds only if all checks pass

To install hooks manually (runs automatically on `npm install`):

```bash
npx husky
```

## CI Pipeline

GitHub Actions runs on every push and pull request to `main`:

1. **Quality job** — TypeScript typecheck, ESLint, Prettier check, test suite
2. **Build job** — Production Next.js build (depends on quality passing)

All checks must pass before a PR can be merged.

## Pull Request Guidelines

1. Create a feature branch from `main`
2. Make your changes
3. Run `make ci` locally to verify everything passes
4. Commit — pre-commit hooks will run automatically
5. Open a pull request against `main`
6. Ensure all GitHub Actions checks are green

## Code Style

- TypeScript strict mode is enabled — no `any` without justification
- Prettier formatting with Tailwind plugin (run `npm run format` before committing)
- ESLint with Next.js core-web-vitals and TypeScript configs
- Tests use Vitest — place tests in `tests/` directory
- Environment variables go in `.env.example` (never `.env.local`)

## Security

- Never commit `.env.local` or real API keys
- Security headers are configured in `next.config.mjs`
- Report security concerns privately to the maintainers

## License

By contributing, you agree that your contributions will be licensed under the project's license.
