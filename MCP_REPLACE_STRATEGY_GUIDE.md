# MCP Search And Replace Strategy Guide

This guide defines low-context, high-efficiency strategies for AI agents using FasterSearch MCP tools.

## Goals

- Reduce model context usage
- Minimize unnecessary file reads
- Maximize local CPU and ripgrep performance
- Keep replacements safe and reviewable

## Recommended Decision Flow

1. If the scope is unknown, call `search_files` or `search_content` with a small `limit`.
2. If many files may match, narrow the candidate set first.
3. Before any write, call `preview_replace_content`.
4. If the file set is already known, prefer `search_content_in_files` or `replace_content_in_files`.
5. Use `create_backup: true` for risky or large-scale edits.
6. Reuse `search_id` and `replace_plan_id` whenever available instead of rerunning the same work.
7. If access is denied, call `check_path_access` and ask the user whether to update whitelist or blacklist.

## Strategy 1: Fast Global Search

Use when:
- The user wants to know where a keyword appears
- The candidate file set is unknown

Recommended tool:
- `search_content`

Recommended pattern:
- Start with `limit: 20`
- Request the next page only if `has_more` is true
- Reuse `search_id` for additional pages
- Prefer relative paths already returned by the tool

## Strategy 2: Two-Step Low-Context Search

Use when:
- The workspace is large
- The user wants efficient, focused searching

Recommended tool chain:
1. `search_files`
2. `search_content_in_files`

Why:
- The AI first gets a small file list
- Then it searches only likely files
- This avoids large full-workspace result payloads

## Strategy 3: Safe Preview Before Replace

Use when:
- The user wants a replacement but the change scope is not trivial
- The keyword may appear in generated files or many source files

Recommended tool chain:
1. `preview_replace_content`
2. `replace_content` or `replace_content_in_files`

Why:
- Preview returns counts and a few compact samples
- The model can decide whether to continue without loading full file contents
- `replace_plan_id` avoids recomputing the same preview before execution

## Strategy 4: Exact File Replace

Use when:
- The file set is known
- The user wants the fastest and safest replacement path

Recommended tool:
- `replace_content_in_files`

Why:
- No extra full-workspace scan
- Lowest context overhead
- Lowest accidental edit surface

## Strategy 5: Line-Range Replace

Use when:
- The user specifies an area of a file
- The file contains repeated patterns that should not all be changed

Recommended parameters:
- `line_start`
- `line_end`

Why:
- Restricts the write surface
- Avoids unintended global replacements inside the same file

## Strategy 6: High-Risk Replace

Use when:
- Replacing imports
- Replacing URLs, tokens, env names, or config keys
- Replacing across many files

Recommended parameters:
- `create_backup: true`
- `backup_suffix: ".bak"` or a custom suffix

Recommended flow:
1. `preview_replace_content`
2. Confirm the preview looks correct
3. `replace_content` with `replace_plan_id` and backups enabled

## Strategy 7: Regex Replace

Use when:
- The user needs structural changes
- The replacement depends on pattern matching

Recommended parameters:
- `regex: true`

Recommendation:
- Prefer preview first, because regex replacements are easier to over-match

## Strategy 8: Access Policy Escalation

Use when:
- A target file or folder is denied by MCP path policy
- The user may want to grant access intentionally

Recommended flow:
1. `check_path_access`
2. Read `reason`, `suggested_action`, and `suggested_user_question`
3. Ask the user for approval
4. If the user agrees, call `update_path_access_policy`
5. Retry the original search or replace operation

Why:
- The AI gets a structured reason instead of a vague failure
- The user remains in control of whitelist and blacklist changes
- The tool can clearly distinguish “outside whitelist” from “blocked by blacklist”

## Suggested AI Defaults

- Default `search_content.limit`: `20`
- Default `search_content_in_files.limit`: `20`
- Default preview mode before writes: enabled
- Default `create_backup`: `false`
- Default `create_backup` for multi-file or regex replacements: `true`
- Default behavior for repeated paging: reuse `search_id`
- Default behavior for apply after preview: reuse `replace_plan_id`
- Default behavior for access denial: use `check_path_access` before asking the user

## Example Workflows

### A. Find and inspect a symbol in a large workspace

1. `search_files`
2. `search_content_in_files`
3. If needed, request next page with `search_id` and `next_offset`

### B. Replace text across a project

1. `preview_replace_content`
2. Review compact samples
3. `replace_content` with `replace_plan_id`

### C. Replace only in a chosen set of files

1. `search_files`
2. Pick files
3. `preview_replace_content` with `files`
4. `replace_content_in_files`

### D. Replace only in a region of a file

1. `preview_replace_content` with `files`, `line_start`, `line_end`
2. `replace_content_in_files` with the same range

## Anti-Patterns

- Do not ask for all matches in a very large workspace at once
- Do not run full replacement before preview on regex or multi-file changes
- Do not use full-workspace replacement when the target file set is already known
- Do not keep requesting more pages if the first page already identifies the right files
- Do not rerun the same search if a valid `search_id` already exists
