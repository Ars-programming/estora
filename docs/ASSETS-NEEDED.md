# Assets needed before a real launch

Everything here is placeholder content that a real client must replace.

## Photography

Photographs are linked from Unsplash, whose licence allows free commercial use. They are generic, do not show the listings, and could be removed by their owners. Host the final images yourself and update `src/data/images.ts`, `src/data/photos.ts` and `src/lib/image-loader.ts`.

| Asset | Quantity | Suggested size |
| --- | --- | --- |
| Photographs per listing | 8–15 each | 2400 px wide |
| Homepage hero | 1 | 2880 × 1800 px |
| Brand, about and closing-section images | 4 | 2400 px wide |
| Destination images (nine stock photographs are in place) | 9 | 1600 × 2000 px |

No photograph is shared between listings, but most listings still combine photographs of different homes.

## Brand

- Full favicon set
- Social sharing image (currently generated)
- Confirmed font licences; Cormorant Garamond and Manrope are open source

## Content

- Real listings, prices, addresses, floor plans and energy ratings
- Company story, team and registration details
- Testimonials with written permission; the current ones are labelled samples
- Email, telephone, office address and hours (`src/lib/site.ts`)
- Social media links 

## Legal

- Privacy policy, terms of use and a cookie notice if analytics are added
- Real estate licence numbers and disclosures for each market
- Removal of the demonstration notices once the content is real

## Services

- An email account for new-inquiry alerts (see `.env.example`)
- Domain name, then `NEXT_PUBLIC_SITE_URL`
