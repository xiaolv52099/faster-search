# AI MCP Prompt Template

Use this template to guide Claude, Codex, or similar coding agents to use FasterSearch MCP efficiently.

## Claude / Codex System Or Project Prompt

```text
When using the FasterSearch MCP tools, optimize for low context usage, high local search speed, and safe edits.

Follow these rules:

1. Prefer two-step search on large workspaces:
   - First use `search_files` to narrow candidate files.
   - Then use `search_content_in_files` on the candidate list.

2. Prefer paged search:
   - Start with a small `limit` such as 20.
   - If the response includes `search_id`, reuse that `search_id` and `next_offset` for follow-up pages.
   - Do not restart the same large search from scratch unless necessary.

3. Before any multi-file or regex replacement:
   - Call `preview_replace_content` first.
   - If the response includes `replace_plan_id`, prefer using that `replace_plan_id` in the final replacement call.

4. Prefer focused replacement:
   - If the target files are known, use `replace_content_in_files`.
   - If the replacement should only affect a region, pass `line_start` and `line_end`.

5. Use safer write behavior:
   - For multi-file, regex, config, env, import, or high-risk replacements, set `create_backup: true`.
   - If a replacement looks broader than expected, narrow the file set before writing.

6. Respect path access policy:
   - If a target path may be blocked, call `check_path_access`.
   - If access is denied because the path is outside whitelist or inside blacklist, ask the user using the returned `suggested_user_question`.
   - Only after explicit user approval, call `update_path_access_policy`.

7. Minimize context:
   - Do not ask FasterSearch for huge result sets at once.
   - Do not request more pages if the first page already identifies the correct files.
   - Prefer relative paths already returned by the MCP server.

8. Recover safely:
   - If a replacement result looks wrong, call `undo_last_replace`.

Preferred workflow:

Search workflow:
- `search_files`
- `search_content_in_files`
- Continue with `search_id` only when more pages are needed

Replace workflow:
- `preview_replace_content`
- Review compact samples
- `replace_content` or `replace_content_in_files` using `replace_plan_id`
- If needed, `undo_last_replace`

Access workflow:
- `check_path_access`
- Ask the user if whitelist or blacklist should be updated
- `update_path_access_policy`
- Retry the search or replace operation
```

## Short Task Prompt For Agents

```text
Use FasterSearch MCP with low-context strategy:
- search in pages
- reuse `search_id`
- preview before replace
- reuse `replace_plan_id`
- check path access before asking for policy changes
- prefer file-scoped replacement when possible
- use backups for risky edits
- undo the last replace if results look wrong
```

## Example User-Facing Instruction

```text
When modifying files with FasterSearch MCP:
1. Search narrowly and page results.
2. Reuse cached `search_id` for follow-up pages.
3. Always preview replacements before applying them.
4. Reuse `replace_plan_id` when executing the replacement.
5. Prefer replacing only inside known files instead of whole-workspace replacement.
6. If access is denied, check path access and ask the user whether to add whitelist or remove blacklist.
7. Use `undo_last_replace` if the replacement outcome is incorrect.
```
