from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """UniThrift ML Service configuration."""

    app_name: str = "UniThrift AI Verification Service"
    debug: bool = False
    host: str = "0.0.0.0"
    port: int = 8001

    # API key auth (required by Node.js server) — see security.py. Matches
    # server/src/config/env.ts's own DEFAULT_PYTHON_API_KEY, and that side
    # already refuses to boot in production with this placeholder still set.
    api_key: str = "dev-api-key"

    # Verification thresholds
    threshold_verified: float = 85.0
    threshold_manual_review: float = 60.0
    max_retry_attempts: int = 10

    # Traditional CV feature weights (must sum to ~1.0)
    weight_color: float = 0.22
    weight_spatial: float = 0.13
    weight_shape: float = 0.12
    weight_texture: float = 0.13
    weight_hog: float = 0.18
    weight_orb: float = 0.12
    weight_ssim: float = 0.10

    # Hybrid method weights — ported from EngiRent's D-89 (2026-09-19/20)
    # re-measurement rather than kept at this service's old guessed values.
    #
    # The old weights here (traditional .30 / deep .25 / sift .20 / ssim .15 /
    # phash .10) were never measured against a real capture — EngiRent ran the
    # identical pipeline on its own physical kiosk and found the two
    # highest-weighted channels (traditional + ssim, 45% of the score) were
    # its WORST discriminators: both compare the whole photographed scene, and
    # a locker's flat interior under a camera flash looks nothing like a
    # listing photo shot on a bedsheet, so most of the old score measured the
    # room, not the item. These weights are what that measurement produced;
    # see docs/decisions/ml-verification-engirent-port.md for the full table
    # and why they are ported rather than re-derived from scratch here (no
    # labelled UniThrift locker captures exist yet to re-measure against).
    weight_traditional: float = 0.20
    weight_deep_learning: float = 0.35
    weight_sift: float = 0.30
    weight_ssim_hybrid: float = 0.05
    weight_phash_hybrid: float = 0.10

    # Image processing
    #
    # Ported from EngiRent's D-87 (2026-09-18) finding: at 4096 (this
    # service's old default) a single verify on a real phone photo (~4000px)
    # ran 7+ minutes before being killed, with a physical locker bay
    # reserved and an item inside it the whole time. Cost is quadratic in
    # pixel count and every stage touches each image multiple times. 1280
    # keeps far more detail than any stage actually consumes (SIFT saturates
    # well below it; SSIM resizes to 640 and ResNet to 224 anyway).
    max_image_size: int = 1280
    target_size: tuple[int, int] = (640, 640)

    # The wall clock a single verify may spend before it starts SKIPPING the
    # remaining optional stages, ported from EngiRent's D-87/D-87b. A verify
    # must always answer — a buyer/seller is standing at the kiosk waiting on
    # it — so past this deadline the optional stages are skipped rather than
    # the request hanging, and the result is marked `degraded` so a
    # skipped-stage verdict is never allowed to read as a full APPROVED.
    #   fast — at placement/return, with a person waiting at the kiosk.
    #   full — a background re-run for a row a human is about to review;
    #          every stage runs, nobody is waiting.
    verify_time_budget_seconds: float = 25.0
    verify_full_budget_seconds: float = 900.0

    # Cut every item out of its background before any stage compares it
    # (utils/background.isolate_item) — ported from EngiRent's D-89. Every
    # stage's separation improved or held with it on in EngiRent's own
    # measurement; the same theory applies here (a locker interior vs. a
    # listing-photo backdrop is the same mismatch UniThrift's own kiosk
    # produces).
    isolate_item_first: bool = True

    # Which verification pipeline /verify runs.
    #   v1 = comparison/hybrid.py (GrabCut isolation + SIFT + ResNet-50,
    #        the weights above)
    #   v2 = v2/ (floor-model kiosk-frame localisation + placement judgement,
    #        ISNet listing cut-out, DINOv2 + CLIP semantic matching,
    #        calibrated fusion) — ported from EngiRent, where it replaced v1
    #        after v1 measured a NEGATIVE score separation on real captures.
    # Default stays v1 here, deliberately NOT matching EngiRent's own
    # measured v2 win: v2/localise.py's floor/item segmentation thresholds
    # (brightness deltas, rim/rail heuristics) were tuned against EngiRent's
    # own physical locker camera and lighting, not UniThrift's. v2 is fully
    # wired and ready — flip ML_PIPELINE_VERSION=v2 once it has been
    # validated against real UniThrift kiosk captures, not assumed safe from
    # a different project's hardware. See the decision doc.
    pipeline_version: str = "v1"
    # Where v2 keeps listing-photo embeddings between restarts. Empty = memory only.
    v2_cache_dir: str = "cache_v2"

    # Feature extraction
    orb_features_count: int = 200
    sift_ratio_threshold: float = 0.7
    lbp_points: int = 8
    lbp_radius: int = 1
    color_hist_bins: int = 32

    # Deep learning
    enable_deep_learning: bool = True
    resnet_feature_dim: int = 2048

    # OCR
    enable_ocr: bool = True

    # Quality gate thresholds
    quality_min_blur_score: float = 50.0
    quality_min_brightness: float = 40.0
    quality_max_brightness: float = 240.0
    quality_min_coverage: float = 0.05

    # Perceptual hash
    phash_obvious_mismatch_threshold: float = 40.0

    # Score aggregation
    min_good_pairs: int = 2
    score_aggregation: str = "trimmed_mean"

    # Storage
    upload_dir: str = "/tmp/unithrift_uploads"

    model_config = {"env_prefix": "ML_"}


settings = Settings()
