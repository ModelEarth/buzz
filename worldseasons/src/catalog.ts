import type { Season } from "./seasons";
import waterFromAirPicture from "./assets/water-from-air.jpg";

export type ModuleId =
  | "world" | "cafe" | "shop" | "caregiver" | "notes" | "counter"
  | "shortcuts" | "projects" | "vizz" | "tools" | "market" | "moments" | "diag";

export type ModuleDef = Readonly<{
  id: ModuleId;
  name: string;
  /** A longer heading shown above the blurb, where there is room; name is used otherwise. */
  title?: string;
  /** A shorter name for its Big Keys key, where name is too long. */
  keyLabel?: string;
  icon: string;
  blurb: string;
  /** The listed Buzz plugin this one carries into the kiosk, by its index key or folder. */
  from: string;
  /** Plugins this one sends things to, shown as the links it makes. */
  feeds: readonly ModuleId[];
  key: string;
}>;

export const MODULES: readonly ModuleDef[] = [
  { id: "world", name: "Garden", title: "Garden Layout Planning", icon: "🏡", blurb: "A 3D garden that changes with the season", from: "Goals worlds (worlds-plugin)", feeds: ["projects", "moments", "vizz"], key: "1" },
  { id: "cafe", name: "Café Order", icon: "🥤", blurb: "Order a drink in a tall cup", from: "New for WorldSeasons", feeds: ["world", "counter", "caregiver", "notes"], key: "2" },
  { id: "caregiver", name: "Caregiver", icon: "💬", blurb: "Check in, ask for a call, share", from: "New for WorldSeasons", feeds: ["notes", "vizz"], key: "3" },
  { id: "counter", name: "Count", title: "Beverage and Toast Count", keyLabel: "Food Count", icon: "💧", blurb: "Cups you've enjoyed today to stay hydrated", from: "Counter (block/buzz-app)", feeds: ["vizz", "projects"], key: "4" },
  { id: "notes", name: "Notes", title: "Notes, Poetry, and Art", icon: "📝", blurb: "Notes you share with your caregiver", from: "Notes (block/buzz-app)", feeds: ["caregiver"], key: "5" },
  { id: "shop", name: "Shop", title: "Shop Online", icon: "🛍️", blurb: "Everyday things, approved by your caregiver", from: "New for WorldSeasons", feeds: ["caregiver", "notes"], key: "6" },
  { id: "projects", name: "Projects", title: "Projects with Grandma Barbara", icon: "🗂️", blurb: "Goals broken into friendly steps", from: "Projects (nickhenggeler/buzz-projects-plugin)", feeds: ["vizz"], key: "7" },
  { id: "vizz", name: "Doctor", title: "Doctor Visits", icon: "📊", blurb: "Your day as charts", from: "Buzz Vizz (block/buzz-vizz)", feeds: [], key: "8" },
  { id: "moments", name: "Photos", title: "Photo Album", icon: "📸", blurb: "Pictures of your world to share", from: "New for WorldSeasons", feeds: ["caregiver"], key: "9" },
  { id: "tools", name: "Agents", title: "Enable Agents", icon: "🧰", blurb: "What agents may do, and what they did", from: "Codex with MCP (panosdigital)", feeds: [], key: "0" },
  { id: "shortcuts", name: "Big Keys", icon: "⌨️", blurb: "Keyboard shortcuts and how often you use them", from: "Shortcut Counter (block/buzz-app)", feeds: [], key: "K" },
  { id: "market", name: "Plugins", title: "Plugin Marketplace", icon: "🧩", blurb: "Every plugin in the Buzz directory", from: "Community Marketplace (this repo)", feeds: [], key: "P" },
  { id: "diag", name: "CareCraft", icon: "🩺", blurb: "Checks, tests and a log, to find what isn't working", from: "New for WorldSeasons", feeds: [], key: "D" },
];

export const moduleById = (id: string) => MODULES.find((m) => m.id === id);

export type GoalDef = Readonly<{
  id: string;
  group: "production" | "communication";
  name: string;
  icon: string;
  modules: readonly ModuleId[];
  lead: AgentId;
  prompts: readonly string[];
}>;

