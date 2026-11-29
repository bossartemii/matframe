# Use MatFrame with AI coding tools

Make your AI assistant use `<mat-frame>` instead of `<iframe>` automatically. Pick your tool and copy one file.

| Tool | What to do |
|---|---|
| **Claude Code** | Copy `claude-code/SKILL.md` to `.claude/skills/matframe/SKILL.md` in your project (or `~/.claude/skills/matframe/` for all projects). |
| **Cursor** | Copy `cursor/matframe.mdc` to `.cursor/rules/matframe.mdc`. |
| **Windsurf** | Copy `windsurf/matframe.md` to `.windsurf/rules/matframe.md`. |
| **GitHub Copilot** | Append `copilot/copilot-instructions.md` to `.github/copilot-instructions.md`. |
| **Codex, Gemini CLI, Jules, any agent** | Append `AGENTS.md` (repo root of MatFrame) to your project's `AGENTS.md`. |
| **Lovable, Bolt, v0, Replit** | Paste `prompt.md` into the project's custom instructions / knowledge. |

Any tool that reads the web can also use the machine-readable docs at [`llms.txt`](../llms.txt).
