import type { Food } from "@/content-schema/food";
import { SOURCES } from "../sources";

const boneMarrow: Food = {
  slug: "bone-marrow",
  name: "Bone marrow",
  aliases: ["beef bone marrow", "roasted bone marrow", "marrow bones", "marrow bone"],
  category: "fat-other",
  minAgeMonths: 6,
  ironRich: false,
  commonAllergen: null,
  chokingRisk: "moderate",
  chokingNotes:
    "Cooked marrow is soft fat that melts on the tongue — the hazard is the bone. A sawn marrow bone has sharp edges, and chips or splinters of bone can break off into the marrow during cutting, roasting, or scooping; small bone pieces are a recognized choking hazard. Mitigate by never handing the bone to the baby, scooping the marrow out in the kitchen, and spreading every batch out to check for bone chips before serving.",
  nutritionHighlights: [
    "Almost all fat, so it is very energy-dense — a little adds real calories to a small meal",
    "Fat in the same meal helps the body absorb fat-soluble nutrients, such as the beta-carotene in orange vegetables served alongside",
    "Rich, savory flavor with no salt needed, which can make plain grains and vegetables more appealing",
  ],
  prepSpecs: [
    {
      band: "6-8m",
      form: "About half a teaspoon of thoroughly cooked, bone-free marrow smeared thin on a finger-length strip of soft toast or soft-cooked sweet potato, or stirred into porridge or a vegetable mash.",
      passFailTest:
        "Spread the scooped marrow on a plate with the back of a spoon and run a clean fingertip through all of it: it should feel smooth and soft throughout, with nothing gritty, hard, or sharp, and no firm pink or blood-red spots. Any hard bit is bone and comes out.",
      whyThisForm:
        "At this age babies gnaw on finger-length strips held in a fist and eat thick mashes from a preloaded spoon, so marrow works as a thin spread or stir-in that enriches a food the baby can manage — the baby gets the food carrying the marrow, never the bone.",
      prepSteps: [
        "Ask the butcher for beef marrow bones split lengthwise (canoe-cut) or cut crosswise into 2-inch (5 cm) pieces; rinse them under cold water and wipe away any bone dust or loose chips.",
        "Roast cut side up on a foil-lined tray at 450°F (230°C) — 15–20 minutes for canoe-cut bones, 20–25 minutes for cross-cut pieces — until the marrow is soft, hot, and bubbling all the way through and just starting to pull away from the bone; with a thermometer, the center should read at least 160°F (71°C).",
        "Let the bones cool for 5 minutes, then scoop the marrow onto a plate with a small spoon, scraping gently rather than digging into the bone wall.",
        "Run the fingertip check for chips, then smear a thin layer on a toast strip — or on a soft-cooked sweet potato strip if wheat has not been introduced yet — or stir about half a teaspoon into warm porridge or a vegetable mash.",
      ],
      commonMistakes: [
        "Handing the baby the bone to gnaw on — the sawn edges are sharp, and splinters can break off in the mouth.",
        "Serving restaurant or adult roasted marrow, which is usually finished with flaky salt.",
        "Roasting so long that the marrow renders into a pool of liquid fat — pull the tray when it is soft and bubbling but still holds its shape.",
        "Using toast as the carrier before wheat has been introduced — introduce wheat on its own first, and use sweet potato or a mash until then.",
      ],
      cutDiagram: "thin-spread",
      media: [],
    },
    {
      band: "9-12m",
      form: "Scooped, bone-free marrow stirred into rice, porridge, or mashed vegetables, or spread thin on toast fingers about the width of an adult finger, with about a teaspoon shared across the meal.",
      passFailTest:
        "Run the fingertip chip check on every batch; on toast the layer should be thin enough to see the bread through it, and stirred into rice it should leave a light gloss rather than a pool of fat.",
      whyThisForm:
        "Pincer-stage babies are self-feeding toast fingers and soft mixed rice, and marrow's job stays the same — a rich, salt-free enricher on a food they can hold, never a food of its own and never with the bone in reach.",
      prepSteps: [
        "Cook, scoop, and check the marrow as for 6–8 months, or push it out of bones simmered in an unsalted soup (see tips).",
        "Stir about a teaspoon into warm rice, porridge, or mashed vegetables, or spread a thin layer on toast and cut it into fingers or pinky-nail pieces.",
        "Keep leftover scooped marrow in a covered dish in the fridge and use it within 3–4 days.",
      ],
      commonMistakes: [
        "Serving a spoonful of marrow as a main course — it fills a small stomach with fat and leaves less room for the iron-rich foods a baby needs at this age.",
        "Leaving the roasted bones on the table within the baby's reach while the family eats.",
      ],
      cutDiagram: "thin-spread",
      media: [],
    },
    {
      band: "12-24m",
      form: "Bone-free marrow spread thin on toast or mixed into family dishes such as rice, mashed potato, risotto, or stew, about a teaspoon at a time, with the bone itself still never handed over.",
      passFailTest:
        "Check the scooped marrow for chips with a clean fingertip, then look over the toddler's plate before it goes down: no piece of bone, however small, anywhere on it.",
      whyThisForm:
        "Toddlers bite and chew well enough to share the family's marrow on toast, but sawn bone edges and chips that break off are hazards at any age, so the kitchen keeps doing the scooping and checking.",
      prepSteps: [
        "Roast or simmer marrow bones for the family, scoop out the toddler's share before any salt goes on, and run the chip check.",
        "Spread it thin on toast, or stir a teaspoon into rice, potatoes, risotto, or a stew.",
      ],
      commonMistakes: [
        "Letting the toddler gnaw or suck on the bone the way adults sometimes do — the sawn edge can cut, and loose fragments can break off.",
        "Salting the whole tray before setting the toddler's portion aside.",
      ],
      cutDiagram: "thin-spread",
      media: [],
    },
  ],
  firstFoodPick: false,
  flavorPairings: ["bread", "sweet-potato", "rice", "beef"],
  tips: [
    "Ask for canoe-cut bones — split lengthwise down the middle — which expose the whole length of marrow so it lifts out in a few clean sweeps instead of being dug out of a narrow tube.",
    "For an unsalted bone soup, start the bones in cold water, boil them for 3–5 minutes once the water comes to a boil, and discard that water; then simmer in fresh unsalted water for at least 2 hours; push the marrow out of the cross-cut bones with a chopstick, check it for chips, and stir it into the baby's porridge.",
    "Scooped marrow firms up like butter in the fridge — warm a teaspoon in the baby's hot porridge or on fresh toast and it melts right in.",
    "Melted marrow holds heat like any hot fat — let it cool and test a dab on your inner wrist before it reaches the baby.",
  ],
  sources: [
    SOURCES.nhsFrom6Months,
    SOURCES.wicGuide,
    SOURCES.cdcFoodsAndDrinks,
    SOURCES.cdcChokingHazards,
  ],
  nutrients: ["healthyFats"],
  servingGuidance: [
    {
      band: "6-8m",
      typicalAmount:
        "About half a teaspoon spread or stirred into one food — an enricher served alongside an iron-rich food, not a course of its own.",
      frequency: "An occasional enricher, rotated with olive oil, butter, and other fats.",
    },
    {
      band: "9-12m",
      typicalAmount:
        "About a teaspoon spread thin on toast fingers or stirred through rice or a mash, spread across the meal rather than in one spoonful.",
    },
    {
      band: "12-24m",
      typicalAmount:
        "A teaspoon or two on toast or in family dishes — rich enough that a little goes a long way, and appetite decides the rest.",
    },
  ],
  watchOuts: [
    "Very rich: marrow is almost all fat, so a teaspoon goes a long way — a large amount at once can loosen stools, and it fills a small stomach that still needs iron-rich foods. Serve it with an iron-rich food such as beef, lentils, or iron-fortified cereal, not instead of one.",
    "Bone broths and soups for the baby, including Chinese-style pork bone soup, must be made without salt or stock cubes — season the adults' bowls after the baby's is set aside.",
    "Restaurant marrow and pre-seasoned marrow bones are salted for adults — buy plain bones from a butcher, ask for them canoe-cut for easy scooping, and cook them yourself without salt.",
  ],
  emoji: "🦴",
};

export default boneMarrow;
