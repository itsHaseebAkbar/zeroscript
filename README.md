# ZeroScript Web

A local-first visual website editor for Windows, built with HTML, CSS, JavaScript, PHP and MariaDB. Compose and edit pages on a free board or using explicit stack/grid containers; preview responsive pages and export portable website packages.

[Project website](https://itshaseebakbar.github.io/zeroscript/) (static information and demo; the editor runs locally).

Created by [Haseeb Akbar](https://itshaseebakbar.github.io/) ([GitHub profile](https://github.com/itsHaseebAkbar)).

[See genuine editor screenshots and original designs](https://itshaseebakbar.github.io/zeroscript/#showcase).

## Run locally

1. Install XAMPP with Apache, PHP 8.2 (PDO MySQL and DOM extensions) and MariaDB. The supplied launch scripts and Apache template expect the standard Windows installation at `C:\xampp`. Keep the checkout in a writable folder; no GitHub/cloud hosting or Node.js server is required.
2. Ensure local ports **80** and **3307** are free and stop conflicting Apache/MariaDB instances normally before starting. The launcher refuses to attach to unrelated processes. Do not run this alongside another active XAMPP server.
3. Run `Start-ZeroScript-Web.cmd` from the checkout. The launcher creates a loopback-only Apache configuration in the ignored `runtime/` folder and runs database setup. On first start, setup creates only the dedicated `zeroscript_web` database and limited local account. It generates a random password and writes it to ignored `runtime/db.local.php` (never commit or share it). Existing database/account conflicts without matching local config are rejected, not overwritten.
4. Open [http://localhost/zeroscript/](http://localhost/zeroscript/) in a modern Chromium browser.
5. Run `Stop-ZeroScript-Web.cmd` when finished. It checks ownership before requesting graceful shutdown. If your local MariaDB admin uses a password, supply your existing password in the current shell via `ZS_DB_ADMIN_PASSWORD` before starting setup; for shutdown use the normal authenticated local admin workflow if the script cannot authenticate. Never put credentials in source files.

The launcher uses the installed XAMPP MariaDB configuration/data directory, not a repository database dump. Back up your projects before moving installations. A fresh clone contains no projects, database, credentials, runtime configuration or private test output. Setup creates its own local account; there is no supplied secret or example password.

## Features

- Visual editing: layered nested elements, free placement, rotation, explicit responsive breakpoints, reusable components, undo/redo and revision recovery.
- Searchable widget, effect, background and motion choices; typed properties and shared design tokens. Retired navbar presets remain readable in old portable backups but are not offered for new insertion.
- Local image/video upload and per-project asset reuse, scoped HTML/CSS editing/import, local structured datasets and visitor-local cart behavior.
- Isolated responsive browser Preview and project backup/restore as a new copy.
- Static HTML/CSS/JS website ZIP export; optional Web Components packaging. Optional local PHP/MariaDB forms starter requires explicit database configuration. React/Vite source export requires its declared dependencies/build step; the generated React project has not been build-verified here.

This is a scoped local editor, not hosted SaaS, an authentication/payment provider, or a guarantee of exhaustive effect, viewport, browser or external-integration support. Generated websites are separate from the editor; do not expose the editor itself to the internet. The installation is not designed for multi-user operation.

## Developer tests

Use a modern Node.js version supporting ES modules and the native test runner (Node 22+ recommended), plus PHP from XAMPP. Source tests use synthetic projects, not live database credentials. In PowerShell, run:

```powershell
node --test --test-isolation=none tests/*.test.mjs
```

The local development evidence, screenshots, database fixtures and recovery snapshots are deliberately not distributed. No real project content is included.

## License

Original ZeroScript source is available under the MIT No Attribution (MIT-0) license. Third-party software (including your installed XAMPP components and optional generated React/Vite dependencies) remains under its respective license and is not bundled.
