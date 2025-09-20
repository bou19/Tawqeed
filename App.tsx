import React, { useState, useCallback, useEffect, useRef } from 'react';
import { ResearchResult, Source } from './types';
import { fetchScientificResearch } from './services/geminiService';

// --- Type Definitions ---
type LoadingStage = 'idle' | 'searching' | 'synthesizing';

// --- SVG Icon Components ---
const SearchIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const LinkIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
    </svg>
);

const HistoryIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const TrashIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const loadingMessages: Record<Exclude<LoadingStage, 'idle'>, string> = {
  searching: 'Searching the web for credible sources...',
  synthesizing: 'Analyzing and synthesizing the findings...',
};

interface LoadingIndicatorProps {
  stage: Exclude<LoadingStage, 'idle'>;
}

const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({ stage }) => (
    <div className="flex flex-col justify-center items-center p-8 text-center" aria-live="polite" aria-busy="true">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mb-4"></div>
        <p className="text-slate-400 text-lg">{loadingMessages[stage]}</p>
    </div>
);


// --- UI Components ---

const Header: React.FC = () => (
    <header className="text-center p-6">
        <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">
            WRS
        </h1>
    </header>
);

interface SearchBarProps {
    query: string;
    setQuery: (query: string) => void;
    handleSearch: () => void;
    isLoading: boolean;
}

const SearchBar: React.FC<SearchBarProps> = ({ query, setQuery, handleSearch, isLoading }) => {
    const onSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (!isLoading) {
            handleSearch();
        }
    };
    
    return (
        <form onSubmit={onSearch} className="flex flex-col sm:flex-row gap-3 w-full max-w-2xl mx-auto">
            <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g., What are the latest advancements in mRNA vaccine technology?"
                className="flex-grow bg-slate-800 border border-slate-600 rounded-md py-3 px-4 text-slate-200 placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-200"
                disabled={isLoading}
                aria-label="Research Query Input"
            />
            <button
                type="submit"
                disabled={isLoading}
                className="bg-blue-600 text-white font-semibold py-3 px-6 rounded-md flex items-center justify-center gap-2 hover:bg-blue-500 disabled:bg-slate-500 disabled:cursor-not-allowed transition duration-200"
                aria-label={isLoading ? 'Researching in progress' : 'Submit research query'}
            >
                <SearchIcon className="h-5 w-5"/>
                <span>{isLoading ? 'Researching...' : 'Research'}</span>
            </button>
        </form>
    );
};


interface SourcesListProps {
    sources: Source[];
}

