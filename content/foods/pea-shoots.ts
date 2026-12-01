import type { Food } from "@/content-schema/food";
import { SOURCES } from "../sources";

const peaShoots: Food = {
  slug: "pea-shoots",
  name: "Pea shoots",
  aliases: ["pea sprouts", "pea tips", "pea tendrils", "pea greens", "dou miao"],
  category: "vegetable",
  minAgeMonths: 6,
  ironRich: false,
  commonAllergen: null,
  chokingRisk: "moderate",
  chokingNotes:
    "Cooked pea shoot leaves are thin and slick and can drape flat over the airway, the curly tendrils are wiry, and the lower stems stay stringy however long they cook. Mitigate by using only the tender tips and leaves, discarding tough stems, long tendrils, and the seeds and roots of boxed pea shoots, cooking until completely soft, and mincing or chopping finely; never serve a whole sprig.",
  nutritionHighlights: [
    "Provides vitamin C, which also helps plant iron absorb from foods served alongside",
    "Provides carotenoids that the body converts to vitamin A for eye and immune development",
    "Provides folate, needed for rapid cell growth",
  ],
  prepSpecs: [
    {
      band: "6-8m",
      form: "Only the tender tips and leaves of pea shoots, boiled for about 3 minutes until completely wilted and soft, then minced into flecks no bigger than your pinky nail or blended smooth, and stirred through rice porridge or a puree.",
      passFailTest:
        "Before cooking, pinch a stem with your thumbnail: parts that snap cleanly are tender enough to keep, and a stem that bends and trails a thread goes in the bin. After cooking and mincing, spread the flecks out: none bigger than a pinky nail, no tendril curl or string, and nothing that lifts away as a leaf.",
      whyThisForm:
        "A fist-grasping baby meets pea shoots as a passenger in porridge or puree; fine flecks carried by a thick base cannot drape over the airway like a wilted leaf or tangle like a curly tendril, and cooking them through removes the risk that comes with raw sprouts.",
      prepSteps: [
        "Pinch or cut off the top 5–8 cm (2–3 inches) of each stem — the leaves, buds, and soft part of the stem — snip off any long curly tendrils, and discard the rest. With boxed pea shoots, cut well above the seeds and roots and discard them.",
        "Rinse under running water, then boil in unsalted water for about 3 minutes, until completely wilted, dark green, and steaming hot all the way through.",
        "Drain, press out the water, and mince in both directions to fine flecks — or blend with a spoonful of the cooking water until smooth.",
        "Stir into rice porridge, mashed potato, or another puree the baby already knows.",
      ],
      commonMistakes: [
        "A 10-second dip in boiling water, the way restaurants keep pea shoots bright and crisp — for a baby, pea shoots are always cooked through.",
        "Keeping the lower stems and long tendrils — they stay wiry and stringy however long they cook.",
        "Serving a whole wilted sprig because it looks soft — the leaves are thin and slick, exactly the draping shape to avoid.",
      ],
      cutDiagram: "shred",
      media: [],
    },
    {
      band: "9-12m",
      form: "Thoroughly cooked pea shoot tips and leaves, finely chopped to pieces no bigger than a pinky nail and mixed through porridge, soft rice, scrambled egg, tofu, or short soft noodles.",
      passFailTest:
        "Pull a spoonful apart: any leaf you can peel off as a sheet bigger than a pinky nail needs more chopping, and any piece that trails a thread or a tendril curl comes out.",
      whyThisForm:
        "Pincer-stage babies manage soft mixed pieces well, but a free-floating slick leaf or a wiry tendril is still a hazard, so pea shoots keep riding inside foods with body.",
      prepSteps: [
        "Trim, cook, and chop as for 6–8 months — still a full 3-minute boil; the chop can now be a little coarser, up to pinky-nail size.",
        "Stir into soft rice, thick porridge, scrambled egg, crumbled tofu, or noodles cut short.",
        "Serve a few self-feedable spoonfuls or pieces at a time.",
      ],
      commonMistakes: [
        "Fishing a whole sprig out of the family's soup or hot pot — it is soft but still whole and stringy, and the broth is usually salted.",
      ],
      cutDiagram: "shred",
      media: [],
    },
    {
      band: "12-24m",
      form: "Thoroughly cooked pea shoots chopped into pinky-nail pieces through family dishes such as noodles, soups, or fried rice, and never raw in salads, sandwiches, or as a garnish.",
      passFailTest:
        "No whole sprig or tendril should lift out of the dish, every piece should be dark green and fully collapsed rather than bright and crisp, and nothing should trail a thread.",
      whyThisForm:
        "Toddlers chew better but still manage thin, clingy leaves and wiry stems poorly, and young children remain among the groups FDA advises to avoid raw or lightly cooked sprouts, so pea shoots stay cooked and chopped.",
      prepSteps: [
        "When the family cooks pea shoots, cook them through, then lift out the toddler's portion before salt, seasoned broth, or salted egg goes in, and chop it on the board.",
        "Stir the chopped, fully cooked pea shoots into the toddler's noodles, soup, or fried rice.",
      ],
      commonMistakes: [
        "Sharing the raw pea shoots from an adult salad, sandwich, or plate garnish — raw sprouts stay off a young child's plate.",
      ],
      media: [],
    },
  ],
  firstFoodPick: false,
  flavorPairings: ["egg", "rice", "tofu", "rice-noodles"],
  tips: [
    "Trim by the snap test: bend each stem, keep everything above the point where it snaps cleanly, and cut off everything below, where it only bends and strings.",
    "Pea shoots shrink hard in the pot — a big handful cooks down to a spoonful or two — so cook a whole bunch, mince it, and freeze ice-cube portions to use one cube per meal.",
    "Keep pea shoots in the fridge at 40°F (4°C) or below, use them within a day or two, and throw out any that turn slimy or smell musty.",
    "Cooking them through dulls the bright green and softens the sweet pea flavor a little — a fair trade, and the mild sweetness still comes through in porridge.",
  ],
  sources: [SOURCES.fdaProduce, SOURCES.nhsFrom6Months, SOURCES.wicGuide, SOURCES.cdcFoodsAndDrinks],
  nutrients: ["vitaminC", "vitaminA", "folate"],
  servingGuidance: [
    {
      band: "6-8m",
      typicalAmount:
        "A teaspoon or two of minced or blended cooked pea shoots stirred through porridge or puree — a garnish-scale start is exactly right.",
    },
    {
      band: "9-12m",
      typicalAmount:
        "A tablespoon of chopped cooked pea shoots stirred through porridge, soft rice, eggs, or tofu.",
    },
    {
      band: "12-24m",
      typicalAmount:
        "A couple of tablespoons of chopped cooked pea shoots through family dishes, offered without pressure and eaten or not.",
    },
  ],
  watchOuts: [
    "Always cook pea shoots through for babies and toddlers — never raw or lightly cooked. Boxed pea shoots are sprouted from seed in warm, humid conditions that also suit bacteria, and FDA advises children and others more vulnerable to foodborne illness to avoid raw or lightly cooked sprouts of any kind.",
    "Family pea shoot dishes — stir-fried with garlic, or served in rich broth with salted duck egg and century egg — are seasoned for adults, so lift out the baby's cooked portion before any salt, seasoned broth, or salty egg goes in.",
  ],
  emoji: "🌱",
  cuisineTags: ["chinese"],
};

export default peaShoots;
