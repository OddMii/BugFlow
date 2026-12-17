# BugFlow

BugFlow is a central system that lets developers detect, document, manage and analyze bugs in software projects, using automated monitoring and AI. The goal is to shorten the time it takes to find and fix bugs.

Today only the projects screen exists: a grid of project cards and a form to create or edit a project; each card can be edited or deleted. Seed data comes from a local JSON file, and changes are kept in the browser's `localStorage`. Bug tracking, monitoring, AI and server-side persistence are not built yet.

## Working rules

1. **Report changed files.** End the reply to every request with a list of the files you created, modified or deleted, with a few words on each. If nothing changed, say so.
2. **Test every feature and every bug fix.** See [Testing](#testing).
3. **Verify before finishing.** Run the type check and the tests, and report the real results, including failures.
4. **Keep this file current.** When a change affects the structure, tech stack, commands, conventions or known issues below, update this file in the same request.

## Tech stack

**Client** (`client/`)
- React 19, Create React App (`react-scripts` 5)
- TypeScript 4.9 with `strict: true`; a few CRA files are still JavaScript
- React Router 7 (`react-router-dom`)
- styled-components 6
- date-fns 4
- Vitest 5 with jsdom, React Testing Library 16, user-event 13: unit and component tests
- Playwright (Chromium): end-to-end tests
- Vite is installed only to run Vitest. The app itself is still built by `react-scripts`.

**Server** (`server/`)
- Node.js, Express 5, cors; nodemon in development
- Plain JavaScript (CommonJS), with no TypeScript and no test runner

There is no database, authentication, AI integration or state management library.

## Commands

There is no root `package.json`. Run commands inside the relevant folder.

| Folder | Command | Purpose |
|---|---|---|
| `client` | `npm run dev:client` | Dev server on port 3000, proxies API calls to port 5000 |
| `client` | `npm run build` | Production build |
| `client` | `npm run typecheck` | Type check, including the tests |
| `client` | `npm test` | Run the unit and component tests once |
| `client` | `npm run test:watch` | Same tests in watch mode |
| `client` | `npm test -- <name>` | Run only the test files whose path contains `<name>` |
| `client` | `npm run test:e2e` | End-to-end tests; starts the dev server, or reuses the one on port 3000 |
| `client` | `npx playwright install chromium` | Download the test browser, once per machine |
| `server` | `npm run dev:server` | Server on port 5000 with reload |
| `server` | `npm start` | Server without reload |

## Project structure

```
client/src/
  index.js, App.tsx       Entry point; layout (Header, Footer) around AppRoutes
  routes/                 PATHS, getProjectDetailsPath, getProjectSettingsPath and AppRoutes (the only place routes are defined)
  pages/
    ProjectsPage/         Projects screen; holds the project list state
    ProjectDetailsPage/   Project overview at /:projectId; opened by clicking a ProjectCard
    ProjectSettingsPage/  Project settings at /:projectId/settings: edit name, description and website, delete the project
    data/projects.json    Seed projects
    types/                Project and ProjectIconName types
  features/
    projects/
      component/          DeleteProject, Dialog, OverlayText, ProjectBreadcrumb, ProjectCard, ProjectDetailsHeader, ProjectForm, ProjectGrid, ProjectMenu, ProjectNotFound, ProjectOverview, ProjectPageLayout, ProjectSearch (name search box), ProjectSortMenu (sort dropdown), ProjectsEmpty ("No projects found" + Clear filters), ProjectSettings, ProjectSuccess, ProjectTabs, ProjectTags
      constants/          ProjectIcon component, technologies list, projectSortOptions (sort keys and labels)
      hooks/              useProjects (list actions), useLocalStorage, useProjectSettingsForm
      utils/              isProjectList (checks stored data), getHiddenCardPosition (places the hidden-tags card), getWebsiteLink (safe http(s) link), formatProjectDate, projectValidation (shared form rules), filterProjectsByName (name search), sortProjects (sorting, returns a copy)
  components/             Shared layout: Header (logo links to /), Footer (shows the app version, bottom right)
  styles/theme.ts         Color tokens
  utils/                  Shared pure functions (formatRelativeTime, formatAppVersion)
  images/                 Logo and project icons
client/test/              All tests
  setupTests.ts           Vitest setup: jest-dom matchers and cleanup
  unit/                   Vitest tests, in the same folder layout as src/
  e2e/                    Playwright tests
client/scripts/runVitest.mts Starts Vitest for `npm test`; fixes the Windows drive-letter case first
client/.env                REACT_APP_VERSION from package.json "version"; raise the version there and the footer follows
client/vitest.config.mts, client/playwright.config.ts
server/
  index.js                Express app; only GET /api/health
```

## Architecture

### Feature-based structure
- Each domain area gets its own folder: `features/<feature>/`. Add only the subfolders it needs: `component/`, `hooks/`, `utils/`, `constants/`, `types/`, `api/`.
- Code used by one feature stays in that feature. Move it to `src/components` or `src/utils` only when a second feature needs it.
- Pages compose features and contain no business logic.
- Dependencies go one way: pages → features → shared code. Features do not import from pages or from each other.
- Known exception: the project types and seed data live in `pages/`, so the projects feature imports from there. Do not copy this pattern.

### TypeScript
- Write all new client code in `.ts` or `.tsx`, and keep `strict` on.
- Do not use `any`, `@ts-ignore` or non-null `!`. For data of unknown shape, use `unknown` and narrow it.
- Use `import type` for types, and derive types from existing ones (`Project['name']`) instead of repeating them.
- The server is JavaScript. Before building its first real feature, propose moving it to strict TypeScript.

### Logic separate from display
- Components render and wire up events. Put state and effects with real logic in a `use<Name>` hook, and validation, calculations and formatting in pure functions.
- Network calls belong in the feature's `api/` folder, never in a component.
- `ProjectForm.tsx` still mixes validation, state and markup. Follow the rule above in new code rather than that file.

### Minimal state
- Store only what cannot be computed. Derive everything else during render, as `showNameError` does in `ProjectForm`.
- Keep state in the lowest component that needs it. Use `useEffect` only to sync with something outside React.
- Do not add a state management library without asking.

### Modular components
- One component per file, with one responsibility and a typed `Props` interface. Split a component when it takes on a second responsibility.
- Use semantic HTML, labels and ARIA attributes, as the existing form does.

## Conventions

- A component is an arrow function with a default export, in its own PascalCase folder: `ProjectCard/ProjectCard.tsx` and `ProjectCard.styled.ts`.
- Hooks are `useSomething.ts`, utilities are `camelCase.ts`, constants are `UPPER_SNAKE_CASE`.
- Styles go in the `.styled.ts` file, with colors from `styles/theme.ts`. Add a missing color to the theme instead of hard-coding it.
- No inline `style` attributes and no styling on plain `div`s in components. All styles live in `.styled.ts`; pass dynamic values (such as a computed position) to a styled component as transient props (`$top`).
- UI text and code comments are in English. Comments explain why, not what.
- Match the style of the surrounding file, and do not refactor unrelated code.
- Ask before adding a dependency.

## Testing

- **New feature:** test the main flow, validation and errors, and edge cases.
- **Bug fix:** first write a test that reproduces the bug and fails, then fix the code until it passes. Keep the test.
- **Use these tools, not Jest:**
  - Pure functions and hooks: Vitest, in `<Name>.test.ts`.
  - Components and pages: Vitest with React Testing Library, in `<Name>.test.tsx`.
  - Main user flows in a real browser: Playwright, in `client/test/e2e/<flow>.spec.ts`.
- Import `test`, `expect` and `vi` from `vitest`; they are not globals. In `test/e2e/`, import from `@playwright/test`.
- **Tests are TypeScript only.** Never create a JavaScript test file.
- Cover details and edge cases with Vitest, and keep Playwright for a few complete flows per feature.
- Run the tests with `npm test`, never `npx vitest`: from a `c:\` path (lowercase, as in VS Code terminals) a direct run now stops with a message telling you to use `npm test` (it used to fail with "Vitest failed to find the current suite").
- Every time you run the tests, also run `npm run typecheck`. Vitest and Playwright strip the types without checking them, so a test with type errors can still pass.
- All tests live in `client/test/`, never in `src/`. Put each Vitest test under `test/unit/` at the same path as the file it covers: `src/features/projects/component/ProjectForm/ProjectForm.tsx` is tested in `test/unit/features/projects/component/ProjectForm/ProjectForm.test.tsx`.
- Test what the user sees and does, not implementation details. Test pure functions directly.
- Never delete, skip or weaken a test to make the suite pass.
- The server has no test runner. Propose one when its first feature is added.

## Known issues

None. Add an item when you find one, and remove it once it is fixed.
