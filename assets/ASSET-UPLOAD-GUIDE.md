# THE VAULT — asset upload guide

Upload your generated assets into the matching folders below. Keep the filenames exactly as listed so the app can reference them consistently.

## Images

| File | Upload to | Recommended dimensions |
|---|---|---:|
| vault-hero-bg.webp | images/backgrounds/ | 1920 × 1080 |
| blackjack-table.webp | images/casino/ | 1920 × 1080 |
| vault-doors.webp | images/casino/ | 1920 × 1080 |
| spanky-chips.webp | images/chips/ | 1024 × 1024 |
| vault-coin.webp | images/chips/ | 1024 × 1024 |
| card-back.webp | images/cards/ | 750 × 1050 |
| gold-button-texture.webp | images/ui/ | 1024 × 614 |
| gold-panel-frame.webp | images/ui/ | 1024 × 614 |
| player-frame.webp | images/ui/ | 1024 × 1024 |

Put any individual card-face artwork in images/cards/faces/. The blackjack game should still use accurate standard card values and suits.

## Videos

| File | Upload to | Recommended dimensions |
|---|---|---:|
| vault-opening.mp4 | videos/ | 1920 × 1080 |
| blackjack-atmosphere.mp4 | videos/ | 1920 × 1080 |
| casino-reveal.mp4 | videos/ | 1920 × 1080 |

Use MP4/H.264, 24–30 FPS, and optimize video size for web playback.

## Uploading

1. Open the folder link in GitHub.
2. Select **Add file → Upload files**.
3. Drag the generated file into the folder.
4. Commit the upload to the `main` branch.

GitHub does not track empty folders, so each folder contains a small `.gitkeep` placeholder. Keep it there or delete it after uploading files; either is fine.
