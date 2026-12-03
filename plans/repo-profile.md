# repo-profile.md  (writer: delivery-intake; sole authority, D22)
profile_version: 1
measured_utc: 2026-12-03T04:55:00Z
project_root: FILL_IN_BEFORE_DISPATCH
worktree_base: /Users/xavier/delivery/worktrees
default_branch: ab/team-a
clones: [/Users/xavier/projects/funglr-ab-team-a]
linked_profiles: []
repo: {name: getting_started_modernjs, type: modernjs-app, package_scope: none, consumer_repos: [], registry: FILL_IN_BEFORE_DISPATCH}
commands:
  install: corepack pnpm@9.15.9 install --frozen-lockfile --ignore-scripts
  install_rebuild_allowlist: []
  lint: corepack pnpm@9.15.9 lint
  typecheck: corepack pnpm@9.15.9 typecheck
  test: corepack pnpm@9.15.9 test
  build: corepack pnpm@9.15.9 build
  pack: none
  clean: none
  release: none
  publish: none
gates:
  command: corepack pnpm@9.15.9 lint && corepack pnpm@9.15.9 typecheck && corepack pnpm@9.15.9 test && corepack pnpm@9.15.9 build
  parallel: 1
  min_free_kb: FILL_IN_BEFORE_DISPATCH
  runner_slots: FILL_IN_BEFORE_DISPATCH
node: {prefix_cmd: export PATH=/Users/xavier/.nvm/versions/node/v24.18.0/bin:$PATH}
desk_commands:
  - 'deps | build | . | 900 | - | corepack pnpm@9.15.9 install --frozen-lockfile --ignore-scripts'
  - 'test | build | . | - | - | corepack pnpm@9.15.9 test'
  - 'build | build | . | - | - | corepack pnpm@9.15.9 run build'
pr:
  author_identity: FILL_IN_BEFORE_DISPATCH
  approval_rule: gate pass is the merge approval (owner Q-G1); no human approval
  template_path: none
  label_rules: none
  commit_pattern: '^(feat|fix|chore|docs|test|refactor|build)(\(.+\))?: .+'
merge_method: merge
merge_route: pr
merge_reach: a merge into ab/team-a deploys nothing (no workflows, no hosting)
version_bump_rule: none
plan_plane_pr: none
ci:
  system: none
  status_read_skill: none
  required_checks: []
  min_push_spacing_s: 0
  max_open_pr_pipelines: 0
merge_pipeline: {stages: []}
secrets:
  pattern_file: /Users/xavier/projects/agent-hq/tools/delivery/default-secret-patterns.txt
  retrieval_env_vars: []
  hosts: []
zephyr:
  read_ops: []
  execute_tool: none
test_management_tool: none
tracker: none
release_tags:
  used: "no"
review_profile:
  mandatory_seats: []
  blocking_rules: ['a failed brief section 3/4/5 requirement', 'a lint or type rule turned off', '--no-verify, .only or skipped test', 'a cross-MFE internal import', 'a read of a forbidden source']
  coverage_thresholds: none
sensitive_paths: ['^\.husky/', '^\.github/', '^pnpm-lock\.yaml$', '^\.nvmrc$']
ports: {lane_base: 41000}
lane_profile:
  lanes_max: FILL_IN_BEFORE_DISPATCH
  dev_server_cmd: FILL_IN_BEFORE_DISPATCH
lanes: []
e2e:
  harness: playwright
  context_file: none
  plugin_source: none
  prefix: none
  auth_mode: none
  mock_gate: none
  dist_scan_cmd: none
  remotes_resolution: none
  serve_targets: [FILL_IN_BEFORE_DISPATCH]
durations:
  pr_review_min: FILL_IN_BEFORE_DISPATCH
  ci_round_min: FILL_IN_BEFORE_DISPATCH
  unit_median_min: FILL_IN_BEFORE_DISPATCH
