import { unsplash } from "./images";
import type { PropertyImage } from "@/lib/types";

/**
 * Photographs for each listing, keyed by listing id. The first is the lead.
 *
 * They are stock photographs (see images.ts) and do not depict the fictional
 * homes. Each listing gets its own edited set: no photograph appears in two
 * listings, and where several photographs of one real house exist they are kept
 * together. Alt text describes only what is visible in the photograph.
 */
const SETS: Record<string, ReadonlyArray<readonly [id: string, alt: string]>> = {
  "EST-1001": [
    ["1600585154363-67eb9e2e2099", "Dark contemporary house above a garden slope, glowing at dusk"],
    ["1600607688960-e095ff83135c", "Timber-lined house wrapped around a mature tree and lawn"],
    ["1600585152915-d208bec867a1", "Open living room with a stone chimney wall and sliding glass doors"],
    ["1600585152220-90363fe7e115", "White kitchen island with timber stools and black pendant lights"],
    ["1600607687644-c7171b42498f", "Calm bedroom with tall, narrow windows onto trees"],
    ["1600566752355-35792bedcfea", "Dark-tiled bathroom with a freestanding bath"],
    ["1600585154526-990dced4db0d", "Dark cladding and warm timber screens, lit from within"],
  ],
  "EST-1002": [
    ["1502672260266-1c1ef2d93688", "Bright living room with houseplants and mid-century furniture"],
    ["1522444195799-478538b28823", "Green armchair with linen cushions beside a window"],
    ["1531835551805-16d864c8d311", "White bedroom with framed prints and tall windows"],
    ["1552321554-5fefe8c9ef14", "White bathroom with trailing plants"],
  ],
  "EST-1003": [
    ["1618221469555-7f3ad97540d6", "White living room with a leather sofa and full-height window"],
    ["1600210491369-e753d80a41f3", "Neutral sitting room with framed drawings and soft curtains"],
    ["1565538810643-b5bdb714032a", "Stone kitchen counter with a brushed-metal tap"],
    ["1603825491103-bd638b1873b0", "Stone basin in a softly lit bathroom"],
  ],
  "EST-1004": [
    ["1613490493576-7fde63acd811", "White modern villa with cedar ceilings above a long pool"],
    ["1613553507747-5f8d62ad5904", "Courtyard pool below a balcony and outdoor stair at dusk"],
    ["1604014237800-1c9102c219da", "Living room and terrace joined by sliding glass walls"],
    ["1616137422495-1e9e46e2aa77", "Pale living room with a sage sofa and palms"],
    ["1617104678098-de229db51175", "Dark-paneled bedroom with a garden window"],
    ["1620626011761-996317b8d101", "Bathroom with a freestanding bath and a slim window"],
  ],
  "EST-1005": [
    ["1600047509807-ba8f99d2cdde", "Modern two-story house with a terracotta volume and lawn"],
    ["1600047508788-786f3865b4b9", "Timber stair rising through an open living room"],
    ["1600047509782-20d39509f26d", "Rear of a white modern house with a covered terrace"],
    ["1616486029423-aaa4789e8c9a", "Bright bedroom with a woven bench and wall prints"],
    ["1600047509358-9dc75507daeb", "Modern house seen across a front garden path"],
  ],
  "EST-1006": [
    ["1512915922686-57c11dde9b6b", "White apartment building with deep terraces and palms"],
    ["1622866306950-81d17097d458", "Living room with sheer curtains and a round mirror"],
    ["1588854337236-6889d631faa8", "Kitchen with deep blue cabinets and marble surfaces"],
    ["1556020685-ae41abfc9365", "White bedroom with a timber sideboard and mirror"],
    ["1616593969747-4797dc75033e", "Balcony with an armchair, planters and string lights"],
  ],
  "EST-1007": [
    ["1564501049412-61c2a3083791", "Grand white residence behind a long pool at dusk"],
    ["1416331108676-a22ccb276e35", "Arched courtyard and round pool lit at night"],
    ["1505409628601-edc9af17fda6", "Classical dining room with herringbone floors and a chandelier"],
    ["1598928506311-c55ded91a20c", "Formal living room beneath a coffered ceiling"],
    ["1617098900591-3f90928e8c54", "Bedroom with warm lamps and dark bedside tables"],
  ],
  "EST-1008": [
    ["1631630259742-c0f0b17c6c10", "Timber cabin interior with a wood stove and string lights"],
    ["1533779283484-8ad4940aa3a8", "Wood-paneled living room with a garden window"],
    ["1556909172-54557c7e4fb7", "Rustic kitchen with black cabinets and timber worktops"],
    ["1615874959474-d609969a20ed", "Sage bedroom with plants and woven lights"],
    ["1507652313519-d4e9174996dd", "Freestanding bath beside a textured plaster wall"],
  ],
  "EST-1009": [
    ["1613545325268-9265e1609167", "Bright double-height living room with a stone fireplace"],
    ["1613545325278-f24b0cae1224", "Open living floor seen from below a mezzanine"],
    ["1502005097973-6a7082348e28", "Pale timber kitchen opening to a garden"],
    ["1505693416388-ac5ce068fe85", "Bedroom with a tufted headboard and patterned linen"],
    ["1501183638710-841dd1904471", "Sitting room with exposed beams and a timber fireplace"],
  ],
  "EST-1010": [
    ["1599809275671-b5942cabc7a2", "Warm stucco villa with arched terraces and a pool at sunset"],
    ["1600210491892-03d54c0aaf87", "Living room with oak beams and arched windows"],
    ["1617806118233-18e1de247200", "Dining room with green velvet chairs and a round mirror"],
    ["1507089947368-19c1da9775ae", "White kitchen island with black stools and glass pendants"],
    ["1615529162924-f8605388461d", "Dark green bedroom with a rattan bench"],
  ],
  "EST-1011": [
    ["1564078516393-cf04bd966897", "Double-height living room with tall windows at dusk"],
    ["1618219740975-d40978bb7378", "Dark sitting room with three lit artworks"],
    ["1564540586988-aa4e53c3d799", "Black kitchen with a patterned stone wall"],
    ["1616594039964-ae9021a400a0", "Charcoal bedroom with a channeled velvet bed"],
    ["1540932239986-30128078f3c5", "Copper pendant lights"],
  ],
  "EST-1012": [
    ["1618221639244-c1a8502c0eb9", "Living room set into a wide bay window"],
    ["1522708323590-d24dbb6b0267", "Apartment living and dining area with red armchairs"],
    ["1616047006789-b7af5afb8c20", "Tan sofa below an arched mirror"],
    ["1540518614846-7eded433c457", "Bedroom with navy curtains and orange accents"],
    ["1618220252344-8ec99ec624b1", "Entrance hall with a large round mirror"],
  ],
  "EST-1013": [
    ["1580587771525-78b9dba3b914", "Modern villa with wide terraces and a garden pool"],
    ["1600596542815-ffad4c1539a9", "White modern villa with a roof terrace above a long pool"],
    ["1618221710640-c0eaaa2adb49", "Tall white living room with rust armchairs"],
    ["1556912167-f556f1f39fdf", "White kitchen with a long timber island"],
    ["1566665797739-1674de7a421a", "Bedroom with a blue upholstered wall and low lights"],
  ],
  "EST-1014": [
    ["1582407947304-fd86f028f716", "Glass residential towers against a clear sky"],
    ["1567767292278-a4f21aa2d36e", "Living room with a glass table and large abstract painting"],
    ["1600684388091-627109f3cd60", "Minimal kitchen with matte dark cabinets"],
    ["1600121848594-d8644e57abab", "Black, white and gray sitting room"],
    ["1618773928121-c32242e63f39", "Bedroom with paneled walls and warm lamps"],
  ],
  "EST-1015": [
    ["1512453979798-5ea266f8880c", "Dubai skyline at sunset"],
    ["1565183997392-2f6f122e5912", "Open living room with a large pop-art canvas"],
    ["1616137148650-4aa14651e02b", "Gray sofa beneath three monochrome prints"],
    ["1595526114035-0d45ed16cfbf", "White bedroom with a monochrome photograph"],
    ["1618220048045-10a6dbdf83e0", "Wall of framed artworks above a white console"],
  ],
  "EST-1016": [
    ["1504615755583-2916b52192a3", "Brick and white mews house with a garage and flower boxes"],
    ["1502005229762-cf1b2da7c5d6", "Open timber stair in a bright hall"],
    ["1505691938895-1758d7feb511", "Cream sofa with blue cushions below a painting"],
    ["1600489000022-c2086d79f9d4", "Charcoal shaker kitchen with brass details"],
    ["1559599238-308793637427", "Gray bedroom with a gilded mirror"],
  ],
  "EST-1017": [
    ["1536376072261-38c75010e6c9", "Loft with a brick column, shelving and a long table"],
    ["1536437075651-01d675529a6b", "Industrial room with a leather chesterfield and timber table"],
    ["1534595038511-9f219fe0c979", "Attic sitting room with sloping roof windows"],
    ["1484154218962-a197022b5858", "White kitchen with black pendants and bar stools"],
    ["1584622650111-993a426fbf0a", "Bathroom with a glass shower and navy vanity"],
  ],
  "EST-1018": [
    ["1615874694520-474822394e73", "Blue-gray sitting room with bookshelves and a lit fire"],
    ["1616486701797-0f33f61038ec", "Dining room with navy curtains and gray chairs"],
    ["1556912173-3bb406ef7e77", "White kitchen with a marble island and range"],
    ["1618221118493-9cfa1a1c00da", "Blue bedroom with a woven pendant"],
    ["1618219908412-a29a1bb7b86e", "Hall with a round mirror and cane sideboard"],
  ],
  "EST-1019": [
    ["1512917774080-9991f1c4c750", "Low modern house with a pool and paved terrace"],
    ["1618221195710-dd6b41faaea6", "Living room with a long sofa and clerestory window"],
    ["1600566752229-250ed79470f8", "White kitchen with a marble splashback and timber stools"],
    ["1578683010236-d716f9a3f461", "Open bedroom suite with a glass wall and sitting area"],
    ["1616486338812-3dadae4b4ace", "Cream living room with a sectional sofa"],
  ],
  "EST-1020": [
    ["1515263487990-61b07816b324", "Modern residential building against a clear sky"],
    ["1560448204-e02f11c3d0e2", "Living room with large windows and turquoise cushions"],
    ["1560448205-4d9b3e6bb6db", "Bedroom with turquoise linen and a wide window"],
    ["1560448204-603b3fc33ddc", "Sitting area with a timber table and floor lamps"],
    ["1560448075-cbc16bb4af8e", "Compact kitchen with a breakfast bar"],
  ],
  "EST-1021": [
    ["1564013799919-ab600027ffc6", "Verandah house with a swimming pool and palms"],
    ["1600573472550-8090b5e0745e", "Dining area with black-framed glass looking out to a pool"],
    ["1600566753086-00f18fb6b3ea", "Living room with a blue sofa and an open staircase"],
    ["1600566753151-384129cf4e3e", "Sitting room opening onto a pool terrace"],
    ["1600573472591-ee6b68d14c68", "Bedroom with sliding doors to a screened balcony"],
  ],
  "EST-1022": [
    ["1582268611958-ebfd161ef9cf", "Glass-fronted modern house with a pool terrace"],
    ["1615529182904-14819c35db37", "Olive-toned living room with woven pendants"],
    ["1556911220-bff31c812dba", "Gray and white kitchen with lemons on the counter"],
    ["1631049307264-da0ec9d70304", "Bedroom with a tall gray headboard and window"],
    ["1618220179428-22790b461013", "Console with a round mirror and orange armchair"],
  ],
  "EST-1023": [
    ["1475855581690-80accde3ae2b", "Gabled white house with a terracotta roof and wide lawn"],
    ["1545083036-b175dd155a1d", "Family room with a bay window seat and bookshelves"],
    ["1495433324511-bf8e92934d90", "Cream country kitchen with a turquoise island"],
    ["1560185008-b033106af5c3", "Dining and sitting room with garden windows"],
    ["1505693314120-0d443867891c", "Bedroom with a curved headboard and mirrored cabinets"],
  ],
  "EST-1024": [
    ["1493809842364-78817add7ffb", "Apartment living room with parquet floor and a blue sofa"],
    ["1583847268964-b28dc8f51f92", "Pale sitting room with a gray sofa and plants"],
    ["1522771739844-6a9f6d5f14af", "Bedroom corner with navy cushions and a reading lamp"],
    ["1484101403633-562f891dc89a", "Blue sofa beneath a framed print"],
  ],
  "EST-1025": [
    ["1613977257592-4871e5fcd7c4", "White villa with a pool and shaded terrace"],
    ["1613977257365-aaae5a9817ff", "White villa with sun loungers beside the pool"],
    ["1613977257363-707ba9348227", "White villa seen across its swimming pool"],
    ["1583845112203-29329902332e", "Bedroom with whitewashed walls and a rattan screen"],
  ],
  "EST-1026": [
    ["1533104816931-20fa691ff6ca", "Whitewashed island house with an outdoor stair and bougainvillea"],
    ["1582719508461-905c673771fd", "Pool deck with sun loungers overlooking the sea"],
    ["1613553474179-e1eda3ea5734", "Plaster-walled bedroom with a steel-framed door"],
    ["1617325247661-675ab4b64ae2", "Bedroom with bleached oak and white linen"],
    ["1519710164239-da123dc03ef4", "White corner with a round table and tall leaves"],
  ],
};

export function photosFor(listingId: string): PropertyImage[] {
  return (SETS[listingId] ?? []).map(([id, alt]) => ({ src: unsplash(id), alt }));
}
