// One spelling per state, used everywhere in the app. The map file, the model
// and the dataset each spell a few of them differently.
export const STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue",
  "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT",
  "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi",
  "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo",
  "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara",
];

const key = (name) => name.toLowerCase().replace(/[^a-z]/g, "");

const LOOKUP = new Map(STATES.map((s) => [key(s), s]));
LOOKUP.set("fctabuja", "FCT");
LOOKUP.set("abuja", "FCT");
LOOKUP.set("federalcapitalterritory", "FCT");
LOOKUP.set("nassarawa", "Nasarawa");

/** Returns the app's spelling of a state, or null if it isn't a Nigerian state. */
export function toState(name) {
  if (!name) return null;
  return LOOKUP.get(key(name)) ?? LOOKUP.get(key(name.replace(/ state$/i, ""))) ?? null;
}
