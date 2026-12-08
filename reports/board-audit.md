# Board audit

Rendered with `npx tsx scripts/render-contact-sheets.ts --scale 1`: every outfit and every variant, 565 looks on 48 sheets in `reports/boards/` (`index.txt` says which looks are on which sheet). Every sheet was opened and checked by eye.

## What each board was checked for

- Construction: collars, plackets, zips, hoods, cuffs and hems match the piece kind (tee, polo, oxford, quarter-zip, hoodie, crew, cardigan, rugby, flannel, utility shirt, vest, puffer, sherpa, coach, windbreaker, rain shell, field and denim jackets).
- Layering: the jacket or vest sits open over the top, the top shows at the neck and center, and the white tee shows under open shirts.
- Shading and texture: a soft vertical or sheen gradient on every panel, and a fabric texture that reads at card size (fleece, jersey, rib, cable, waffle, sherpa, piqué, oxford, cord, denim, twill, quilting, mesh, nylon).
- Bottoms: the waist (elastic with drawcord, or belted with a button), the leg shape per kind (taper, straight, wide, cargo, jogger cuff, open hem), denim topstitching, cargo pockets and track-pant side stripes.
- Shoes: a matched 3/4-view pair, no brand marks. AF1 (stitched panels, flat cup sole), Samba (T-toe, gum sole, black heel tab, no stripes), 530 (runner overlays, chunky sole), golf (saddle, perforations, cleats).
- Kid proportions: shorter torso and legs, sleeves ending at the wrist, pant hems at the shoe.
- No logos: chest marks, swooshes, stripes or monograms that could read as a brand.

## Problems found and fixed

| Problem | Fix |
| --- | --- |
| Shoe tongues were tall and read like high-tops | Shorter tongues, lower collars |
| Polar fleece, piqué and mesh dots were too strong and looked printed | Smaller, lower-contrast dots |
| Sherpa read as polka dots, and at a distance like a monogram | Replaced with soft, irregular curls at low contrast |
| Corduroy read as bold stripes | Removed the extra wale overlay and softened the cord pattern |
| The crossbody bag looked like a lunchbox | Redrawn as a slim curved pouch with a strap |
| A chest bar on the Glacier fleece could read as a logo | Removed |
| The hooded barn and denim jackets were drawn without hoods | Hoods are now drawn when the piece name says "hooded" |

## Looked at and accepted

- The windbreaker chevron is a color-block seam on the real jacket. It is a panel, not a swoosh.
- The bucket hat and beanie shapes are simple, but they read clearly at card size. The beanie cuff patch is blank.
- All-black outfits (No. 95, 96, 99 and their variants) are dark by nature. The sheen gradient and stitching keep the pieces apart.
- The hooded denim jacket (No. 100) has a gray jersey hood, which matches the real piece.

## Result

All 48 sheets pass. No board shows a logo, an unmatched shoe pair, a missing layer or a broken shape.
