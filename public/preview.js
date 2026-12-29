import {splitPlaylist} from './playlist.js';

// The selected draft is shown even when its publication or activity date has passed.
export function previewPlaylist(item, context = []) {
 const otherItems = context.filter(entry => !item.id || entry.id !== item.id);
 const result = splitPlaylist(otherItems);
 return {
  slides: item.type === 'sponsor' || (item.type==='event'&&(item.show_as_slide===0||item.show_as_slide===false)) ? [] : [item],
  sponsors: item.type === 'sponsor' ? [item] : result.sponsors,
  events: item.type === 'event' ? [item, ...result.events].slice(0, 4) : result.events
 };
}
