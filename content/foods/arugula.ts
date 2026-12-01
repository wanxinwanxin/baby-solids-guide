import type { Food } from "@/content-schema/food";
import { SOURCES } from "../sources";

const arugula: Food = {
  slug: "arugula",
  name: "Arugula",
  aliases: ["rocket", "roquette", "rucola", "garden rocket", "wild rocket", "baby arugula"],
  category: "vegetable",
  minAgeMonths: 6,
  ironRich: false,
  commonAllergen: null,
  chokingRisk: "moderate",
  chokingNotes:
    "Arugula leaves are thin: a wilted leaf turns slick and can drape flat over the airway like a piece of film, the same hazard as spinach, while a raw leaf is springy and hard for a baby to chew into a safe swallow. The thicker stems of mature arugula also cook up stringy. Mitigate by wilting, squeezing dry, and mincing the leaves finely, folding them into a food with body (mash, porridge, egg, pasta), and pinching off thick stems; never serve whole leaves, raw or cooked.",
  nutritionHighlights: [
    "A source of vitamin K for normal blood clotting",
    "Provides folate, needed for rapid cell growth",
    "Contributes some calcium and vitamin C, in modest amounts at the small portions a baby eats",
  ],
  prepSpecs: [
    {
      band: "6-8m",
      form: "Arugula wilted for 30–60 seconds, squeezed firmly dry, and minced into flecks no bigger than your pinky nail, folded through a mash, porridge, soft omelette strip, or sauce on soft pasta.",
      passFailTest:
        "Spread the mince on a plate: no fleck bigger than a pinky nail, no stem thread trailing, and nothing you can lift out as an intact leaf. Squeeze a pinch between your fingers — no water should drip out.",
      whyThisForm:
        "A fist-grasping baby eats arugula only as a passenger inside other foods; fine flecks carried by a mash or omelette cannot drape over the airway the way a whole slick leaf can, and the quick wilt softens the peppery bite.",
      prepSteps: [
        "Pinch off any thick, stringy stems (baby arugula stems are tender enough to keep), then swish the leaves in a bowl of cold water, lift them out, and repeat until no grit settles on the bottom.",
        "Wilt a large handful in a hot pan with a splash of water or a few drops of olive oil for 30–60 seconds, stirring, just until it collapses and turns dark green.",
        "Let it cool for a minute, then squeeze it hard in your fist or a clean towel until no more water drips out.",
        "Chop in both directions until the pieces look like green confetti, then fold into mashed potato, oatmeal, rice porridge, a well-cooked omelette cut into finger-width strips, or a smooth tomato sauce on soft pasta.",
      ],
      commonMistakes: [
        "Serving whole wilted leaves — soft, but exactly the thin, draping shape to avoid.",
        "Skipping the squeeze, which leaves the dish watery and the flecks slick enough to slide around the mouth.",
        "Leaving in the thick stems of mature or wild arugula, which cook up stringy.",
      ],
      cutDiagram: "shred",
      media: [],
    },
    {
      band: "9-12m",
      form: "Wilted arugula chopped to pieces no bigger than a pinky nail and stirred through scrambled egg, soft pasta, risotto, or mashed potato so that every piece arrives attached to a food with body.",
      passFailTest:
        "Pull a spoonful apart: any piece of leaf you can peel off as a flat sheet bigger than a pinky nail needs more chopping.",
      whyThisForm:
        "Pincer-stage babies pick up soft mixed pieces well, but a free-floating slick leaf is still a draping hazard, so arugula keeps riding inside other textures — which also tempers its pepper for a new palate.",
      prepSteps: [
        "Wash, wilt, squeeze, and chop as for 6–8 months; the pieces can now be a little coarser, up to pinky-nail size.",
        "Stir into scrambled eggs during the last minute of cooking, or into risotto, soft pasta, or mashed potato just off the heat.",
        "Serve as self-feedable mixed pieces or preloaded spoonfuls, a few at a time.",
      ],
      commonMistakes: [
        "Handing over a raw leaf from the salad bowl because the baby reaches for it — raw leaves are thin, springy, and too hard to chew into a safe swallow.",
        "Scraping the arugula off an adult pizza or dressed salad for the baby — both are salted and seasoned for grown-ups.",
      ],
      cutDiagram: "shred",
      media: [],
    },
    {
      band: "12-24m",
      form: "Chopped wilted arugula through family dishes, with raw arugula only late in this band, finely chopped to pinky-nail flecks and mixed into a soft food such as ricotta, mashed avocado, or scrambled egg, never as whole leaves.",
      passFailTest:
        "Lift a forkful: nothing should come up as an intact leaf or a long stem, and every raw fleck should fit on a pinky nail.",
      whyThisForm:
        "Toddlers chew better, but thin, springy raw leaves still need molars to grind them, so raw arugula arrives only as small flecks held in a soft food while the child learns to manage the texture.",
      prepSteps: [
        "Keep stirring chopped wilted arugula into eggs, pasta, risotto, and soups, setting the toddler's portion aside before salt, parmesan, or a salty dressing goes on.",
        "Late in this band, chop raw baby arugula finely and stir a pinch into ricotta, mashed avocado, or soft scrambled egg.",
      ],
      commonMistakes: [
        "Serving a pile of dressed salad leaves because the toddler eats other raw foods — whole raw leaves stay off the plate through this band.",
      ],
      media: [],
    },
  ],
  firstFoodPick: false,
  flavorPairings: ["egg", "potato", "pasta", "ricotta"],
  tips: [
    "Cooking tames the pepper: a 30–60 second wilt turns arugula's sharp bite much milder, so start with cooked arugula and save raw flecks for toddlerhood.",
    "Choose baby arugula for the first tries — its leaves are thinner and milder than mature or wild rocket, which bites harder and has stringier stems.",
    "Squeeze hard after wilting: a fist-wrung ball of arugula minces into clean flecks, while wet leaves smear, clump, and slide.",
    "A big handful wilts down to a tablespoon or two, so cook the whole bag at once, squeeze, mince, and freeze in ice-cube portions to drop into eggs, porridge, or sauce.",
    "The peppery taste can take many relaxed offers to accept — pair it with mild, creamy foods like potato, ricotta, or egg, and keep offering small amounts without pressure.",
  ],
  sources: [SOURCES.nhsFrom6Months, SOURCES.wicGuide, SOURCES.cdcFoodsAndDrinks],
  nutrients: ["folate", "calcium", "vitaminC"],
  servingGuidance: [
    {
      band: "6-8m",
      typicalAmount:
        "A teaspoon or two of minced wilted arugula folded through a mash, porridge, or omelette strip — a garnish-scale start is plenty, and a taste counts even if little goes down.",
    },
    {
      band: "9-12m",
      typicalAmount:
        "About a tablespoon of chopped wilted arugula mixed through eggs, pasta, risotto, or potato — the baby decides how much to eat.",
    },
    {
      band: "12-24m",
      typicalAmount:
        "A tablespoon or two of chopped arugula through family dishes, or a pinch of raw flecks in a soft food late in this band — offered without pressure, eaten or not.",
    },
  ],
  watchOuts: [
    "Arugula often arrives on salty adult food — pizza, salads in dressing, shaved parmesan — so make the baby's portion from plain arugula with no added salt.",
    "Arugula pesto usually contains pine nuts (a tree-nut allergen) and parmesan (a milk allergen), plus salt; make a baby batch without salt, blended completely smooth, and include nuts or cheese only once each has been introduced on its own.",
    "Arugula holds grit and soil between its leaves and, like other leafy greens, can carry germs from the field — wash loose or bunched leaves in several changes of cold water, keep them chilled, and use them within a few days.",
  ],
  emoji: "🥬",
  cuisineTags: ["italian"],
};

export default arugula;
