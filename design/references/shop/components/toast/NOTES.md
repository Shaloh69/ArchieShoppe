# shop/components/toast

Toasts

Status: 4 references saved and checked; NOTES "What the real app needs", "What we take", states and
works check still to write (next session), then the build.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-fluent-toast-intents.png (3136x1680) | https://fluent2websitecdn.azureedge.net/cdn/d35acb67212d75fb9ad5e55f4e21fe5212ee2cff.380H4xql.png | Fluent 2 (Microsoft), Toast usage: four one-line toasts by intent | 2026-11-01 | yes, design only: four white toasts stacked on a light canvas: success "Zoomed to 110%" with a close X, error "File deleted" with Undo, a download glyph "Report downloaded" with Open, warning "Permissions restricted" with View |
| ref-02-fluent-toast-title-action.png (1536x520) | https://fluent2websitecdn.azureedge.net/cdn/ed48766c8b71206535df625758e294ebeab5d270.D_nUxaqP.png | Fluent 2 (Microsoft), Toast usage: title, detail and an action | 2026-11-01 | yes, design only: one white toast: a success glyph, "Mona shared a file in OneDrive" bold, "Contoso Project Report.pptx" under it, "Open app" link, close X at the top right |
| ref-03-m3-snackbar-undo.png (1352x600) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fm6a9y0k8-2.png?alt=media | Material Design 3 (Google), Snackbar guidelines: "Email archived" with Undo | 2026-11-01 | yes, design only: M3's figure, the bottom of a phone: a dark snackbar "Email archived" with "Undo" sitting just above the navigation bar |
| ref-04-m3-snackbar-retry.png (1352x600) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Flwow95bc-2.png?alt=media | Material Design 3 (Google), Snackbar overview: "Can't send photo" with Retry | 2026-11-01 | yes, design only: M3's figure, the bottom of a phone over a photo grid: a dark snackbar "Can't send photo. Retry in 5 seconds." with "Retry" |

Ruled out while choosing (2026-11-01): Fluent's progress toasts (uploading / downloading / system
updating: the shop has no long-running uploads to report this way), Fluent's in-page placements
(`b28e4c4b`, `c783d4a3`: 728 px, under 1000), M3's snackbar anatomy (`lwoy0ibw-6`: numbered callouts),
M3's "All changes saved" figure (a search bar mock around it) and its dialog figure (not a snackbar).
Today's toasts (HeroUI `addToast`, flat colour fills, a timeout bar) never count.

## Notes for the build (next session)

- Today: `client/shop/lib/unithrift-toast.ts` (`notifySuccess`, `notifyError`, `notifyInfo` over
  HeroUI's `addToast`, timeouts from `TOAST_TIMEOUT`), used by browse, history, item, listings,
  profile, refunds/new, sell, wallet, login and register.
- Direction to work out in "What we take": one line by default with an optional detail line (ref-02),
  an intent glyph from the palette's status steps (ref-01), one action at most ("Undo", "Retry",
  "View") and a close; on a phone the toast sits just above the bottom tab bar (ref-03/04), from 768
  at the bottom right; `role="status"` (polite) for success/info and `role="alert"` for errors; an
  action-bearing toast does not time out while focused or hovered.
- Works check to prove with the real API: a real action's result announced (e.g. saving an item →
  "Saved" with Undo that really calls DELETE /api/wishlist/:id and the DB row goes away).
