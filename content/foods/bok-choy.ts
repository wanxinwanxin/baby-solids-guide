import type { Food } from "@/content-schema/food";
import { SOURCES } from "../sources";

const bokChoy: Food = {
  slug: "bok-choy",
  name: "Bok choy",
  aliases: [
    "pak choi",
    "pak choy",
    "bok choi",
    "baby bok choy",
    "shanghai bok choy",
    "shanghai greens",
    "qing cai",
  ],
  category: "vegetable",
  minAgeMonths: 6,
  ironRich: false,
  commonAllergen: null,
  chokingRisk: "moderate",
  chokingNotes:
    "Cooked bok choy leaves turn thin and slick and can drape flat over the airway like a piece of film, while the thick stem is crunchy and fibrous raw and stays firm if it cooks only as long as the leaves. Mitigate by giving the stems a longer cook than the leaves, slicing them crosswise, and mincing or chopping everything finely; never serve a whole cooked leaf, a halved baby bok choy, or raw stem pieces.",
  nutritionHighlights: [
    "Provides calcium the body absorbs well — bok choy is low in oxalates, unlike spinach, so its calcium is not locked away",
    "Provides vitamin C, which also helps plant iron absorb from foods served alongside",
    "Provides beta-carotene, which the body converts to vitamin A, and folate for rapid cell growth",
  ],
  prepSpecs: [
    {
      band: "6-8m",
      form: "Bok choy cooked until the stems squash flat and the leaves are fully wilted, then minced into flecks no bigger than your pinky nail or blended smooth, and stirred through rice porridge or a puree.",
      passFailTest:
        "Squash a cooked stem slice between thumb and finger: it should flatten with no crunch. Then spread the mince out: no fleck bigger than a pinky nail, no thread trailing from a stem piece, and nothing that lifts away as a sheet of leaf.",
      whyThisForm:
        "A fist-grasping baby eats bok choy as a passenger in porridge or puree; minced flecks carried by a thick base cannot drape over the airway like a whole soft leaf, and a fully cooked stem leaves no crunchy chunk behind.",
      prepSteps: [
        "Cut off the base so the leaves fall apart, and rinse each one under running water — grit collects where the stems overlap.",
        "Cut the green leaves away from the white or pale green stems, then slice the stems crosswise into thin strips so every fiber is cut short.",
        "Simmer the stem strips in unsalted water or broth for about 5 minutes, add the leaves, and cook 2–3 minutes more, until the stems are translucent and squash flat.",
        "Drain, chop in both directions to fine flecks — or blend with a spoonful of the cooking water until smooth — and stir into rice porridge or a puree the baby already knows.",
      ],
      commonMistakes: [
        "Cooking stems and leaves for the same time — either the stems stay crunchy or the leaves cook to slime; the stems go in first.",
        "Serving a whole soft leaf because it looks tender — cooked bok choy leaves are thin and slick, exactly the draping shape to avoid.",
        "A quick adult-style stir-fry that leaves the stem crisp — right for adults, too firm for gums.",
      ],
      cutDiagram: "shred",
      media: [],
    },
    {
      band: "9-12m",
      form: "Soft-cooked bok choy, stem and leaf together, finely chopped to pieces no bigger than a pinky nail and mixed through porridge, soft rice, tofu, scrambled egg, or short soft noodles.",
      passFailTest:
        "Pull a spoonful apart: any leaf you can peel off as a sheet bigger than a pinky nail needs more chopping, and any stem piece that still crunches needs more cooking.",
      whyThisForm:
        "Pincer-stage babies manage soft mixed pieces well, but a free-floating slick leaf is still a draping hazard, so bok choy keeps riding inside foods with body.",
      prepSteps: [
        "Separate, slice, and cook as for 6–8 months; the chop can now be a little coarser, up to pinky-nail size.",
        "Stir into soft rice, thick porridge, crumbled tofu, scrambled egg, or noodles cut short.",
        "Serve a few self-feedable spoonfuls or pieces at a time.",
      ],
      commonMistakes: [
        "Fishing a whole leaf out of the family's noodle soup or wonton broth — it is soft but still whole, and the broth is usually salted.",
      ],
      cutDiagram: "shred",
      media: [],
    },
    {
      band: "12-24m",
      form: "Soft-cooked bok choy chopped into pinky-nail pieces as its own small side or through family dishes, with raw bok choy limited to a few short, paper-thin leaf shreds late in the band, or none.",
      passFailTest:
        "No intact leaf should lift out of the dish, a stem piece should squash between two fingers with no crunch, and any raw shred should be thin enough to tear instantly between your fingers.",
      whyThisForm:
        "Toddlers chew better, but thin, slippery leaves and crunchy stems are still hard to control, so cooked bok choy stays chopped and raw bok choy stays minimal until chewing is truly strong.",
      prepSteps: [
        "When the family cooks bok choy, lift out the toddler's portion before salt, soy sauce, or oyster sauce goes in, then chop it on the board.",
        "If you offer raw bok choy at all, keep it for late in this band: a few short, paper-thin shreds of the green leaf, tossed with a few drops of oil and no salt.",
      ],
      commonMistakes: [
        "Serving a halved baby bok choy because it looks like a ready-made finger food — it is a bundle of whole slick leaves wrapped around a dense, crunchy core.",
      ],
      media: [],
    },
  ],
  firstFoodPick: false,
  flavorPairings: ["rice", "mushrooms", "tofu", "pork"],
  tips: [
    "Treat stems and leaves as two vegetables: separate them on the board, give the sliced stems a head start in the pot, and add the leaves only for the last 2–3 minutes.",
    "Cut off the base before washing so every leaf comes apart — grit hides in the cupped base of the stems, and a whole head rinsed under the tap stays gritty.",
    "Seedling bok choy — the very young plants sold in bunches at Chinese grocers — has small leaves and thread-thin stems that cook soft in 1–2 minutes and mince easily, ideal for first porridges. Baby bok choy is the same vegetable too: separate its leaves rather than serving it halved.",
    "Batch trick: cook, squeeze, and mince a whole bunch, freeze it in ice-cube portions, and drop one cube into the baby's porridge as it simmers.",
  ],
  sources: [SOURCES.nhsFrom6Months, SOURCES.wicGuide, SOURCES.cdcFoodsAndDrinks],
  nutrients: ["calcium", "vitaminC", "vitaminA", "folate"],
  servingGuidance: [
    {
      band: "6-8m",
      typicalAmount:
        "A teaspoon or two of minced bok choy stirred through porridge or puree — a garnish-scale start is exactly right.",
    },
    {
      band: "9-12m",
      typicalAmount:
        "A tablespoon of chopped cooked bok choy stirred through porridge, soft rice, tofu, or eggs.",
    },
    {
      band: "12-24m",
      typicalAmount:
        "A couple of tablespoons as its own small side or through family dishes, offered without pressure and eaten or not.",
    },
  ],
  watchOuts: [
    "Bok choy is a brassica like cabbage, so expect some extra wind at first; it usually settles as the gut gets used to brassicas.",
    "Family bok choy dishes — stir-fried with garlic, glazed with oyster sauce, or braised with shiitake in soy sauce — are seasoned for adults, so lift out the baby's portion before any salt or sauce goes in.",
    "Salted and pickled greens such as Shanghai-style xian cai and xue cai (preserved mustard greens) are very salty and stay off the baby's plate; cook fresh bok choy with no added salt.",
  ],
  emoji: "🥬",
  cuisineTags: ["chinese"],
};

export default bokChoy;
