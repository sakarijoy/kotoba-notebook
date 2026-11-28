const exampleTranslations = new Map(course.flatMap(unit =>
  unit.sessions.flatMap(session => session.dialog)
));
for (const scene of travelChecks) {
  exampleTranslations.set(scene.open, scene.goal);
  for (const [heard, , meaning, reply, replyMeaning] of scene.turns) {
    exampleTranslations.set(heard, meaning);
    exampleTranslations.set(reply, replyMeaning);
  }
}
const modelSentence = '彼は手紙を書くのが好きです。';
exampleTranslations.set(modelSentence, '他喜欢写信。');

function normalizeReading(value) {
  return value.normalize('NFKC').replace(/[ァ-ヶ]/gu, char =>
    String.fromCharCode(char.charCodeAt(0) - 96)
  ).toLowerCase().trim();
}
const examplesByText = new Map();
const dictionaryEntries = new Map();
for (const row of segmentedExamples) {
  const chunks = row.split(' ').map(chunk => chunk.split('~'));
  const text = chunks.map(([surface]) => surface).join('');
  let position = 0;
  const parts = chunks.map(([surface, tag]) => {
    const ruby = furigana(surface, text, position);
    position += surface.length;
    const definition = contextualDefinitions[tag] || wordDefinitions[surface];
    if (!definition) return { surface };
    const [category, meaning] = definition;
    const role = contextualDefinitions[tag] ? category : tag || category;
    let reading = normalizeReading(ruby.replace(/<ruby>[^<]*<rt>([^<]*)<\/rt><\/ruby>/gu, '$1'));
    if (surface === 'は') reading = 'わ';
    if (surface === 'を') reading = 'お';
    const key = [surface, reading, role, meaning].join('|');
    let entry = dictionaryEntries.get(key);
    if (!entry) {
      entry = {id: dictionaryEntries.size, surface, ruby, reading, role, category, meaning, examples: []};
      dictionaryEntries.set(key, entry);
    }
    if (!entry.examples.includes(text)) entry.examples.push(text);
    return { surface, ruby, entry };
  });
  examplesByText.set(text, parts);
}
const lexicon = Array.from(dictionaryEntries.values());
const mainRoles = new Set(['话题', '主语', '宾语', '谓语']);
// Give every piece of a word the same reading and base-text tracks.
function alignedWord(ruby) {
  return ruby.split(/(<ruby>.*?<\/ruby>)/gu).filter(Boolean).map(piece => {
    const match = piece.match(/^<ruby>(.*?)<rt>(.*?)<\/rt><\/ruby>$/u);
    return match
      ? '<ruby class="glyph"><span class="glyph-base">'+match[1]+'</span><rt>'+match[2]+'</rt></ruby>'
      : '<span class="glyph"><span class="glyph-base">'+piece+'</span></span>';
  }).join('');
}
function sentenceView(text, interactive = true) {
  const parts = examplesByText.get(text);
  if (!parts) return furigana(text);
  const words = parts.map(part => {
    if (!part.entry) return '<span class="jp-punct" aria-hidden="true">'+part.surface+'</span>';
    const e = part.entry;
    const label = mainRoles.has(e.role) ? '<span class="word-role" lang="zh-CN">'+e.role+'</span>' : '';
    const body = '<span class="word-form" lang="ja">'+alignedWord(part.ruby)+'</span>'+label;
    return interactive
      ? '<button type="button" class="jp-part" data-role="'+e.role+'" data-term="'+e.id+'" aria-haspopup="dialog">'+body+'</button>'
      : '<span class="jp-part" data-role="'+e.role+'">'+body+'</span>';
  });
  return '<span class="sentence-parts">'+words.join('')+'</span>';
}
function roleChip(role) {
  return '<span class="role-chip" data-role="'+role+'">'+role+'</span>';
}
function openTerm(id) {
  const entry = lexicon[id];
  if (!entry) return;
  const modal = document.getElementById('term-dialog');
  modal.innerHTML = '<div class="between"><h2 id="term-title" lang="ja">'+entry.ruby+'</h2><button type="button" class="btn" data-close-term>关闭</button></div>'+
    '<p class="term-meta">'+entry.reading+' · '+roleChip(entry.role)+'</p><p>'+entry.meaning+'</p>'+
    '<a class="back" data-close-term href="#dictionary/'+encodeURIComponent(entry.surface)+'">查看相关例句</a>';
  modal.showModal();
}

let dictionaryQuery = '', dictionaryLimit = 16;
function termMatches(entry, query) {
  const searchable = normalizeReading([entry.surface, entry.reading, entry.role, entry.category, entry.meaning].join(' '));
  return query.split(/\s+/u).every(term => searchable.includes(term));
}
function dictionaryResults() {
  const query = normalizeReading(dictionaryQuery);
  if (!query) return '<section class="study"><div class="word">'+sentenceView(modelSentence)+'<small>'+exampleTranslations.get(modelSentence)+'</small></div></section>';
  const matched = lexicon.filter(entry => termMatches(entry, query)).sort((a,b) =>
    Number(b.surface===query || b.reading===query) - Number(a.surface===query || a.reading===query)
  );
  if (!matched.length) return '<p role="status">没有找到匹配的词条。</p>';
  const cards = matched.slice(0,dictionaryLimit).map(entry => {
    const examples = entry.examples.map(text =>
      '<div class="word">'+sentenceView(text)+'<small>'+(exampleTranslations.get(text)||'')+'</small></div>'
    ).join('');
    return '<section class="study"><h2 lang="ja">'+entry.ruby+'</h2><small>'+entry.reading+' · '+roleChip(entry.role)+'</small>'+
      '<p>'+entry.meaning+'</p><details><summary>相关例句（'+entry.examples.length+'）</summary>'+examples+'</details></section>';
  }).join('');
  return '<p class="term-count" role="status">'+matched.length+' 个词条</p>'+cards+
    (matched.length>dictionaryLimit?'<button class="btn" data-more-terms>加载更多</button>':'');
}
function dictionary() {
  return title('成分词典')+'<label class="dictionary-label" for="term-search">搜索词条或成分</label>'+
    '<input type="search" id="term-search" placeholder="日文、平假名、中文释义或成分" autocomplete="off">'+
    '<div class="term-filters">'+Array.from(mainRoles, role=>
      '<button class="btn" type="button" data-role="'+role+'" data-filter="'+role+'">'+role+'</button>').join('')+
    '</div><div id="term-results">'+dictionaryResults()+'</div>';
}
function updateTermSearch(value) {
  dictionaryQuery = value;
  dictionaryLimit = 16;
  document.getElementById('term-search').value = value;
  document.getElementById('term-results').innerHTML = dictionaryResults();
}
document.addEventListener('input', event => {
  if (event.target.id === 'term-search') updateTermSearch(event.target.value);
});
document.addEventListener('click', event => {
  const term = event.target.closest('[data-term]');
  if (term) openTerm(Number(term.dataset.term));
  const close = event.target.closest('[data-close-term]');
  if (close) {
    document.getElementById('term-dialog').close();
    if (close.hash && close.hash === location.hash) {
      updateTermSearch(decodeURIComponent(close.hash.slice('#dictionary/'.length)));
    }
  }
  const filter = event.target.closest('[data-filter]');
  if (filter) updateTermSearch(filter.dataset.filter);
  if (event.target.closest('[data-more-terms]')) {
    dictionaryLimit += 16;
    document.getElementById('term-results').innerHTML = dictionaryResults();
  }
});
