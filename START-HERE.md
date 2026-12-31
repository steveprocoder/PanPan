# Start here (for the team, not for Claude Code)

This folder sets up the PanPan repository for building with Claude Code. It holds the rules, the architecture, the design system and the references Claude Code needs. Claude Code then builds the app into the same repository.

## What's in it

| File or folder | What it does |
|---|---|
| `CLAUDE.md` | The rules. Claude Code reads it at the start of every session. |
| `AGENTS.md` | Points other AI tools (Copilot, Cursor, ChatGPT) at the same rules. |
| `ARCHITECTURE.md` | The file structure, who owns which folders, how features plug together, the data layer and the build phases. |
| `design-system/` | The locked design system: `panpan.css`, `screens.css`, the logo, and `CLAUDE.md` with the design rules for JavaScript. |
| `_reference/` | Read-only inputs: the class diagram as text and the latest prototype. |
| `prompts/` | The prompts to paste into Claude Code, starting with `PROMPT-PHASE-0.md`. Local only: git ignores this folder. |
| `.gitignore` | Keeps keys, secrets and system files out of the repository. |

## 1. Put the kit into the repository

In Command Prompt, once GitHub SSH works (README, "GitHub SSH Setup on Windows"):

```cmd
git clone git@github.com:steveprocoder/PanPan.git
cd PanPan
git checkout -b feature/claude-code-setup
```

Copy everything inside this kit's `panpan` folder into the `PanPan` folder, next to `README.md` (the kit has no README, so nothing is overwritten). Then:

```cmd
git add .
git status
git commit -m "Add architecture, design system and Claude Code setup"
git push -u origin feature/claude-code-setup
```

Open a pull request on GitHub and merge it once the team has looked. From then on everyone's Claude Code reads the same rules.

**If SSH times out on the Dyson network** (port 22 blocked), GitHub also accepts SSH over port 443. Add this to `%USERPROFILE%\.ssh\config` in place of the `github.com` block, then run `ssh -T git@github.com` again:

```text
Host github.com
    HostName ssh.github.com
    Port 443
    User git
    IdentityFile ~/.ssh/id_ed25519_github
    IdentitiesOnly yes
```

## 2. Run Phase 0

```cmd
git checkout main
git pull
git checkout -b feature/phase-0-scaffold
```

1. Install the **Live Server** extension in VS Code (no admin rights needed). ES modules need it.
2. Open Claude Code in the `PanPan` folder and paste the whole of `prompts/PROMPT-PHASE-0.md`. It starts in plan mode: read its plan before you approve it.
3. When it reports back, check:
   - `index.html` opens in Live Server with no console errors
   - `tools/design-check.html` shows 0 problems
   - `tools/test-runner.html` passes
   - its list of assumptions and inconsistencies
4. Push the branch and open a pull request. Then move on to Phase 1 (`ARCHITECTURE.md`, section 9), one branch per phase.

## The class diagram

- The module does not allow AI-generated UML diagrams, so the class diagram is drawn by hand in draw.io by the team. `CLAUDE.md` tells AI tools never to create or edit diagrams.
- `_reference/class-diagram/class-diagram.md` is a text description for AI tools, made from V2 plus the agreed V3 changes. It is an input for code, not a diagram.
- When the hand-made V3 is finished, check the text file against it and correct any difference. If the module guidance is unclear about AI-written text descriptions of a diagram, ask the module leader.

## When something changes

- **Class diagram:** update it by hand, update `class-diagram.md` to match, and tell Claude Code which classes changed.
- **Design:** change `design-system/panpan.css` following its header rules. Every screen picks it up.
- **Prototype:** replace the files in `_reference/prototype/` and re-extract the two logic files.

## Open question

The prototype gained a first-run **Intro** flow (5 screens) on 13 December. It is not on the class diagram, so Claude Code won't build it. Add it to the diagram (for example an `IntroView` and `IntroController`) when the group decides it belongs in the build.