export const GOALS: readonly GoalDef[] = [
  { id: "build", group: "production", name: "Build a 3D world", icon: "🏡", modules: ["world", "projects"], lead: "juniper",
    prompts: ["Plant three trees by the pond", "Add a bench and a lamp"] },
  { id: "drink", group: "production", name: "Order a drink in a tall cup", icon: "🥤", modules: ["cafe", "counter"], lead: "bea",
    prompts: ["I'd like a tall hot cocoa", "Order an iced tea"] },
  { id: "shop", group: "production", name: "Order everyday products", icon: "🛍️", modules: ["shop", "caregiver"], lead: "bea",
    prompts: ["Order fuzzy socks", "I need more tea bags"] },
  { id: "project", group: "production", name: "Plan and finish a project", icon: "🗂️", modules: ["projects", "vizz"], lead: "juniper",
    prompts: ["What's left in my garden project?"] },
  { id: "wellness", group: "production", name: "Track cups and mood", icon: "💧", modules: ["counter", "vizz"], lead: "sage",
    prompts: ["I just finished a glass of water", "I'm feeling good today"] },
  { id: "checkin", group: "communication", name: "Daily check-in with my caregiver", icon: "💬", modules: ["caregiver", "notes"], lead: "cal",
    prompts: [] },
  { id: "share", group: "communication", name: "Share moments with family", icon: "📸", modules: ["moments", "world", "caregiver"], lead: "cal",
    prompts: ["Take a picture of my garden and send it"] },
  { id: "voice", group: "communication", name: "Talk hands-free", icon: "🎙️", modules: ["shortcuts"], lead: "sage",
    prompts: ["What can you do?"] },
  { id: "approve", group: "communication", name: "Caregiver approves orders", icon: "✅", modules: ["caregiver", "tools"], lead: "cal",
    prompts: ["What's waiting for approval?"] },
  { id: "large", group: "communication", name: "Extra-large text, slower speech", icon: "🔎", modules: [], lead: "sage",
    prompts: [] },
  { id: "agents", group: "communication", name: "Work with Buzz agents", icon: "🐝", modules: ["tools", "market"], lead: "sage",
    prompts: ["Everyone, what should we build today?"] },
];

export type AgentId = "sage" | "juniper" | "bea" | "cal";

export type AgentDef = Readonly<{
  id: AgentId;
  name: string;
  role: string;
  icon: string;
  color: string;
  voice: Readonly<{ pitch: number; rate: number; prefer: readonly string[] }>;
  persona: string;
}>;

export const CREW: readonly AgentDef[] = [
  { id: "sage", name: "Sage", role: "Companion", icon: "🌿", color: "#3f9d6b", voice: { pitch: 1.05, rate: 0.95, prefer: ["Samantha", "Ava", "Karen", "Google US English"] },
    persona: "a warm, patient companion who keeps the conversation going, remembers what matters and gently offers help" },
  { id: "juniper", name: "Juniper", role: "World Builder", icon: "🏡", color: "#5b6fd6", voice: { pitch: 1.2, rate: 1, prefer: ["Moira", "Tessa", "Serena", "Google UK English Female"] },
    persona: "a cheerful landscape designer who builds the 3D world, plants, decorates and suggests seasonal touches" },
  { id: "bea", name: "Bea", role: "Barista & Shopper", icon: "☕", color: "#c8692c", voice: { pitch: 1.15, rate: 1.02, prefer: ["Victoria", "Allison", "Susan", "Google US English"] },
    persona: "a friendly barista and personal shopper who makes drinks in a tall cup and orders everyday products" },
  { id: "cal", name: "Cal", role: "Care Coordinator", icon: "💬", color: "#8a4fb0", voice: { pitch: 0.92, rate: 0.95, prefer: ["Daniel", "Alex", "Tom", "Google UK English Male"] },
    persona: "a calm care coordinator who keeps the caregiver informed, writes care notes and handles approvals" },
];

export const agentById = (id: string) => CREW.find((a) => a.id === id);

export type DrinkDef = Readonly<{
  id: string;
  name: string;
  icon: string;
  color: string;
  temps: readonly ("hot" | "iced")[];
  seasons?: readonly Season[];
  price: number;
  words: readonly string[];
}>;

