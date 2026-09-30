# Decision: `python_server` ported from EngiRent's ML verification service

**Date:** 2026-09-30
**Phase:** 6 (Self-Hosting) — blocked classify item, plus a real correctness gap found
along the way
**Status:** Done, verified locally. `ML_PIPELINE_VERSION` default is a reasoned choice
documented below, not yet validated against real UniThrift kiosk hardware.

## Context

`phases/PHASE-6-infrastructure-selfhost.md` §6.2 flagged the classify container as
blocked: not enough headroom on the server's `C:` drive to build/run it. Separately, the
owner asked to host everything on the server PC and to "copy the ML AI verification from
EngiRent — we had the same AI, that was a working version."

Both projects' `python_server` trees turned out to share a real common origin: the
low-level feature extractors (`features/deep.py`, `sift.py`, `phash.py`,
`traditional.py`) and `utils/ocr.py`, `utils/quality.py` are byte-identical between the
two repos. Everything built on top of them had diverged — EngiRent's orchestration layer
(`main.py`, `config.py`, `routers/verification.py`, `comparison/hybrid.py`) is
meaningfully more mature, with three real, measured fixes UniThrift's copy never got, plus
an entire second pipeline (`v2/`) UniThrift never had at all.

## What was actually wrong with UniThrift's own copy (found by diffing, not assumed)

1. **`max_image_size` was 4096, uncapped in practice.** EngiRent's own D-87 finding: at
   4096 a real phone photo (~4000px) made a single verify run 7+ minutes before being
   killed, with a physical locker bay reserved and an item inside it the whole time. Cost
   is quadratic in pixel count and every stage touches each image multiple times.
   UniThrift's classify service had never been driven with a real oversized upload to
   surface this — it was still carrying the value that caused EngiRent's own incident.
2. **The hybrid score weights were never measured.** UniThrift's weights (traditional
   .30, deep .25, sift .20, ssim .15, phash .10) were the original guessed values.
   EngiRent measured its own pipeline against a real item (a glue gun that scored ~53 no
   matter what): the two highest-weighted channels, traditional and ssim, were its worst
   discriminators (near-zero or negative separation) because they compare the whole
   photographed *scene* — a locker's flat interior under a flash looks nothing like a
   listing photo on a bedsheet — so most of the old score measured the room, not the
   item. Reweighted (traditional .20, deep .35, sift .30, ssim .05, phash .10) and paired
   with background isolation (below), the same measurement widened the gap to a clean
   15-point margin.
3. **No background isolation.** EngiRent's D-89: cut the item out of its background
   (GrabCut + largest-connected-region) *before* any comparison stage runs, so every
   stage compares item-against-item instead of scene-against-scene. Every stage's
   separation improved or held with it on, none got worse. UniThrift's copy never had
   this at all.
4. **No time budget.** A verify had no deadline; the only thing standing between a slow
   image and a multi-minute hang was `max_image_size` above. EngiRent's fix: a wall-clock
   budget past which optional stages are skipped rather than the whole request hanging,
   and the result is marked `degraded` — skipped evidence is reported, never punished by
   scoring a missing stage as zero, and never allowed to read as a full APPROVED.
5. **Image decode used raw `cv2.imdecode`.** EngiRent switched to Pillow after hitting
   "buf is not a numpy array" in a Docker environment (a real cv2/numpy ABI
   incompatibility) — the same class of environment UniThrift is about to deploy into.
6. **`api_key` was configured but never checked.** `config.py` already had
   `api_key: str = "dev-api-key"` and Node's `classificationService.ts` already sends
   `X-API-Key` on every call — but this was dead config; nothing on the Python side
   verified it, and the file even had a `!=` string comparison instead of a
   constant-time one. Fixed both: `main.py`'s existing middleware (kept, not replaced —
   see below) now actually checks the header with `secrets.compare_digest`.

None of this required the EngiRent port to fix — items 1-5 are real, standalone bugs this
session found by diffing two related codebases and would have found eventually by driving
a real oversized upload against the deployed service. The port was the fastest path to
the fix, since EngiRent had already found and fixed every one of them against real
captures on real hardware.

## What was deliberately NOT ported

- **Face recognition** (`register-face`, `verify-face`, `dlib`/`face_recognition`,
  `FaceRegisterResponse`/`FaceVerificationResponse`, the SSRF-hardened
  `reference_image_url` fetch). This is EngiRent's renter-identity verification —
  UniThrift has no equivalent feature and no face-recognition requirement anywhere in its
  own docs. Including it would mean shipping `dlib`/`face_recognition` (a real,
  non-trivial dependency) for a feature nothing calls.
- **EngiRent's `security.py` (`Depends(require_api_key)` per route).** UniThrift's
  `main.py` already gates every `/api/v1/*` path with its own middleware — functionally
  equivalent, and arguably safer (a new route can't forget to add the dependency). Ported
  the constant-time fix into the existing middleware instead of introducing a second,
  parallel auth mechanism.
- **`kornia` (DISK/LightGlue, v2's "stage 4").** Off by default in EngiRent too
  (`pipeline.GEOMETRIC = False`) and nothing in this port turns it on. Not installed;
  `v2/geometric.py`'s own kornia import is already lazy (inside a function, not at module
  load), so this costs nothing to leave out and saves a real dependency.
- **`app/v2/vocab.py` was rewritten, not copied.** EngiRent's vocabulary is UCLM
  engineering-rental equipment (screwdrivers, oscilloscopes, breadboards) — accurate for
  EngiRent, wrong for a general thrift marketplace. Replaced with UniThrift's own real
  category list (`client/shop/lib/unithrift-mocks.ts`: Clothing, Accessories, Shoes,
  Tech) and representative items within each, same "don't overfit to test items"
  discipline the original file's own docstring states.

## The `/verify` HTTP contract did not change

EngiRent's own `/verify` takes `original_images`/`kiosk_images` as file **lists** — a
different shape from UniThrift's `reference_image`/`return_image` single files, which
`server/src/services/classificationService.ts` already sends today. The router was
adapted, not copied verbatim: it keeps UniThrift's existing single-file field names and
wraps each into a one-element list before handing it to whichever verifier (v1 or v2) is
selected — both accept `original_sources: list, kiosk_sources: list`, so a one-element
list is exactly what UniThrift's own pre-port router already passed. `mode`,
`reference_features`, and `progress_id` were added as optional form fields with defaults
that reproduce today's behaviour exactly when the caller (Node) doesn't send them —
additive, per `CLAUDE.md` §2, same as the response schema's new fields (`elapsed_seconds`,
`pipeline`, `placement`, etc. — the v1 verifier now emits some of these too; a client
reading only the fields that existed before this port sees unchanged behaviour).

