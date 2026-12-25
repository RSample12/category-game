import { CATEGORIES } from '../data/categories.js';

const STEP = 7; // jumps between themes from one day to the next, and still visits every category

/** One category a day, the same on every phone, changing at midnight where the phone is. */
export function pickOfTheDay(now = new Date(), list = CATEGORIES) {
  const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  return list[(day * STEP) % list.length];
}