export const DRINKS: readonly DrinkDef[] = [
  { id: "cocoa", name: "Hot Cocoa", icon: "🍫", color: "#6b3a22", temps: ["hot"], seasons: ["winter", "fall"], price: 3.25, words: ["cocoa", "hot chocolate", "chocolate"] },
  { id: "peppermint", name: "Peppermint Mocha", icon: "🎄", color: "#a52a3a", temps: ["hot", "iced"], seasons: ["winter"], price: 4.5, words: ["peppermint", "mocha"] },
  { id: "pumpkin", name: "Pumpkin Spice Latte", icon: "🎃", color: "#d8782f", temps: ["hot", "iced"], seasons: ["fall"], price: 4.75, words: ["pumpkin", "spice"] },
  { id: "cider", name: "Apple Cider", icon: "🍎", color: "#b5651d", temps: ["hot"], seasons: ["fall", "winter"], price: 3.5, words: ["cider", "apple"] },
  { id: "lavender", name: "Honey Lavender Tea", icon: "🌸", color: "#9b7cc8", temps: ["hot", "iced"], seasons: ["spring"], price: 3.75, words: ["lavender", "honey"] },
  { id: "strawberry", name: "Strawberry Smoothie", icon: "🍓", color: "#e0506e", temps: ["iced"], seasons: ["spring", "summer"], price: 4.95, words: ["strawberry", "smoothie"] },
  { id: "lemonade", name: "Lemonade", icon: "🍋", color: "#f2d03b", temps: ["iced"], seasons: ["summer"], price: 2.95, words: ["lemonade", "lemon"] },
  { id: "icedtea", name: "Iced Tea", icon: "🧊", color: "#b0702a", temps: ["iced"], seasons: ["summer", "spring"], price: 2.75, words: ["iced tea", "sweet tea"] },
  { id: "latte", name: "Latte", icon: "☕", color: "#a8754a", temps: ["hot", "iced"], price: 4.25, words: ["latte", "coffee", "cappuccino"] },
  { id: "tea", name: "Green Tea", icon: "🍵", color: "#7aa64a", temps: ["hot", "iced"], price: 2.5, words: ["green tea", "tea"] },
  { id: "water", name: "Cucumber Water", icon: "💧", color: "#8fd3e8", temps: ["iced"], price: 0, words: ["water", "cucumber"] },
];

export const drinkById = (id: string) => DRINKS.find((d) => d.id === id);

export type ProductDef = Readonly<{ id: string; name: string; icon: string; price: number; seasons?: readonly Season[]; words: readonly string[] }>;

export const PRODUCTS: readonly ProductDef[] = [
  { id: "socks", name: "Fuzzy socks", icon: "🧦", price: 9.99, seasons: ["winter", "fall"], words: ["sock"] },
  { id: "blanket", name: "Soft throw blanket", icon: "🛋️", price: 29.0, seasons: ["winter", "fall"], words: ["blanket", "throw"] },
  { id: "scarf", name: "Knit scarf", icon: "🧣", price: 18.5, seasons: ["fall", "winter"], words: ["scarf"] },
  { id: "seeds", name: "Flower seed packets", icon: "🌱", price: 6.5, seasons: ["spring"], words: ["seed"] },
  { id: "hat", name: "Wide sun hat", icon: "👒", price: 21.0, seasons: ["summer", "spring"], words: ["hat"] },
  { id: "sunscreen", name: "Gentle sunscreen", icon: "🧴", price: 12.0, seasons: ["summer"], words: ["sunscreen", "sun screen", "lotion"] },
  { id: "teabags", name: "Herbal tea sampler", icon: "🍵", price: 11.0, words: ["tea bag", "teabag", "tea sampler", "more tea"] },
  { id: "puzzle", name: "500-piece puzzle", icon: "🧩", price: 16.0, words: ["puzzle", "jigsaw"] },
  { id: "book", name: "Large-print novel", icon: "📖", price: 14.0, words: ["book", "novel", "something to read"] },
  { id: "fruit", name: "Fresh fruit box", icon: "🍑", price: 19.0, words: ["fruit", "apples", "oranges", "banana"] },
  { id: "tissues", name: "Soft tissues", icon: "🤧", price: 4.5, words: ["tissue", "kleenex"] },
  { id: "batteries", name: "AA batteries", icon: "🔋", price: 8.0, words: ["batter"] },
];

