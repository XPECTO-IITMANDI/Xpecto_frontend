import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { chapters } from '../story';

const KEY = 'sparks', EMPTY = { found: [], kept: [] };
const StoryContext = createContext({ ...EMPTY, complete: false, find() {}, keep() {} });
/**
 * How far the visitor is in the story (see story.js). `found` are the places whose spark they have, and `kept` those
 * whose spark has reached the lamp in the village. Both are remembered in this browser only.
 */
export const useStory = () => useContext(StoryContext);

const known = ids => chapters.map(chapter => chapter.id).filter(id => Array.isArray(ids) && ids.includes(id));
function remembered() {
  try { const { found, kept } = JSON.parse(localStorage.getItem(KEY)) || EMPTY; return { found: known(found), kept: known(kept) }; } catch { return EMPTY; }
}

export function StoryProvider({ children }) {
  const [story, setStory] = useState(remembered);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(story)); } catch { /* Storage is turned off. */ } }, [story]);
  // Two tabs share one story.
  useEffect(() => {
    const listen = event => { if (event.key === KEY && event.newValue !== JSON.stringify(story)) setStory(remembered()); };
    window.addEventListener('storage', listen);
    return () => window.removeEventListener('storage', listen);
  }, [story]);
  const find = useCallback(id => setStory(now => now.found.includes(id) ? now : { ...now, found: known([...now.found, id]) }), []);
  const keep = useCallback(() => setStory(now => now.kept.length === now.found.length ? now : { ...now, kept: now.found }), []);
  const value = useMemo(() => ({ ...story, complete: story.found.length === chapters.length, find, keep }), [story, find, keep]);
  return <StoryContext.Provider value={value}>{children}</StoryContext.Provider>;
}
