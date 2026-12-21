import test from "node:test";
import assert from "node:assert/strict";
import { birdProgress, CHRISTMAS } from "./logic.js";
import { editWardrobe, openWardrobe, wardrobePayload } from "./wardrobe.js";

const progress = { ...birdProgress(0), tasks: 0, missions: 0 };
const clothes = { head: "cap", tail: "", neck: "", effect: "" };

test("låst plagg kan prøves uten å endre barnets antrekk eller lagres", () => {
  const child = { wardrobe: { ...clothes } };
  const draft = openWardrobe(child, progress, "eier", 73);
  editWardrobe(draft, child, progress, "dress-item", "beanie");
  assert.equal(draft.trying, "beanie");
  assert.deepEqual(wardrobePayload(draft, progress).clothes, clothes);
  assert.deepEqual(child.wardrobe, clothes);
  editWardrobe(draft, child, progress, "dress-back");
  assert.equal(draft.trying, null);
  assert.equal(wardrobePayload(draft, progress).clothes.head, "cap");
  draft.clothes.head = "beanie";
  assert.equal(wardrobePayload(draft, progress), null);
  assert.equal(draft.owner, "eier");
  assert.equal(draft.scroll, 73);
});

test("favoritten påvirkes ikke av å prøve eller bytte klær", () => {
  const child = { favorite: { ...clothes }, birdOutfit: "auto" };
  const draft = openWardrobe(child, progress);
  const edit = (action, id) => editWardrobe(draft, child, progress, action, id);
  assert.deepEqual(wardrobePayload(draft, progress), { clothes: null });
  edit("dress-recall");
  edit("dress-star");
  assert.deepEqual(wardrobePayload(draft, progress), { clothes, favorite: false });
  edit("dress-slot", "neck");
  edit("dress-item", "bandana");
  assert.equal(draft.favoriteChange, undefined);
  assert.equal(child.favorite.neck, "");
  edit("dress-star");
  const saved = wardrobePayload(draft, progress);
  assert.equal(saved.favorite, true);
  edit("dress-christmas");
  assert.equal(saved.clothes.neck, "bandana");
  assert.deepEqual(wardrobePayload(draft, progress), { clothes: { ...clothes, ...CHRISTMAS } });
});

test("automatisk antrekk og ugyldige plagg kan ikke endre favoritten", () => {
  const child = { birdOutfit: "auto" };
  const draft = openWardrobe(child, progress);
  for (const [action, id] of [["dress-slot", "__proto__"], ["dress-item", "bandana"], ["dress-star"]]) {
    editWardrobe(draft, child, progress, action, id);
  }
  assert.equal(draft.slot, "head");
  assert.deepEqual(wardrobePayload(draft, progress), { clothes: null });
  editWardrobe(draft, child, progress, "dress-item", "cap");
  assert.deepEqual(wardrobePayload(draft, progress), { clothes });
  editWardrobe(draft, child, progress, "dress-auto");
  assert.deepEqual(wardrobePayload(draft, progress), { clothes: null });
});

test("hodetelefoner i prøving erstatter ikke lua når barnet velger halstørkle", () => {
  const weeks = { ...birdProgress(4), tasks: 28, missions: 0 };
  for (const child of [{ birdOutfit: "auto" }, { wardrobe: { ...clothes, head: "beanie" } }]) {
    const draft = openWardrobe(child, weeks);
    const before = wardrobePayload(draft, weeks);
    const edit = (action, id) => editWardrobe(draft, child, weeks, action, id);
    assert.equal(draft.clothes.head, "beanie");
    edit("dress-item", "phones");
    assert.equal(draft.trying, "phones");
    assert.deepEqual(wardrobePayload(draft, weeks), before);
    edit("dress-slot", "neck");
    edit("dress-item", "bandana");
    const { clothes: saved } = wardrobePayload(draft, weeks);
    assert.equal(saved.head, "beanie");
    assert.equal(saved.neck, "bandana");
    assert.equal(draft.trying, null);
  }
});

test("prøving og retur bevarer et nytt favorittvalg", () => {
  const child = { wardrobe: { ...clothes } };
  const draft = openWardrobe(child, progress);
  editWardrobe(draft, child, progress, "dress-star");
  editWardrobe(draft, child, progress, "dress-item", "crown");
  editWardrobe(draft, child, progress, "dress-back");
  assert.deepEqual(wardrobePayload(draft, progress), { clothes, favorite: true });
});