const SourcesList: React.FC<SourcesListProps> = ({ sources }) => {
    if (sources.length === 0) return null;

    return (
        <div className="mt-8">
            <h3 className="text-xl font-semibold text-slate-200 mb-3">Sources</h3>
            <ul className="space-y-3">
                {sources.map((source, index) => (
                    <li key={index} className="bg-slate-800/50 p-4 rounded-md border border-slate-700 hover:border-blue-500 transition-colors duration-200">
                        <a
                            href={source.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-start gap-3 group"
                        >
                            <LinkIcon className="h-5 w-5 text-slate-400 mt-1 flex-shrink-0 group-hover:text-blue-400 transition-colors" />
                            <div>
                                <p className="font-medium text-blue-400 group-hover:underline">
                                    {source.title || 'Untitled Source'}
                                </p>
                                <p className="text-sm text-slate-500 truncate">{source.uri}</p>
                            </div>
                        </a>
                    </li>
                ))}
            </ul>
        </div>
    );
};

interface ResultDisplayProps {
    result: ResearchResult | null;
}

const ResultDisplay: React.FC<ResultDisplayProps> = ({ result }) => {
    if (!result) return null;
    
    const paragraphs = result.summary.split(/\r?\n/).filter(p => p.trim() !== '');

    return (
        <div className="bg-slate-800 rounded-lg border border-slate-700 p-6 shadow-lg">
            <h2 className="text-2xl font-bold text-slate-100 mb-4">Research Summary</h2>
            <div className="space-y-4 text-slate-300 leading-relaxed">
                 {paragraphs.map((para, index) => <p key={index}>{para}</p>)}
            </div>
            <SourcesList sources={result.sources} />
        </div>
    );
};

interface HistorySidebarProps {
    history: string[];
    onItemClick: (query: string) => void;
    onDeleteItem: (query: string) => void;
    onClearAll: () => void;
}

const HistorySidebar: React.FC<HistorySidebarProps> = ({ history, onItemClick, onDeleteItem, onClearAll }) => {
    return (
        <aside className="w-64 md:w-72 bg-slate-800/50 flex-shrink-0 p-4 border-r border-slate-700 flex flex-col h-full">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-slate-200 flex items-center gap-2">
                    <HistoryIcon className="h-6 w-6" />
                    History
                </h2>
                {history.length > 0 && (
                     <button
                        onClick={onClearAll}
                        className="text-sm text-slate-400 hover:text-red-400 hover:underline transition-colors"
                        aria-label="Clear all history"
                     >
                        Clear all
                    </button>
                )}
            </div>
            <div className="flex-grow overflow-y-auto">
                {history.length === 0 ? (
                    <p className="text-slate-500 text-center mt-8 px-2">Your past queries will appear here.</p>
                ) : (
                    <ul className="space-y-2">
                        {history.map((item, index) => (
                            <li key={index} className="group flex items-center justify-between bg-slate-900/50 p-2 rounded-md hover:bg-slate-900 transition-colors">
                                <button onClick={() => onItemClick(item)} className="text-left flex-grow text-slate-300 hover:text-blue-400 transition-colors truncate pr-2">
                                    {item}
                                </button>
                                <button onClick={() => onDeleteItem(item)} className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 transition-opacity flex-shrink-0" aria-label={`Delete query: ${item}`}>
                                    <TrashIcon className="h-4 w-4" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </aside>
    );
};

// --- Main App Component ---

const App: React.FC = () => {
    const [query, setQuery] = useState<string>('');
    const [result, setResult] = useState<ResearchResult | null>(null);
    const [loadingStage, setLoadingStage] = useState<LoadingStage>('idle');
    const [error, setError] = useState<string | null>(null);
    const [history, setHistory] = useState<string[]>([]);
    const [isHistoryVisible, setIsHistoryVisible] = useState<boolean>(true);
    const stageTransitionTimer = useRef<number | null>(null);

    useEffect(() => {
        try {
            const storedHistory = localStorage.getItem('wrsHistory');
            if (storedHistory) {
                setHistory(JSON.parse(storedHistory));
            }
        } catch (e) {
            console.error("Failed to load or parse WRS history:", e);
            localStorage.removeItem('wrsHistory'); 
        }
        
        return () => {
            if (stageTransitionTimer.current) {
                clearTimeout(stageTransitionTimer.current);
            }
        };
    }, []);

    const executeSearch = useCallback(async (searchQuery: string) => {
        if (!searchQuery.trim()) {
            setError("Please enter a research query.");
            return;
        }

        if (stageTransitionTimer.current) {
            clearTimeout(stageTransitionTimer.current);
        }

        setLoadingStage('searching');
        setError(null);
        setResult(null);

        stageTransitionTimer.current = window.setTimeout(() => {
            setLoadingStage('synthesizing');
        }, 3000);

        try {
            const response = await fetchScientificResearch(searchQuery);
            if (response.summary.startsWith('An error occurred:')) {
                setError(response.summary);
                setResult(null);
            } else {
                setResult(response);
                const updatedHistory = [searchQuery, ...history.filter(item => item.toLowerCase() !== searchQuery.toLowerCase())];
                setHistory(updatedHistory);
                localStorage.setItem('wrsHistory', JSON.stringify(updatedHistory));
            }
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unexpected error occurred.';
            setError(`An error occurred: ${errorMessage}`);
            setResult(null);
        } finally {
            if (stageTransitionTimer.current) {
                clearTimeout(stageTransitionTimer.current);
            }
            setLoadingStage('idle');
        }
    }, [history]);

    const handleFormSubmit = () => {
        executeSearch(query);
    };

    const handleHistoryItemClick = (pastQuery: string) => {
        setQuery(pastQuery);
        executeSearch(pastQuery);
    };

    const handleDeleteHistoryItem = (itemToDelete: string) => {
        const updatedHistory = history.filter(item => item !== itemToDelete);
        setHistory(updatedHistory);
        localStorage.setItem('wrsHistory', JSON.stringify(updatedHistory));
    };

    const handleClearHistory = () => {
        setHistory([]);
        localStorage.removeItem('wrsHistory');
    };

    const toggleHistoryVisibility = () => {
        setIsHistoryVisible(!isHistoryVisible);
    };

    return (
        <div className="flex h-screen bg-slate-900 text-white font-sans">
            {isHistoryVisible && (
                <HistorySidebar
                    history={history}
                    onItemClick={handleHistoryItemClick}
                    onDeleteItem={handleDeleteHistoryItem}
                    onClearAll={handleClearHistory}
                />
            )}
            <main className="flex-1 flex flex-col overflow-y-auto">
                <div className="p-3 border-b border-slate-700 bg-slate-900/80 backdrop-blur-sm flex-shrink-0 sticky top-0 z-10">
                    <button onClick={toggleHistoryVisibility} className="flex items-center gap-2 text-slate-300 hover:text-white p-2 rounded-md hover:bg-slate-700 transition-colors" aria-label={isHistoryVisible ? 'Hide history sidebar' : 'Show history sidebar'}>
                        <HistoryIcon className="h-5 w-5" />
                        <span>{isHistoryVisible ? 'Hide History' : 'Show History'}</span>
                    </button>
                </div>

                <div className="container mx-auto px-4 py-8">
                    <Header />
                    <section className="mt-8">
                        <SearchBar 
                            query={query}
                            setQuery={setQuery}
                            handleSearch={handleFormSubmit}
                            isLoading={loadingStage !== 'idle'}
                        />
                        
                        <div className="mt-8 max-w-3xl mx-auto">
                            {error && (
                                <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-md" role="alert">
                                    <p>{error}</p>
                                </div>
                            )}

                            {loadingStage !== 'idle' && <LoadingIndicator stage={loadingStage} />}

                            {result && <ResultDisplay result={result} />}

                            {loadingStage === 'idle' && !result && !error && (
                                <div className="text-center py-10 px-6 bg-slate-800/50 border border-dashed border-slate-700 rounded-lg">
                                    <h2 className="text-xl font-medium text-slate-300">Ready to Explore?</h2>
                                    <p className="mt-2 text-slate-400">Your research results will appear here.</p>
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </main>
        </div>
    );
};

export default App;