import { t } from './lang.js';

// A small paper card that tells a story one page at a time.
// `story` is { badge, title, lines, cite, note, tone }; see config/stories.json.
export function createStoryDialog({ document: page = globalThis.document, onOpen = () => {} } = {}) {
  const dialog = page.createElement('dialog');
  dialog.className = 'story-dialog';
  dialog.setAttribute('aria-labelledby', 'storyTitle');
  dialog.innerHTML = `<button type="button" class="story-close" aria-label="${t('이야기 닫기')}" title="${t('닫기')}">×</button>
    <header><span class="story-badge"></span><h2 id="storyTitle"></h2></header>
    <blockquote aria-live="polite" aria-atomic="true"></blockquote>
    <footer><cite><span class="story-cite"></span><small></small></cite>
    <div class="story-pages"><span></span><button type="button" title="${t('다음 문장')}" aria-label="${t('다음 문장')}">→</button></div></footer>`;
  page.body.appendChild(dialog);
  const part = (selector) => dialog.querySelector(selector);
  const quote = part('blockquote'), count = part('.story-pages span'), next = part('.story-pages button'), close = part('.story-close');
  let story = null, index = 0, opener = null;
  const atEnd = () => index === story.lines.length - 1;
  function render() {
    quote.textContent = story.lines[index];
    count.textContent = `${index + 1} / ${story.lines.length}`;
    next.setAttribute('aria-label', atEnd() ? t('이야기 마치기') : t('다음 문장'));
    next.title = next.getAttribute('aria-label');
    next.textContent = atEnd() ? '✓' : '→';
  }
  const turnPage = () => {
    if (atEnd()) dialog.close();
    else { index++; render(); }
  };
  close.addEventListener('click', () => dialog.close());
  next.addEventListener('click', turnPage);
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { if (opener?.isConnected) opener.focus(); });
  return {
    open(chosen) {
      if (dialog.open || !chosen?.lines?.length) return false;
      story = chosen;
      opener = page.activeElement;
      index = 0;
      dialog.setAttribute('data-tone', story.tone || 'night');
      part('.story-badge').textContent = story.badge || '';
      part('h2').textContent = story.title || '';
      part('.story-cite').textContent = story.cite || '';
      part('cite small').textContent = story.note || '';
      render();
      dialog.showModal();
      next.focus();
      onOpen();
      return true;
    },
    /** The next page, or the end of the story: what the arrow button does. */
    next: () => { if (dialog.open) turnPage(); },
    close: () => { if (dialog.open) dialog.close(); },
    isOpen: () => dialog.open,
    dispose: () => { if (dialog.open) dialog.close(); dialog.remove(); },
  };
}

/** The story of a resident, from their profile in config/agents.json. */
export const agentStory = (agent, cite = '') => ({
  badge: agent.fantasy || '', title: agent.kor || agent.name, cite,
  lines: (Array.isArray(agent.story) ? agent.story : []).filter((line) => typeof line === 'string' && line.trim()),
});
