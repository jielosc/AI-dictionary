import React, { useState, useEffect, useRef } from 'react';
import { DictionaryResult, Language, ViewMode, StoryResult } from './types';
import { POPULAR_LANGUAGES } from './constants';
import { lookupWord, generateWordImage, generateStoryFromWords } from './services/geminiService';
import AudioPlayer from './components/AudioPlayer';
import Flashcard from './components/Flashcard';

// Helper for saving/loading notebook
const loadNotebook = (): DictionaryResult[] => {
  const stored = localStorage.getItem('lingoPopNotebook');
  return stored ? JSON.parse(stored) : [];
};

const saveNotebook = (notebook: DictionaryResult[]) => {
  localStorage.setItem('lingoPopNotebook', JSON.stringify(notebook));
};

const App: React.FC = () => {
  // State
  const [nativeLang, setNativeLang] = useState<string>(Language.English);
  const [targetLang, setTargetLang] = useState<string>(Language.Spanish);
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<DictionaryResult | null>(null);
  const [notebook, setNotebook] = useState<DictionaryResult[]>(loadNotebook());
  const [view, setView] = useState<ViewMode>('home');
  const [loading, setLoading] = useState(false);
  const [storyLoading, setStoryLoading] = useState(false);
  const [story, setStory] = useState<StoryResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Effects
  useEffect(() => {
    saveNotebook(notebook);
  }, [notebook]);

  // Handlers
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setView('home');

    try {
      // Parallel execution for speed
      const lookupPromise = lookupWord(query, nativeLang, targetLang);
      
      // We start image generation with the query, but sometimes it's better to wait for the translation
      // However, for speed, we'll try to use the query text. If the user typed native, it might produce a native image, which is fine.
      const imagePromise = generateWordImage(query);

      const [textData, imageData] = await Promise.all([lookupPromise, imagePromise]);

      const newResult: DictionaryResult = {
        id: Date.now().toString(),
        ...textData,
        imageUrl: imageData,
        timestamp: Date.now(),
      };

      setResult(newResult);
    } catch (err) {
      console.error(err);
      setError("Oops! Couldn't find that. Try again?");
    } finally {
      setLoading(false);
    }
  };

  const addToNotebook = () => {
    if (!result) return;
    if (notebook.some((item) => item.word === result.word)) {
        // Already exists
        return;
    }
    setNotebook([result, ...notebook]);
  };

  const removeFromNotebook = (id: string) => {
    setNotebook(notebook.filter((item) => item.id !== id));
  };

  const generateStory = async () => {
    if (notebook.length === 0) return;
    setStoryLoading(true);
    setStory(null);
    try {
        // Pick random 5-10 words if list is too long
        const wordsToUse = notebook.slice(0, 10).map(item => item.word);
        const storyResult = await generateStoryFromWords(wordsToUse, nativeLang, targetLang);
        setStory(storyResult);
    } catch (err) {
        console.error(err);
        setError("Couldn't write a story right now.");
    } finally {
        setStoryLoading(false);
    }
  };

  // Render helpers
  const renderHeader = () => (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 px-4 py-3 shadow-sm">
      <div className="max-w-md mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2" onClick={() => setView('home')}>
           <div className="w-8 h-8 bg-pop-pink rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-lg cursor-pointer">L</div>
           <span className="font-bold text-gray-800 cursor-pointer">LingoPop</span>
        </div>
        
        <nav className="flex gap-2">
            <button 
                onClick={() => setView('home')} 
                className={`p-2 rounded-full ${view === 'home' ? 'bg-pop-yellow text-gray-900' : 'text-gray-400 hover:text-gray-600'}`}
            >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
            </button>
            <button 
                onClick={() => setView('notebook')}
                className={`p-2 rounded-full ${view === 'notebook' ? 'bg-pop-yellow text-gray-900' : 'text-gray-400 hover:text-gray-600'}`}
            >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg>
            </button>
             <button 
                onClick={() => setView('study')}
                className={`p-2 rounded-full ${view === 'study' ? 'bg-pop-yellow text-gray-900' : 'text-gray-400 hover:text-gray-600'}`}
            >
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path></svg>
            </button>
        </nav>
      </div>
    </header>
  );

  const renderLanguageSelectors = () => (
    <div className="flex gap-2 mb-6 justify-center text-sm">
      <select 
        value={nativeLang} 
        onChange={(e) => setNativeLang(e.target.value)}
        className="bg-white border border-gray-200 rounded-xl px-3 py-2 focus:ring-2 focus:ring-pop-blue focus:outline-none shadow-sm"
      >
        {POPULAR_LANGUAGES.map(l => <option key={l} value={l}>I speak {l}</option>)}
      </select>
      <div className="self-center text-gray-300">→</div>
      <select 
        value={targetLang} 
        onChange={(e) => setTargetLang(e.target.value)}
        className="bg-white border border-gray-200 rounded-xl px-3 py-2 focus:ring-2 focus:ring-pop-pink focus:outline-none shadow-sm"
      >
        {POPULAR_LANGUAGES.map(l => <option key={l} value={l}>Learning {l}</option>)}
      </select>
    </div>
  );

  const renderHome = () => (
    <div className="max-w-md mx-auto pt-8 pb-20 px-4">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-extrabold text-gray-800 mb-2 tracking-tight">
          What do you want to <span className="text-pop-pink underline decoration-wavy decoration-2">learn</span>?
        </h1>
        {renderLanguageSelectors()}
      </div>

      <form onSubmit={handleSearch} className="relative mb-8 group">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type a word, phrase, or sentence..."
          className="w-full bg-white border-2 border-gray-100 rounded-2xl py-4 pl-5 pr-14 text-lg shadow-lg focus:border-pop-yellow focus:ring-4 focus:ring-pop-yellow/20 transition-all outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="absolute right-2 top-2 bottom-2 bg-gray-900 text-white rounded-xl px-4 hover:bg-pop-pink transition-colors disabled:opacity-50"
        >
          {loading ? (
             <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
             <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          )}
        </button>
      </form>

      {error && (
        <div className="bg-red-50 text-red-500 p-4 rounded-xl mb-6 text-center text-sm font-medium">
            {error}
        </div>
      )}

      {result && (
        <div className="animate-bounce-in bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100">
          <div className="relative h-48 bg-gray-50 flex items-center justify-center overflow-hidden">
             {result.imageUrl ? (
                <img src={`data:image/png;base64,${result.imageUrl}`} alt={result.word} className="w-full h-full object-cover" />
             ) : (
                 <span className="text-4xl opacity-20">🎨</span>
             )}
             <button 
                onClick={addToNotebook}
                className={`absolute top-4 right-4 p-2 rounded-full shadow-md transition-transform active:scale-90 ${
                    notebook.some(i => i.word === result.word) 
                    ? 'bg-pop-yellow text-white' 
                    : 'bg-white text-gray-400 hover:text-pop-yellow'
                }`}
             >
                <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" /></svg>
             </button>
          </div>

          <div className="p-6">
            <div className="flex justify-between items-start mb-4">
                <div>
                    <h2 className="text-3xl font-black text-gray-800">{result.word}</h2>
                    {result.phonetic && <p className="text-gray-500 font-mono text-sm mt-1">{result.phonetic}</p>}
                </div>
                <AudioPlayer text={result.word} language={targetLang} className="mt-1" />
            </div>

            <div className="bg-pop-blue/10 p-4 rounded-xl mb-6">
                <p className="text-gray-800 font-medium text-lg">{result.definition}</p>
            </div>

            <div className="space-y-4 mb-6">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Examples</h3>
                {result.examples.map((ex, i) => (
                    <div key={i} className="group">
                        <div className="flex items-start gap-3">
                            <div className="w-1 h-full bg-pop-pink rounded-full mt-1.5 shrink-0 min-h-[20px]"></div>
                            <div className="flex-1">
                                <p className="text-gray-800 font-medium text-lg leading-snug">{ex.target}</p>
                                <p className="text-gray-500 text-sm mt-1">{ex.native}</p>
                            </div>
                            <AudioPlayer text={ex.target} language={targetLang} className="opacity-50 group-hover:opacity-100" />
                        </div>
                    </div>
                ))}
            </div>

            <div className="bg-pop-yellow/20 p-4 rounded-xl border border-pop-yellow/30 relative">
                <div className="absolute -top-3 left-4 bg-pop-yellow text-xs font-bold px-2 py-1 rounded text-gray-800 uppercase">Pro Tip</div>
                <p className="text-gray-700 text-sm leading-relaxed pt-2">
                    {result.usageNote}
                </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderNotebook = () => (
      <div className="max-w-md mx-auto pt-8 pb-20 px-4">
          <h1 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <span>📚</span> My Notebook
              <span className="text-sm font-normal text-gray-400 ml-auto">{notebook.length} words</span>
          </h1>

          {notebook.length === 0 ? (
              <div className="text-center py-20 opacity-50">
                  <p className="text-6xl mb-4">🕸️</p>
                  <p>Your notebook is empty!</p>
                  <p className="text-sm">Go search and save some cool words.</p>
              </div>
          ) : (
              <div className="space-y-4">
                  <div className="bg-pop-purple text-white p-6 rounded-2xl shadow-lg mb-8 relative overflow-hidden">
                      <div className="relative z-10">
                          <h3 className="font-bold text-xl mb-2">Story Time!</h3>
                          <p className="text-white/80 text-sm mb-4">Let AI weave your saved words into a magic story to help you remember.</p>
                          <button 
                            onClick={() => { setView('story'); generateStory(); }}
                            className="bg-white text-pop-purple px-4 py-2 rounded-lg font-bold text-sm shadow hover:bg-gray-100 transition-colors"
                          >
                            Make up a Story ✨
                          </button>
                      </div>
                      <div className="absolute -right-4 -bottom-4 text-9xl opacity-20">🧙</div>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {notebook.map((item) => (
                        <div key={item.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                            {item.imageUrl && (
                                <img src={`data:image/jpeg;base64,${item.imageUrl}`} className="w-16 h-16 rounded-lg object-cover bg-gray-50" alt="" />
                            )}
                            <div className="flex-1 min-w-0">
                                <h4 className="font-bold text-lg truncate">{item.word}</h4>
                                <p className="text-gray-500 text-sm truncate">{item.definition}</p>
                            </div>
                            <div className="flex flex-col gap-2">
                                <AudioPlayer text={item.word} language={targetLang} className="!p-1.5" />
                                <button onClick={() => removeFromNotebook(item.id)} className="text-gray-300 hover:text-red-400 p-1.5">
                                     <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                </button>
                            </div>
                        </div>
                    ))}
                  </div>
              </div>
          )}
      </div>
  );

  const renderStory = () => (
    <div className="max-w-md mx-auto pt-8 pb-20 px-4">
        <button onClick={() => setView('notebook')} className="text-gray-500 mb-4 flex items-center text-sm hover:text-gray-800">
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
            Back to Notebook
        </button>

        {storyLoading ? (
            <div className="text-center py-20">
                 <div className="animate-bounce text-4xl mb-4">✍️</div>
                 <p className="text-gray-500 font-medium">The AI bard is composing your tale...</p>
            </div>
        ) : story ? (
            <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100">
                <div className="bg-pop-purple p-6 text-white">
                    <h1 className="text-2xl font-bold mb-1">{story.title}</h1>
                    <p className="opacity-70 text-xs uppercase tracking-widest">AI Generated Story</p>
                </div>
                <div className="p-6">
                    <div className="prose prose-lg text-gray-800 mb-8 font-serif leading-relaxed whitespace-pre-wrap">
                        {story.content}
                    </div>
                    
                    <AudioPlayer text={story.content} language={targetLang} label="Listen to Story" className="w-full mb-8 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800" />

                    <div className="border-t border-gray-100 pt-6">
                         <h3 className="text-xs font-bold text-gray-400 uppercase mb-2">Translation</h3>
                         <p className="text-gray-600 text-sm leading-relaxed">{story.translation}</p>
                    </div>
                </div>
                
            </div>
        ) : (
            <div className="text-center">Something went wrong.</div>
        )}
    </div>
  );

  const renderStudy = () => (
      <div className="max-w-md mx-auto pt-8 pb-20 px-4 h-screen flex flex-col">
          <h1 className="text-2xl font-bold text-gray-800 mb-6 text-center">Flashcards</h1>
          {notebook.length === 0 ? (
              <div className="text-center mt-20">
                  <p className="text-gray-400">No words to study yet.</p>
                  <button onClick={() => setView('home')} className="mt-4 text-pop-blue font-bold">Find words</button>
              </div>
          ) : (
             <div className="flex-1 flex items-center justify-center pb-20">
                 {/* In a real app, we'd have next/prev controls. For now, let's map them but just show one stack or list */}
                 <div className="w-full space-y-8">
                    {/* Just showing the first one random for demo simplicity, or list all vertically */}
                     {notebook.map(card => (
                         <div key={card.id} className="mb-10">
                             <Flashcard card={card} />
                         </div>
                     ))}
                 </div>
             </div>
          )}
      </div>
  );

  return (
    <div className="min-h-screen bg-[#fdfbf7] font-sans text-gray-900 selection:bg-pop-yellow/40">
      {renderHeader()}
      <main>
        {view === 'home' && renderHome()}
        {view === 'notebook' && renderNotebook()}
        {view === 'story' && renderStory()}
        {view === 'study' && renderStudy()}
      </main>
    </div>
  );
};

export default App;
