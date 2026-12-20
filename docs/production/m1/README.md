# The S5 light study

## First comparison, diffuse only

![The Cycles reference, raw diffuse atlas in WebGL and three times their absolute difference](diffuse.jpg)

**Could this be footage? No.** The far opening, column contours and beam spacing register.
At 192 samples the raw GI has blue and ochre blotches the size of paving stones. The unfiltered
floor reads as chalk. Without view-path scattering the distant beams have hard contrast and
the ceiling is too red. Three's default AgX also omits the shot's Medium High Contrast look.

The frame on the left is the unmodified `S5_reveal review` from b73021d. The middle is
Chromium 158 SwiftShader at 1920 × 1080, 20 mm horizontal fit, the same position, aim and
−0.627 EV. Bake eadf897 used a 2048² linear half-float atlas with four texels of padding per
side and individual UVs for all 58 columns. Capture 2657340 measured 16.89 absolute error and
22.41 RMS in display RGB bytes per channel. The right panel has 3× gain for readability.
Calculations used the native images at 1×, with no fit, alignment, crop or exposure correction.

Original studio output only. The preview's SHA-256 is
`fe196b04c932e7e535875126f085bbe8601dfaccb96a16b0318b4ef914a17afb`.