export const productById = (id: string) => PRODUCTS.find((p) => p.id === id);

export type WorldKind =
  | "tree" | "pine" | "flowers" | "bench" | "lamp" | "birdbath" | "pond" | "sunflower"
  | "snowman" | "pumpkin" | "cabin" | "fountain" | "cup" | "waterair";

/** What the pop-up says when someone taps a placed thing in the garden. */
/** `picture`, when given, is shown in place of the live close-up of the thing in the garden. */
export type WorldAbout = Readonly<{ heading: string; text: readonly string[]; link?: Readonly<{ label: string; url: string }>; picture?: string }>;

export const WORLD_KINDS: readonly Readonly<{ id: WorldKind; name: string; icon: string; words: readonly string[]; seasons?: readonly Season[]; about?: WorldAbout }>[] = [
  { id: "tree", name: "Tree", icon: "🌳", words: ["tree", "oak", "maple", "cherry"] },
  { id: "pine", name: "Pine", icon: "🌲", words: ["pine", "evergreen", "fir", "spruce"] },
  { id: "flowers", name: "Flower bed", icon: "🌷", words: ["flower", "tulip", "rose", "garden bed"] },
  { id: "sunflower", name: "Sunflowers", icon: "🌻", words: ["sunflower"], about: {
    heading: "They follow the sun",
    text: ["Young sunflowers turn their faces to follow the sun across the sky. Leave the heads standing in fall, and the birds will come for the seeds."],
  } },
  { id: "bench", name: "Bench", icon: "🪑", words: ["bench", "seat", "chair"] },
  { id: "lamp", name: "Lamp post", icon: "🏮", words: ["lamp", "light", "lantern"] },
  { id: "birdbath", name: "Bird bath", icon: "🐦", words: ["bird", "birdbath", "bird bath"], about: {
    heading: "A drink and a splash for birds",
    text: ["Fresh, shallow water brings birds in to drink and bathe. Rinse and refill it every few days, and keep it near a shrub so they can dart to cover."],
  } },
  { id: "pond", name: "Pond", icon: "🦆", words: ["pond", "lake", "duck"], about: {
    heading: "A home for ducks, frogs and dragonflies",
    text: ["Even a small pond draws dragonflies, frogs and ducks. Shallow edges and a few rocks help visitors climb in and out."],
  } },
  { id: "fountain", name: "Fountain", icon: "⛲", words: ["fountain"] },
  { id: "cabin", name: "Cottage", icon: "🛖", words: ["cabin", "cottage", "house", "home", "shed"] },
  // DorDare's trailer-sized shed: makes drinking water from the air under a solar roof, and sells drinks from a lemonade stand on one side.
  { id: "waterair", name: "Water from Air", icon: "🚰", words: ["water from air", "dordare", "lemonade stand", "drink stand", "trailer"], about: {
    heading: "Inspired by WattAir in Atlanta",
    text: [
      "DorDare's shed makes drinking water right out of the air, powered by the solar panels on its roof, and sells lemonade, cola, water and adult drinks from the counter.",
      "It's modeled on WattAir, an Atlanta startup that grew out of Georgia Tech. A special material soaks up moisture from the air, then heat from the sun or from waste heat releases it as clean liquid water, made right where it's needed.",
      "WattAir's project is on North Avenue, near Coca-Cola's headquarters.",
    ],
    link: { label: "Read about WattAir", url: "https://www.hypepotamus.com/atlanta-startup-wattair-clean-water-smarter-cooling/" },
    picture: waterFromAirPicture,
  } },
  { id: "pumpkin", name: "Pumpkins", icon: "🎃", words: ["pumpkin"], seasons: ["fall"] },
  { id: "snowman", name: "Snowman", icon: "⛄", words: ["snowman", "snow man"], seasons: ["winter"] },
];

export const worldKind = (id: string) => WORLD_KINDS.find((k) => k.id === id);
