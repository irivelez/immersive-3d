# Q6. Large binary assets for a private GitHub repository, without paid services

Checked 2026-12-20. Tags: **[V]** verified today at the linked page, **[R]** recalled and not verified, **[I]** inference or arithmetic.

## Recommendation in brief

Keep only text in git: scripts, manifests and lockfiles. Fetch CC0 sources from upstream by pinned URL and SHA-256, mirrored in a GitHub Release. Store bakes and shippable packs as release assets named by content hash. Do not use Git LFS. Releases are the only free GitHub store with no total-size or bandwidth cap, and their download hosts are already on the Claude cloud allowlist.

## A. GitHub limits (private repository, Free plan)

- Git warns above 50 MiB per file and blocks above 100 MiB. Browser uploads stop at 25 MiB. [V] [large files](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)
- Repositories should ideally stay under 1 GB, and under 5 GB is "strongly recommended". [V] same page. The [limits page](https://docs.github.com/en/repositories/creating-and-managing-repositories/repository-limits) adds hard caps of 2 GB per push and 100 MB per object, and soft guidance of 10 GB on disk and 1 MB per object. [V]
- Release assets: each file under 2 GiB, up to 1,000 assets per release, no limit on total size or bandwidth. [V] [about releases](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases)
- An asset downloads through the REST asset endpoint with `Accept: application/octet-stream`, answered by a 302 or a 200. [V] [REST assets](https://docs.github.com/en/rest/releases/assets) Reading needs Contents: read. Creating a release or deleting an asset needs Contents: write. [V] [permissions](https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens) Uploads go to `uploads.github.com`; their permission is not listed, presumably Contents: write. [I]
- The acceptable-use policy lets GitHub throttle file hosting when use is far above that of peers. [V] [policy](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies)

## B. Git LFS today

- GitHub Free, personal and organisation: 10 GiB storage and 10 GiB download bandwidth per month. Team and Enterprise Cloud: 250 GiB each. [V] [LFS billing](https://docs.github.com/en/billing/concepts/product-billing/git-lfs) The recalled 1 GB quota is obsolete.
- Billing is metered and the old data packs are gone. [V] Beyond the quota: $0.07 per GiB-month stored and $0.0875 per GiB downloaded. [V] [calculator](https://github.com/pricing/calculator?feature=lfs)
- With no payment method, or a $0 budget: over the storage quota, clones return pointer files and pushes fail; over the bandwidth quota, LFS is disabled until the next month. [V]
- Every download counts, including GitHub Actions and forks. Uploads do not. [V]
- Every version stays counted while linked. Deleting files frees nothing; GitHub says to delete and recreate the repository or ask support. [V] [removing LFS files](https://docs.github.com/en/repositories/working-with-files/managing-large-files/removing-files-from-git-large-file-storage)
- Maximum object: 2 GB on Free and Pro, 4 GB on Team, 5 GB on Enterprise Cloud. [V] [about LFS](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-git-large-file-storage)
- `actions/checkout` (now v7) defaults to `lfs: false` and `fetch-depth: 1`, and offers `filter` and `sparse-checkout`. [V] [README](https://raw.githubusercontent.com/actions/checkout/main/README.md)

Arithmetic for this project [I]: one runtime revision is about 210 MB (150 MB desktop plus 60 MB phone). That allows about 48 full pulls a month and about 48 stored revisions ever. CI runs plus agent sessions would exhaust it, and exhaustion stops every agent until the month ends.

## C. Actions, artifacts, caches, Packages

- Free includes $12 of compute per month, stated as money and not as minutes. [V] [Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions), [plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans) A 2-core Linux x64 runner costs $0.006 per minute [V], so $12 is 2,000 minutes [I]. Arm64 2-core costs $0.005 and 1-core Linux $0.002. [V] With no payment method, usage is blocked once the allowance is spent. [V]
- 2026 changes: hosted-runner prices fell by up to 39% on 1 January 2026. [V] [changelog](https://blog.github.com/changelog/2026-01-01-reduced-pricing-for-github-hosted-runners-usage/) The planned self-hosted charge was postponed with no new date. [V] [update](https://blog.github.com/changelog/2025-12-16-coming-soon-simpler-pricing-and-a-better-experience-for-github-actions/) The billing page lists self-hosted runners as free. [V]
- Standard Linux runner for private repositories: 2 vCPU, 8 GB RAM, 14 GB SSD. Public repositories get 4 vCPU and 16 GB at no charge. [V] [runners](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) Jobs end at 6 hours, and Free allows 20 concurrent jobs. [V] [limits](https://docs.github.com/en/actions/reference/limits)
- Artifacts: 500 MB, shared with Packages. [V] Retention is 90 days by default, 1 to 400 days for private repositories. [V] [settings](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository)
- Cache: 10 GB per repository; entries unused for 7 days are removed and the least recently used go first. Default-branch caches are readable from other branches. [V] [caching](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching)
- Packages (private): 500 MB storage and 1 GB transfer a month. Container registry storage and bandwidth are "currently free". [V] [Packages billing](https://docs.github.com/en/billing/concepts/product-billing/github-packages)

**Can a standard runner bake?** Only as a smoke test. [I] $12 buys about 33 hours of 2-core time, shared with `./scripts/check`. A bake costing 8 vCPU-hours takes 4 hours and $1.44, so eight of them end CI for the month. Keep any bake workflow manual and give it `timeout-minutes`.

## D. Options compared

| Option | Free numbers today | New account or key | What breaks |
| --- | --- | --- | --- |
| Plain git | 100 MiB per file, under 1 GB ideal, 2 GB per push [V] | No | Every binary revision is kept forever. Clones slow down for CI and every agent. Purging needs a history rewrite. |
| Git LFS on GitHub | 10 GiB stored, 10 GiB downloaded a month, 2 GB per object [V] | No | CI and agent pulls burn bandwidth. A spent quota disables LFS for the month. Pointer files appear wherever `git-lfs` is missing. Storage never shrinks. |
| **Release assets** | Under 2 GiB per asset, 1,000 per release, no total or bandwidth cap [V] | No | Private downloads need an authenticated API call. Assets are mutable, so pin SHA-256. Uploads from Claude cloud are untested (section E). |
| Upstream fetch pinned by SHA-256 | Free | No | Upstream hosts are missing from agent allowlists. Files can change or vanish. Needs a mirror. |
| Actions cache | 10 GB per repository, 7-day eviction [V] | No | An accelerator only. Unreachable from agents and the Mac. |
| Actions artifacts | 500 MB shared with Packages, 90 days [V] | No | Too small, and they expire. |
| GHCR as OCI store | Container storage and transfer "currently free" [V] | Token | Policy can change with a month's notice. Needs a token and an extra tool in agents. |
| LFS with own remote | No quota | A server | Still needs storage. Claude Code refuses repository-set LFS transfer agents in worktrees. [V] [worktrees](https://code.claude.com/docs/en/worktrees#git-lfs-content-is-missing-from-a-worktree-claude-code-created) |
| DVC, git-annex | Free tools; S3, Azure, GCS, Drive, SSH, HTTP, WebDAV, local remotes [V] [DVC](https://doc.dvc.org/user-guide/data-management/remote-storage) | For the remote | Adds a tool and still needs storage. |
| Hugging Face Hub | 100 GB private [V] [limits](https://huggingface.co/docs/hub/storage-limits) | Yes | New account and token. Host absent from the Claude default allowlist. |
| Cloudflare R2 | 10 GB-month, 1M class A, 10M class B operations, no egress fee [V] [pricing](https://developers.cloudflare.com/r2/pricing/) | Yes | Keys inside agent environments. |
| Vercel Blob, Hobby | 1 GB stored, 10 GB transfer, 2,000 advanced operations [V] [pricing](https://vercel.com/docs/vercel-blob/usage-and-pricing) | Token | Too small. Exceeding a limit removes access for 30 days. |

## E. What the cloud agent sandboxes allow

**Claude Code cloud sessions** ([cloud environments](https://code.claude.com/docs/en/cloud-environments.md), [cloud sessions](https://code.claude.com/docs/en/claude-code-on-the-web)):

- About 4 vCPU, 16 GB RAM and 30 GB disk, with no separate charge for the VM. [V]
- Network is Limited by default. The allowlist includes `github.com`, `api.github.com`, `objects.githubusercontent.com`, `release-assets.githubusercontent.com`, `ghcr.io`, `pypi.org`, `files.pythonhosted.org`, `registry.npmjs.org` and `*.r2.cloudflarestorage.com`. [V]
- Absent from that list: `uploads.github.com`, `github-cloud.githubusercontent.com`, `download.blender.org`, Poly Haven, ambientCG and Hugging Face. [V, by absence] GitHub names `github-cloud.githubusercontent.com` as its LFS host. [V] [runner requirements](https://docs.github.com/en/actions/reference/runners/self-hosted-runners) Extra domains can be added per environment. [V]
- GitHub goes through a proxy with a scoped credential. `gh api` REST calls work for attached repositories. GraphQL is rejected, so `gh pr` and `gh issue` fail. Tag pushes and branch deletions are rejected. [V]
- `git-lfs` is not among the installed tools, and LFS in cloud sessions is undocumented. [V, by absence]
- The setup script's result is cached only if it finishes in roughly five minutes, and the cache lasts about two days. [V] Background commands get 30 minutes by default and 2 hours at most unless `BASH_MAX_TIMEOUT_MS` is raised. [V] [tools reference](https://code.claude.com/docs/en/tools-reference.md) An idle VM pauses after a few minutes and can be reclaimed. [V]
- `gh release download <tag>` finds a published release through REST and looks for drafts through GraphQL in parallel; either success is enough. [V] [source](https://raw.githubusercontent.com/cli/cli/trunk/pkg/cmd/release/shared/fetch.go) So published releases should download and drafts should not. [I]

**OpenAI Codex cloud** ([cloud environments](https://learn.chatgpt.com/docs/environments/cloud-environments), [legacy internet access](https://learn.chatgpt.com/docs/cloud/internet-access)):

- One VM per task: 2 vCPU, 8 GiB RAM and 8 GiB disk on Plus; 4 vCPU, 16 GiB and 32 GiB on Pro, Business and Enterprise. [V]
- Restricted networking has an "Allow package manager domains" preset that covers GitHub hosts for source, archives, releases and LFS, plus a list for extra domains. [V]
- In the legacy product the agent has no internet by default, setup does, and the container cache lasts up to 12 hours. Its common-dependencies list has `github.com`, `githubusercontent.com`, `pypi.org` and `npmjs.org`, and lacks `huggingface.co`. [V]
- Task duration and repository size limits are not stated. [V]

## F. Recommended design: manifests in git, bytes in Releases

**Three tiers**

1. **Upstream sources** (CC0 textures, HDRIs, scans). `assets/sources.lock.json` pins each file. The fetcher tries a mirror release (`src-mirror-YYYY-MM`, tar packs under 1.9 GiB) and then upstream, and fails on any hash mismatch. CC0 permits the mirror.
2. **Heavy intermediates** (EXR bakes, high-poly meshes). Treated as a rebuildable cache in a rolling release, `bake-cache-YYYY-MM`. Each bake chunk uploads as soon as it finishes, so a session stopped at the 2-hour limit resumes instead of restarting.
3. **Shippable runtime packs** (GLB and KTX2). One published release per build, `rt-<hash12>`, with packs per tier and chapter, such as `hall-desktop.tar` and `hall-phone.tar`. `assets/runtime.lock.json` pins them. CI and agents fetch only the packs a test needs.

Use published releases, never drafts. Create them through the API, an Actions job or the owner's `gh`, because agents cannot push tags.

**Lockfile entry**

```json
{
  "id": "polyhaven/textures/<asset>/4k/diffuse",
  "path": "assets/src/textures/<asset>/<file>.jpg",
  "bytes": 12345678,
  "sha256": "<64 hex>",
  "source_url": "https://<upstream>/<file>",
  "mirror": { "release": "src-mirror-2026-12", "asset": "textures-0001.tar" },
  "licence": "CC0-1.0",
  "licence_url": "https://creativecommons.org/publicdomain/zero/1.0/",
  "author": "<name>",
  "retrieved": "2026-12-20",
  "origin": "scan",
  "tier": "source"
}
```

Runtime entries replace the source fields with `release`, `asset`, `build_key` and `inputs` (the hashes consumed). The same files serve as the licence manifest: CI fails on a missing licence or an identifier outside the allowed list.

**Cache keys**

- Sources: the SHA-256 itself, stored as `<cache>/sha256/ab/cdef…`.
- Bakes: SHA-256 of the Blender version, bake scripts, scene manifest, input hashes, parameters and seed.
- Actions: `actions/cache` keyed on `hashFiles('assets/runtime.lock.json')`, warmed on `main`. It speeds CI and is never the source of truth.
- Claude cloud: the setup script installs the toolchain and the smallest pack inside five minutes; larger fetches run on demand.

**Garbage collection.** A scheduled Actions job with `contents: write` deletes assets that no lockfile on `main` or an open pull request references, after 30 days. Bake caches go by deleting whole monthly releases. Releases for shipped builds stay, for rollback.

**Keeping the Mac safe (14 GB free)**

- The default fetch is the shell tier. `--tier desktop` (at most 150 MB) is explicit. Sources and bakes are never fetched there.
- The lockfile carries `bytes`, so the fetcher prints the total before any download. It refuses when free disk would fall under 5 GB.
- The cache sits outside the repository, capped at about 3 GB with least-recently-used pruning. [I]

**First test, about 30 minutes.** From a Claude cloud session in the default environment: download a 200 MB asset from a published release, then try `gh release create` and `gh release upload`, then request each upstream host. Record which hosts need an allowlist entry. If uploads fail, the options are adding `uploads.github.com` with a repository-scoped token in the environment, or a workflow that publishes from a pushed branch. Both need the owner's decision.

**One option needing owner approval.** Public repositories get free 4-vCPU runners. [V] A public bake repository of CC0 inputs and scripts would give up to 20 parallel jobs, but it changes the access boundary.

## Not verified / open

- Whether the Claude GitHub proxy passes release creation and `uploads.github.com`. Not documented.
- Whether Git LFS works at all in Claude cloud sessions. Not documented.
- The redirect hosts behind Poly Haven and ambientCG downloads; find them with `curl -sI`.
- The date Actions moved from minutes to a dollar allowance. Secondary posts say 28 October 2026; no GitHub changelog entry was found.
- Whether release immutability, which locks assets and tags after publishing, is available for private repositories on Free. [docs](https://docs.github.com/en/code-security/supply-chain-security/understanding-your-software-supply-chain/immutable-releases)
- Whether Cloudflare R2 needs a payment method on file. [R]
- git-annex was not researched.
- Codex and Claude task limits beyond those quoted.

## Sources

All accessed 2026-12-20.

- GitHub Docs: [large files](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github), [repository limits](https://docs.github.com/en/repositories/creating-and-managing-repositories/repository-limits), [releases](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases), [LFS billing](https://docs.github.com/en/billing/concepts/product-billing/git-lfs), [about LFS](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-git-large-file-storage), [removing LFS files](https://docs.github.com/en/repositories/working-with-files/managing-large-files/removing-files-from-git-large-file-storage), [Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions), [plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans), [hosted runners](https://docs.github.com/en/actions/reference/runners/github-hosted-runners), [Actions limits](https://docs.github.com/en/actions/reference/limits), [caching](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching), [Packages billing](https://docs.github.com/en/billing/concepts/product-billing/github-packages), [release asset API](https://docs.github.com/en/rest/releases/assets)
- GitHub CLI: [release download](https://cli.github.com/manual/gh_release_download), [release upload](https://cli.github.com/manual/gh_release_upload)
- Git LFS: [configuration](https://raw.githubusercontent.com/git-lfs/git-lfs/main/docs/man/git-lfs-config.adoc)
- Claude Code: [cloud environments](https://code.claude.com/docs/en/cloud-environments.md), [cloud sessions](https://code.claude.com/docs/en/claude-code-on-the-web), [tools reference](https://code.claude.com/docs/en/tools-reference.md)
- OpenAI Codex: [cloud environments](https://learn.chatgpt.com/docs/environments/cloud-environments), [legacy environments](https://learn.chatgpt.com/docs/environments/cloud-environment), [legacy internet access](https://learn.chatgpt.com/docs/cloud/internet-access)
- Others: [Hugging Face](https://huggingface.co/docs/hub/storage-limits), [Cloudflare R2](https://developers.cloudflare.com/r2/pricing/), [Vercel Blob](https://vercel.com/docs/vercel-blob/usage-and-pricing), [DVC](https://doc.dvc.org/user-guide/data-management/remote-storage)
