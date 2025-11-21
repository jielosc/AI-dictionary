import React, { useState } from 'react';
import { DictionaryResult } from '../types';

interface FlashcardProps {
  card: DictionaryResult;
}

const Flashcard: React.FC<FlashcardProps> = ({ card }) => {
  const [isFlipped, setIsFlipped] = useState(false);

  const handleFlip = () => setIsFlipped(!isFlipped);

  return (
    <div 
      className="group w-full h-96 [perspective:1000px] cursor-pointer"
      onClick={handleFlip}
    >
      <div 
        className={`relative w-full h-full transition-all duration-500 [transform-style:preserve-3d] shadow-xl rounded-3xl ${
          isFlipped ? '[transform:rotateY(180deg)]' : ''
        }`}
      >
        {/* Front Side (Target Word + Image) */}
        <div className="absolute inset-0 w-full h-full bg-white rounded-3xl [backface-visibility:hidden] flex flex-col items-center justify-center p-6 border-4 border-pop-blue">
          {card.imageUrl ? (
            <img 
                src={`data:image/jpeg;base64,${card.imageUrl}`} 
                alt={card.word} 
                className="w-32 h-32 object-contain mb-6 rounded-xl shadow-sm"
            />
          ) : (
            <div className="w-32 h-32 bg-gray-100 rounded-xl mb-6 flex items-center justify-center text-4xl">
              Thinking...
            </div>
          )}
          <h2 className="text-4xl font-bold text-gray-800 text-center break-words">{card.word}</h2>
          {card.phonetic && (
            <p className="text-gray-500 mt-2 font-mono">{card.phonetic}</p>
          )}
           <p className="absolute bottom-4 text-xs text-gray-400 uppercase tracking-widest">Tap to flip</p>
        </div>

        {/* Back Side (Native Definition + Example) */}
        <div className="absolute inset-0 w-full h-full bg-pop-yellow/20 rounded-3xl [transform:rotateY(180deg)] [backface-visibility:hidden] flex flex-col items-center justify-center p-6 border-4 border-pop-pink overflow-y-auto text-center">
             <h3 className="text-2xl font-bold text-gray-800 mb-2">{card.definition}</h3>
             
             {card.examples && card.examples.length > 0 && (
               <div className="mt-4 bg-white/60 p-3 rounded-xl">
                 <p className="text-lg text-pop-purple font-medium italic">"{card.examples[0].target}"</p>
                 <p className="text-sm text-gray-600 mt-1">{card.examples[0].native}</p>
               </div>
             )}
             
             <div className="mt-4">
                 <span className="px-2 py-1 bg-pop-pink text-white text-xs font-bold rounded-full">Usage</span>
                 <p className="text-sm text-gray-700 mt-2 leading-snug">{card.usageNote}</p>
             </div>
        </div>
      </div>
    </div>
  );
};

export default Flashcard;
