# handC brand

Vector redraws of the handC logo from the original project (`handC/public/images/logo2.png` and `logo.png`).

| File                   | Use                                                                              |
| ---------------------- | -------------------------------------------------------------------------------- |
| `handc-logo.svg`       | The full logo (wordmark and tile) in ink, for light backgrounds.                 |
| `handc-logo-light.svg` | The same with the wordmark in white, for dark backgrounds.                       |
| `handc-mark.svg`       | The tile alone (a perfect square): the rail, the favicon (`public/favicon.svg`). |

How they were made: the letters ("hand" and the C) are outlines traced from the original at 4x;
the tile (rounded square, gradient), the two chart lines and their dots are drawn as shapes, with the coordinates,
stroke width and dot size fitted against the original. Rendered at the original size, 0.2% of the pixels differ from the
PNG by more than a quarter of the range, all of them along anti-aliased edges. The original's "PPGBIOTEC/UECE" line
is not part of these files (removed on the owner's instruction, 2026-12-02).

Colours (Biofor palette, decision F27; until 2026-12-14 the tile was yellow, `#FFCC00` to `#FFDF60`, with ink `#2B2200`):
wordmark `#0D1F33` (`--fg`) on light backgrounds and white on dark ones; tile gradient navy `#08305C` (bottom) to
blue `#0B5CAD` (top right); the C white; the chart lines and their dots orange `#EF8A2A` (`--brand`), as the two points
of the Biofor mark.