## `ML_PIPELINE_VERSION` default: v1, not v2 — and why that's not "not doing the port"

The owner's framing was that EngiRent's version is "the working version," and EngiRent's
own `config.py` comment backs that up with a real measurement: separation -48.6 (v1) vs
+49.2 (v2, held out) on EngiRent's actual captures. That is a strong result — but it is a
result about EngiRent's own physical kiosk, and v2's advantage is concentrated in exactly
the two places that are camera/hardware-specific, not algorithm-specific:

- **`v2/localise.py`** finds the item on the locker floor using thresholds fitted to
  EngiRent's own captures: "13 of 20 real item captures touch the frame's top edge,"
  specific brightness deltas, a rail/rim heuristic shaped by EngiRent's own locker
  geometry.
- **`v2/fusion_params.json`** is a logistic regression **fitted** on 108 labelled pairs
  from EngiRent's own captures (`_fitted_on` field in the file itself). Its coefficients
  encode what "a real match" looks like in EngiRent's evidence-score distribution
  specifically.

Both would run on UniThrift's images without error — nothing crashes — but there is no
basis yet to trust the *thresholds and coefficients* on a different camera, different
locker interior, and an entirely different item domain (thrift goods vs. engineering
tools). Shipping v2 as the default would be swapping one unvalidated set of numbers
(UniThrift's old guessed weights) for a different project's validated-on-different-
hardware numbers, dressed up as "the working version" without having actually verified
that here — exactly the kind of claim this project's own standing practice (`CLAUDE.md`
§9, "verify the output, not the status") exists to catch.

So: **v1 ships as the default**, carrying every real fix above (items 1-5), which are
either camera-agnostic (the time budget, the image decode fix, the weight reweighting —
all measured against the *feature-fusion math*, not a specific locker) or a strict
correctness improvement regardless of hardware (background isolation removes a confound
that exists on any camera). **v2 is fully wired and available** — `ML_PIPELINE_VERSION=v2`
switches it on with no rebuild, its dependencies are pinned in `requirements.txt` so
switching doesn't require a new image — but flipping it is future work, gated on running
it against real captures from UniThrift's own kiosk hardware first, the same discipline
`phases/PHASE-4-kiosk-experience.md` already applied to this project's other hardware
integration work.

## Verified, not assumed

- Diffed every shared file between the two `python_server` trees before deciding what to
  port wholesale vs. adapt vs. skip (see the table implicit in "what was ported" above) —
  not assumed identical because the directory layout matched.
- Grepped the entire `v2/` tree and `comparison/`, `utils/`, `config.py`, `main.py` for
  EngiRent-specific coupling (`engirent`, `rental`, `renter`, hardcoded paths) before
  copying — only `config.py`/`main.py`'s branding strings and `docstrings` matched;
  `v2/`'s actual algorithm code has none.
- Built the real Docker image locally (`docker build`, not just `python -m py_compile`)
  against the exact `python_server/Dockerfile` this port ships, to catch a broken
  requirements pin or a missing runtime dependency before ever touching the shared
  server — see `docs/PROGRESS.md` for the build/test result this session recorded.
- `pytest` run locally against the ported test suite
  (`test_decision_thresholds.py`, `test_isolate_item.py`, `test_v2_placement.py`) — see
  `docs/PROGRESS.md` for the result.

## Consequences

| File | What changed |
|---|---|
| `python_server/app/config.py` | Reweighted, `max_image_size=1280`, time budgets, `isolate_item_first=True`, `pipeline_version` toggle (default `v1`) |
| `python_server/app/main.py` | Constant-time API-key check (middleware kept, not replaced); v2 model warm-up hook |
| `python_server/app/routers/verification.py` | v1/v2 dispatch behind the existing `reference_image`/`return_image` contract; new optional `mode`/`reference_features`/`progress_id` fields; face endpoints never existed here, nothing removed |
| `python_server/app/comparison/hybrid.py`, `similarity.py` | EngiRent's fixes (background isolation, time budget, renormalised skip handling, SSIM NaN guard) |
| `python_server/app/utils/background.py`, `image.py` | `isolate_item()`, Pillow decode, image-size clamp |
| `python_server/app/models/schemas.py` | Additive v2 fields on `VerificationResponse`; no `Face*` schemas (feature doesn't exist here) |
| `python_server/app/v2/*` | New. EngiRent's pipeline verbatim except `vocab.py` (UniThrift's own categories) |
| `python_server/requirements.txt`, `Dockerfile` | v2 deps added (not `dlib`/`face_recognition`); multi-stage build with CPU-only torch wheels, replacing the old single-stage Dockerfile that pulled the much larger CUDA build by default |
| `phases/PHASE-6-infrastructure-selfhost.md` §6.2 | Classify item un-blocked — see that file for the disk-space finding that unblocked it |
