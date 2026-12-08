# Price and link review, Dec 7, 2026

Approved and applied Dec 8. What changed is listed at the end.

## How each link was checked
- Headless browser (`npm run check-links`): 182 links (every piece, plus each color with its own page). 142 ok, 2 redirected to the same product, 11 flagged, 27 blocked by the store.
- The 11 flagged were Zappos pages that list many prices. A direct read of each page settled them: 10 match the file (each color's own link checked out), and 1 really changed.
- Blocked pages were read with WebFetch. 14 loaded (9 Abercrombie, 4 more Abercrombie with changes, and NB 530 on Zappos). The rest are still blocked.

## Proposed price changes
| Piece | On file | Page now | Source |
|---|---|---|---|
| ANF Icon Knit Mock Neck Quarter-Zip | $23.97 | $33.95 (was $39.95) | abercrombie.com |
| ANF Crew Sweater | $38.20 | $31.46 (was $44.95) | abercrombie.com |
| ANF Henley Sweater | $29.97 | $42.45 (was $49.95) | abercrombie.com |
| ANF Icon Piqué Polo | $19.56 | $23.75 (was $27.95) | abercrombie.com |
| ANF Baggy Jean (owned, light wash) | $29.97 | $42.45 (was $49.95) | abercrombie.com |
| New Balance 530 Big Kid, Light Arctic Grey/White | $50.99 | $57.99 (was $84.99) | zappos.com |
| Polo Ralph Lauren Bedford Corduroy Pants, Jodphur Tan | $45.50 | $44.30 (was $65.00) | zappos.com |

## Colors no longer offered
- **ANF Crew Sweater, Burgundy:** the page now lists only Cream. It is used in No. 61 and No. 110 (originals), plus variants 59 v1, 61 v2, 61 v4, 65 v1, 110 v2 and 110 v4.
- **ANF Henley Sweater, Dark Gray:** the page lists Blue and Brown. It is used in No. 66 (original), plus variants 28 v4, 61 v5, 65 v5, 66 v2 and 66 v4.
- Proposal: drop those two colors and re-run the composer so the variety rules re-pick those slots. The tests must still pass, and the changed outfits get listed for review.

## Confirmed unchanged (pages read today)
ANF Waffle Hooded Sweater, Essential Icon Full-Zip Hoodie, Flannel Shirt, Hooded Denim Jacket, Faux Fur-Lined Puffer, Vegan Leather Jacket, Baggy Pull-On Pant, Straight Twill Chinos, Pull-On Performance Chino. Proposal: mark these "price checked Dec 7".

The ANF Flannel link opens the right product: a plaid flannel shirt in five plaids, even though its web address says "denim".

## Could not be verified today
These stores block automated reads. They keep their earlier price and show a quiet "Price from Dec 5" note.
- **Abercrombie (8):** Essential Icon Crew Sweatshirt, Logo Quarter-Zip, Rugby Polo, Essential Icon Tee, Washed Long-Sleeve Tee, Sherpa Jacket, Baggy Open-Hem Sweatpants, Essential Icon Joggers
- **Ralph Lauren (2):** Iconic Rugby, Iconic Mesh Polo
- **adidas (2):** Loose Firebird Pant, Samba OG Kids
- **The North Face (1):** Jester Backpack

## Applied, Dec 8
- The 7 prices above. Each of those pieces and the 9 confirmed pieces now show "checked Dec 7".
- ANF Crew Sweater: Burgundy removed. ANF Henley Sweater: Dark Gray removed.
- No. 61 is now "Brown Henley, Camel Fleece Cargos" (variant 1: Cream sweater). A cream-sweater original would have put the same sweater in 3 everyday outfits, past the limit of 2.
- No. 66 keeps its name, with a Blue henley under the flannel.
- No. 110 is now "Cream Sweater Round" (variant 1: Navy pants).
- No. 59 variant 1 is now "Dark brown pants". No. 65 variant 1 is now "Blue henley". No. 28's budget swap is the Blue henley.
- Budget variants removed because they no longer save money: the henley swaps in No. 61 and No. 65 (the henley now costs more than the sweater), and No. 31 (the Baggy Jean swap now costs $6.95 more). Each of those outfits still has 3 or more variants.
- 15 budget labels were updated to the new savings (for example, No. 28: save $68.03 became save $55.55). Outfit totals were recomputed for 60 outfits.
- Variants: 455 became 452. The share image was regenerated.
