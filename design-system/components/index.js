/* Helper, not on class diagram · the PanPan namespace: the only import path for components (views import from here, never the component files) */
import { startBehaviours } from './behaviours.js';
import { PrimaryButton } from './PrimaryButton.js';
import { TitlePill } from './TitlePill.js';
import { BackButton } from './BackButton.js';
import { Panel } from './Panel.js';
import { EmojiTile } from './EmojiTile.js';
import { NameLabel } from './NameLabel.js';
import { ListRow } from './ListRow.js';
import { TextInput } from './TextInput.js';
import { RecipeCard } from './RecipeCard.js';
import { Shelf } from './Shelf.js';
import { Emoji } from './Emoji.js';
import { Plate } from './Plate.js';
import { Bin } from './Bin.js';
import { PickBar } from './PickBar.js';
import { StepTimer } from './StepTimer.js';
import { EMOJI, EMOJI_GROUPS, setEmojiSource, foodSvg } from '../icons/icons.js';

// .pp-fit shrinking and tap-away closing for pop-ups, once per page
startBehaviours();

export { PrimaryButton, TitlePill, BackButton, Panel, EmojiTile, NameLabel, ListRow, TextInput, RecipeCard, Shelf, Emoji, Plate, Bin, PickBar, StepTimer, EMOJI, EMOJI_GROUPS, setEmojiSource, foodSvg };

/** Every component, as in the prototype: PanPan.PrimaryButton({ children: 'Add food' }). See CATALOGUE.md. */
export const PanPan = Object.freeze({
  PrimaryButton, TitlePill, BackButton, Panel, EmojiTile, NameLabel, ListRow, TextInput, RecipeCard, Shelf, Emoji, Plate, Bin, PickBar, StepTimer,
  EMOJI, EMOJI_GROUPS, setEmojiSource, foodSvg,
});
