import { describe, expect, it } from 'vitest';
import { artGallery } from '../../src/art/gallery';
import { ITEM_ICON_IDS, SKILL_ICON_IDS } from '../../src/art/icons';
import { PORTRAIT2_IDS } from '../../src/art/portraits2';

describe('the art gallery', () => {
  it('hangs every face, skill and item there is a print of', () => {
    const parts = [...artGallery().querySelectorAll('.gallery-part')];
    expect(parts.map((part) => part.querySelector('h3')!.textContent)).toEqual([
      'Faces',
      'Skills',
      'Everything you can hold',
    ]);
    expect(parts.map((part) => part.querySelector('.gallery-wall')!.children.length)).toEqual([
      PORTRAIT2_IDS.length,
      SKILL_ICON_IDS.length,
      ITEM_ICON_IDS.length,
    ]);
  });
});
