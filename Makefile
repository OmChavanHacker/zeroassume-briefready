# BriefReady — Professional Build Workflow
# Run `make <target>` from the project root.

.PHONY: help install dev build start lint typecheck test test:watch format format:check ci clean reset analyze

help: ## Show this help message
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies with clean lockfile
	npm ci

dev: ## Start development server
	npm run dev

build: ## Production build (runs typecheck, lint, tests first)
	npm run prebuild
	npm run build

start: ## Start production server
	npm start

lint: ## Run ESLint
	npm run lint

lint:fix: ## Run ESLint with auto-fix
	npm run lint -- --fix

typecheck: ## Run TypeScript type checking
	npm run typecheck

test: ## Run test suite once
	npm test

test:watch: ## Run tests in watch mode
	npm test -- --watch

test:coverage: ## Run tests with coverage report
	npm test -- --coverage

format: ## Format all files with Prettier
	npm run format

format:check: ## Check formatting without writing
	npm run format:check

ci: ## Run full CI pipeline locally (typecheck + lint + test + build)
	npm run ci

clean: ## Remove build artifacts
	rm -rf .next out build coverage .turbo

reset: ## Clean slate: clean + reinstall
	$(MAKE) clean
	$(MAKE) install

analyze: ## Build with bundle analyzer
	ANALYZE=true npm run build
