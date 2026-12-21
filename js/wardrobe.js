// Bare utkastet endres mens barnet prøver klær. Lagring og fokus styres av app.js.
import { CHRISTMAS, GARMENTS, SLOTS, birdClothes, hasGarment, isFavorite, validWardrobe } from "./logic.js";

export function openWardrobe(child, progress, owner, scroll) {
  return {
    owner, scroll, clothes: birdClothes(child, progress), slot: "head",
    auto: !child.wardrobe && child.birdOutfit === "auto",
  };
}

export function editWardrobe(draft, child, progress, action, id) {
  // Prøving er et eget lag. Verken automatisk stil, favoritt eller lagringsutkastet endres.
  if (action === "dress-item" && id) {
    const item = GARMENTS.find(g => g.id === id && g.slot === draft.slot);
    if (!item) return;
    if (!hasGarment(item, progress)) {
      draft.trying = draft.trying === id ? null : id;
      return;
    }
  }
  draft.trying = null;
  switch (action) {
    case "dress-back":
      return;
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
      if (!Object.hasOwn(SLOTS, slot)) return;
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
