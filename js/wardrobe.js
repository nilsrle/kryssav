// Bare utkastet endres mens barnet prøver klær. Lagring og fokus styres av app.js.
import { BIRD_GOALS, CHRISTMAS, GARMENTS, SLOTS, birdClothes, isFavorite, validWardrobe } from "./logic.js";

export function openWardrobe(child, progress, owner, scroll, tryId) {
  const clothes = birdClothes(child, progress);
  const item = BIRD_GOALS.find(g => g.id === tryId);
  if (item) clothes[item.slot] = item.id;
  return {
    owner, scroll, clothes, slot: item?.slot ?? "head",
    auto: !item && !child.wardrobe && child.birdOutfit === "auto",
  };
}

export function editWardrobe(draft, child, progress, action, id) {
  switch (action) {
    case "dress-slot":
      if (Object.hasOwn(SLOTS, id)) draft.slot = id;
      return;
    case "dress-star":
      if (!draft.auto && validWardrobe(draft.clothes, progress)) {
        draft.favoriteChange = draft.favoriteChange === undefined ? !isFavorite(child, draft.clothes) : undefined;
      }
      return;
    case "dress-auto":
      draft.auto = !draft.auto;
      break;
    case "dress-recall":
      if (!validWardrobe(child.favorite, progress)) return;
      draft.clothes = { ...child.favorite };
      draft.auto = false;
      break;
    case "dress-christmas":
      draft.clothes = { ...(draft.auto ? birdClothes(null, progress) : draft.clothes), ...CHRISTMAS };
      draft.auto = false;
      break;
    case "dress-item":
    case "dress-remove": {
      const slot = action === "dress-remove" ? id : draft.slot;
      const item = action === "dress-remove" ? "" : id;
      if (!Object.hasOwn(SLOTS, slot) || (item && !GARMENTS.some(g => g.id === item && g.slot === slot))) return;
      if (draft.auto) draft.clothes = birdClothes(null, progress);
      draft.auto = false;
      draft.clothes[slot] = item;
      break;
    }
    default:
      return;
  }
  // En stjerne gjelder bare antrekket barnet så da det trykket.
  delete draft.favoriteChange;
}

export function wardrobePayload(draft, progress) {
  if (draft.auto) return { clothes: null };
  if (!validWardrobe(draft.clothes, progress)) return null;
  const payload = { clothes: { ...draft.clothes } };
  if (draft.favoriteChange !== undefined) payload.favorite = draft.favoriteChange;
  return payload;
}
