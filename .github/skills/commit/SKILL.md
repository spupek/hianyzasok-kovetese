---
name: commit
description: "Create Conventional Commits commit messages for this project. Use when: the user asks to commit, write a commit message, or stage and commit changes."
argument-hint: "[optional: what the commit is about]"
---

# Commit Message Skill

Create commit messages for this project following the **Conventional Commits** specification defined in `AGENTS.md` (section 9).

## When to Use

- The user asks to commit changes
- The user asks for a commit message
- The user stages files and wants them committed

## Procedure

1. **Inspect the changes**: run `git status` and `git diff --staged` (or `git diff` if nothing is staged yet) to understand what changed. If nothing is staged, summarize the unstaged changes and ask the user whether to stage them.
2. **Choose the type** from the allowed list:
   - `feat`: a new feature
   - `fix`: a bug fix
   - `docs`: documentation only changes
   - `style`: formatting, missing semicolons, etc.; no code change
   - `refactor`: code change that neither fixes a bug nor adds a feature
   - `perf`: code change that improves performance
   - `test`: adding missing tests or correcting existing tests
   - `chore`: changes to the tooling, build process, or auxiliary tools
   - `ci`: changes to CI configuration files and scripts
   - `build`: changes that affect the build system or external dependencies
   - `revert`: reverts a previous commit
3. **Choose an optional scope** based on the affected area, e.g. `domain`, `ui`, `utils`, `app`.
4. **Write the message** in this format:

   ```
   <type>(<optional scope>): <description>

   [optional body]

   [optional footer(s)]
   ```

5. **Apply the rules**:
   - Use the imperative mood in the description ("add", not "added" or "adds").
   - Keep the first line concise (preferably under 72 characters).
   - Use the body for longer explanations, if needed.
   - Reference issues or tickets in the footer when relevant (e.g., `Closes #123`).
6. **Commit**: run `git commit` with the message. Use a multi-line message via multiple `-m` flags (first `-m` for the subject, second for the body). Never use `--no-verify` or amend existing commits unless the user explicitly asks.

## Examples

- `feat(domain): add avgWeeklyAbsence helper`
- `fix(ui): correct absence rate rendering`
- `docs: update AGENTS.md with commit conventions`
