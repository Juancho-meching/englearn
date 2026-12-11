// Une todas las cápsulas curadas: semana 1 (drops.js), semana 2 y semana 3.
import { DROPS as WEEK1, LEVELS } from "./drops.js";
import { WEEK2 } from "./drops-w2.js";
import { WEEK3 } from "./drops-w3.js";

export const DROPS = [...WEEK1, ...WEEK2, ...WEEK3];
export { LEVELS };
