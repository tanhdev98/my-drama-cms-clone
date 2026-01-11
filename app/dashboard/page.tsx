"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Download, Film, Globe, Layers, Play, X, Filter, LogOut, Loader2 } from 'lucide-react';
import { fetchVideosPage, fetchAllEpisodes, logout, checkAuth } from '../actions';

export default function DramaDashboard() {
    const router = useRouter();
    const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

    // State Data
    const [videos, setVideos] = useState<any[]>([]);
    const [filteredVideos, setFilteredVideos] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    // Pagination State
    const [currentPage, setCurrentPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);

    // State Modal
    const [selectedVideo, setSelectedVideo] = useState<any | null>(null);
    const [allEpisodes, setAllEpisodes] = useState<any[]>([]); // All loaded episodes
    const [displayedEpisodes, setDisplayedEpisodes] = useState<any[]>([]); // Episodes currently displayed
    const [loadingEpisodes, setLoadingEpisodes] = useState(false);

    // Episodes Pagination State (Client-side)
    const [episodesDisplayCount, setEpisodesDisplayCount] = useState(15); // How many episodes to display
    const episodesPerPage = 15; // Episodes to show per "Load More" click

    // State Category
    const [categories, setCategories] = useState<string[]>([]);
    const [activeCategory, setActiveCategory] = useState('All');

    // Check authentication on mount
    useEffect(() => {
        const verifyAuth = async () => {
            const auth = await checkAuth();
            setIsAuthenticated(auth);
            if (!auth) {
                router.push('/login');
            }
        };
        verifyAuth();
    }, [router]);

    // Handle logout
    const handleLogout = async () => {
        await logout();
        router.push('/login');
        router.refresh();
    };

    // --- 1. LOAD INITIAL DATA (FIRST PAGE) ---
    const loadData = async (title?: string, reset: boolean = true) => {
        if (reset) {
            setLoading(true);
            setCurrentPage(1);
            setVideos([]);
            setFilteredVideos([]);
        }

        const result = await fetchVideosPage(1, 100, title);
        const finalData = result.videos || [];

        setVideos(finalData);
        setFilteredVideos(finalData);
        setHasMore(result.hasMore);
        setCurrentPage(1);

        // Update categories from loaded data
        const allCats = new Set<string>();
        finalData.forEach((v: any) => {
            if (v.category && Array.isArray(v.category)) {
                v.category.forEach((c: any) => allCats.add(c.name));
            }
        });
        setCategories(Array.from(allCats));
        setLoading(false);
    };

    // --- LOAD MORE DATA (NEXT PAGE) ---
    const loadMore = async () => {
        if (loadingMore || !hasMore) return;

        setLoadingMore(true);
        const nextPage = currentPage + 1;
        const result = await fetchVideosPage(nextPage, 100, searchTerm || undefined);
        const newVideos = result.videos || [];

        if (newVideos.length > 0) {
            setVideos(prev => [...prev, ...newVideos]);
            setFilteredVideos(prev => [...prev, ...newVideos]);
            setCurrentPage(nextPage);
            setHasMore(result.hasMore);

            // Update categories with new data
            const allCats = new Set<string>(categories);
            newVideos.forEach((v: any) => {
                if (v.category && Array.isArray(v.category)) {
                    v.category.forEach((c: any) => allCats.add(c.name));
                }
            });
            setCategories(Array.from(allCats));
        } else {
            setHasMore(false);
        }

        setLoadingMore(false);
    };

    useEffect(() => {
        if (isAuthenticated) {
            loadData();
        }
    }, [isAuthenticated]);

    // --- 2. FILTER LOGIC ---
    useEffect(() => {
        if (activeCategory === 'All') {
            setFilteredVideos(videos);
        } else {
            const filtered = videos.filter(v =>
                v.category?.some((c: any) => c.name === activeCategory)
            );
            setFilteredVideos(filtered);
        }
    }, [activeCategory, videos]);

    // --- 3. OPEN MODAL & FETCH EPISODES ---
    const handleOpenDownload = async (video: any) => {
        setSelectedVideo(video);
        setLoadingEpisodes(true);
        setAllEpisodes([]);
        setDisplayedEpisodes([]);
        setEpisodesDisplayCount(15);

        // Load all episodes by calling API multiple times (API returns 15 per page)
        const totalEpisodes = video.total || 100;
        const result = await fetchAllEpisodes(video.file_id, totalEpisodes);

        if (result.episodes && Array.isArray(result.episodes)) {
            setAllEpisodes(result.episodes);
            // Display first 15 episodes
            setDisplayedEpisodes(result.episodes.slice(0, 15));
        }

        setLoadingEpisodes(false);
    };

    // --- LOAD MORE EPISODES (Client-side pagination) ---
    const loadMoreEpisodes = () => {
        if (!selectedVideo) return;

        const newDisplayCount = episodesDisplayCount + episodesPerPage;
        const hasMore = newDisplayCount < allEpisodes.length;

        if (hasMore) {
            setEpisodesDisplayCount(newDisplayCount);
            setDisplayedEpisodes(allEpisodes.slice(0, newDisplayCount));
        }
    };

    const handleCloseModal = () => {
        setSelectedVideo(null);
        setAllEpisodes([]);
        setDisplayedEpisodes([]);
        setEpisodesDisplayCount(15);
    };

    // Show loading while checking auth
    if (isAuthenticated === null) {
        return (
            <div className="min-h-screen bg-[#0b1120] flex items-center justify-center">
                <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    // Don't render if not authenticated (will redirect)
    if (!isAuthenticated) {
        return null;
    }

    return (
        <div className="min-h-screen bg-[#0b1120] text-slate-200 font-sans selection:bg-blue-500/30">

            {/* HEADER */}
            <div className="sticky top-0 z-20 bg-[#0b1120]/90 backdrop-blur-md border-b border-white/5 px-6 py-4 shadow-xl">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="bg-gradient-to-tr from-blue-600 to-indigo-600 p-2.5 rounded-xl shadow-lg shadow-blue-500/20">
                            <Film size={24} className="text-white" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-white tracking-tight">Bytedrama Hub</h1>
                            <p className="text-xs text-slate-400 flex items-center gap-2">
                                Server Status: <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span> Online
                                <span className="bg-slate-800 px-2 py-0.5 rounded text-[10px] border border-slate-700">
                                    {videos.length} Titles
                                </span>
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4 w-full md:w-auto">
                        <div className="relative w-full md:w-96 group">
                            <input
                                type="text"
                                placeholder="Search titles..."
                                className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:bg-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && loadData(searchTerm, true)}
                            />
                            <Search className="absolute left-3 top-2.5 text-slate-500 group-focus-within:text-blue-400 transition-colors" size={18} />
                        </div>
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700 transition-all text-sm font-medium"
                        >
                            <LogOut size={18} />
                            <span className="hidden sm:inline">Logout</span>
                        </button>
                    </div>
                </div>

                {/* CATEGORY TABS */}
                {!loading && categories.length > 0 && (
                    <div className="max-w-7xl mx-auto mt-4 flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                        <button
                            onClick={() => setActiveCategory('All')}
                            className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${activeCategory === 'All'
                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                                : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white border border-slate-700'
                                }`}
                        >
                            All Categories
                        </button>
                        {categories.map(cat => (
                            <button
                                key={cat}
                                onClick={() => setActiveCategory(cat)}
                                className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all border ${activeCategory === cat
                                    ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/25'
                                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white'
                                    }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* VIDEO GRID */}
            <div className="max-w-7xl mx-auto p-6">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-32">
                        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                        <p className="text-slate-500 text-sm animate-pulse">Fetching database...</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filteredVideos.length > 0 ? filteredVideos.map((video: any, index: number) => (
                            <div key={`${video.file_id}-${index}`} className="group relative bg-slate-800 rounded-2xl overflow-hidden border border-slate-700/50 hover:border-blue-500/50 transition-all duration-300 hover:shadow-2xl hover:shadow-blue-900/20 hover:-translate-y-1">

                                {/* COVER IMAGE */}
                                <div className="relative aspect-[3/4] overflow-hidden">
                                    <img
                                        src={video.cover_image || video.cover_url}
                                        alt={video.title}
                                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                        onError={(e: any) => e.target.src = 'https://via.placeholder.com/300x400?text=No+Image'}
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent opacity-60"></div>

                                    <div className="absolute top-3 right-3">
                                        <span className="bg-black/60 backdrop-blur-md text-white text-[10px] font-bold px-2 py-1 rounded border border-white/10 uppercase shadow-sm">
                                            {video.lang}
                                        </span>
                                    </div>

                                    {/* HOVER PLAY BUTTON */}
                                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-black/40 backdrop-blur-[2px] cursor-pointer" onClick={() => handleOpenDownload(video)}>
                                        <button className="bg-blue-600 text-white rounded-full p-4 shadow-xl hover:scale-110 transition-transform hover:bg-blue-500">
                                            <Download size={28} />
                                        </button>
                                    </div>
                                </div>

                                {/* INFO */}
                                <div className="p-4">
                                    <div className="flex flex-wrap gap-1 mb-2 h-6 overflow-hidden">
                                        {video.category?.slice(0, 2).map((c: any) => (
                                            <span key={c.id} className="text-[10px] px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20 truncate max-w-[100px]" title={c.name}>
                                                {c.name}
                                            </span>
                                        ))}
                                    </div>

                                    <h3 className="font-bold text-base text-white mb-1 line-clamp-1" title={video.title}>
                                        {video.title}
                                    </h3>

                                    <div className="flex items-center justify-between text-xs text-slate-400 mt-3 pt-3 border-t border-slate-700/50">
                                        <div className="flex items-center gap-1.5">
                                            <Layers size={14} />
                                            <span>{video.total} Eps</span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <Globe size={14} />
                                            <span>Voice: {video.voice_lang}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )) : (
                            <div className="col-span-full flex flex-col items-center justify-center py-20 text-slate-500 border-2 border-dashed border-slate-800 rounded-3xl">
                                <Filter size={48} className="mb-4 opacity-50" />
                                <p>No videos found in this category.</p>
                            </div>
                        )}
                    </div>
                )}

                {/* LOAD MORE BUTTON */}
                {!loading && hasMore && (
                    <div className="flex justify-center mt-8">
                        <button
                            onClick={loadMore}
                            disabled={loadingMore}
                            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:from-blue-500 hover:to-indigo-500 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loadingMore ? (
                                <>
                                    <Loader2 size={20} className="animate-spin" />
                                    <span>Loading...</span>
                                </>
                            ) : (
                                <>
                                    <Download size={20} />
                                    <span>Load More</span>
                                </>
                            )}
                        </button>
                    </div>
                )}

                {/* NO MORE DATA MESSAGE */}
                {!loading && !hasMore && videos.length > 0 && (
                    <div className="flex justify-center mt-8">
                        <p className="text-slate-500 text-sm">No more videos to load</p>
                    </div>
                )}
            </div>

            {/* --- DOWNLOAD MODAL (SIMPLE VERSION) --- */}
            {selectedVideo && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm animate-fadeIn" onClick={handleCloseModal}>
                    <div className="bg-[#1e293b] w-full max-w-5xl rounded-2xl shadow-2xl overflow-hidden border border-slate-700 flex flex-col max-h-[85vh]" onClick={e => e.stopPropagation()}>

                        {/* Modal Header */}
                        <div className="flex items-center justify-between p-6 border-b border-slate-700 bg-[#0f172a]">
                            <div className="flex items-center gap-5">
                                <img
                                    src={selectedVideo.cover_image || selectedVideo.cover_url}
                                    className="w-16 h-24 object-cover rounded-lg border border-slate-600 shadow-md"
                                    alt="cover"
                                />
                                <div>
                                    <h2 className="text-2xl font-bold text-white mb-1">{selectedVideo.title}</h2>
                                    <div className="flex flex-wrap gap-2">
                                        <span className="text-xs bg-slate-800 px-2 py-1 rounded text-slate-300 border border-slate-600">ID: {selectedVideo.file_id}</span>
                                        <span className="text-xs bg-slate-800 px-2 py-1 rounded text-slate-300 border border-slate-600">Total: {selectedVideo.total} Eps</span>
                                    </div>
                                </div>
                            </div>
                            <button onClick={handleCloseModal} className="text-slate-400 hover:text-white p-2 hover:bg-slate-700 rounded-full transition-colors">
                                <X size={28} />
                            </button>
                        </div>

                        {/* Modal Body: Episode Grid (15 Episodes) */}
                        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 bg-[#0f172a]">
                            {loadingEpisodes ? (
                                <div className="text-center py-20">
                                    <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                                    <p className="text-slate-400">Loading episodes...</p>
                                </div>
                            ) : displayedEpisodes.length > 0 ? (
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                                    {displayedEpisodes.map((ep: any, i: number) => (
                                        <a
                                            // Using safe key: Video ID + Ep Index + i
                                            key={`${selectedVideo.file_id}-ep-${ep.index}-${i}`}
                                            href={ep.play_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="group relative aspect-[2/3] bg-slate-800 rounded-xl overflow-hidden border border-slate-700 hover:border-blue-500 transition-all hover:shadow-lg"
                                        >
                                            <img
                                                src={ep.cover_image || ep.poster || selectedVideo.cover_image}
                                                alt={`Ep ${ep.index}`}
                                                className="w-full h-full object-cover opacity-60 group-hover:opacity-40 transition-opacity"
                                            />

                                            <div className="absolute inset-0 flex flex-col items-center justify-center p-2">
                                                <div className="w-10 h-10 rounded-full bg-blue-600/80 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform shadow-lg">
                                                    <Play size={18} className="text-white ml-1" />
                                                </div>
                                                <span className="font-bold text-white text-lg shadow-black drop-shadow-md">Ep {ep.index}</span>
                                                {ep.video_size && <span className="text-[10px] text-slate-300 mt-1 bg-black/50 px-1.5 py-0.5 rounded">{ep.video_size}</span>}
                                            </div>
                                        </a>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-16 text-slate-500 bg-slate-800/30 rounded-2xl border border-dashed border-slate-700">
                                    <p>No download links found (Server not updated).</p>
                                </div>
                            )}

                            {/* Load More Episodes Button */}
                            {!loadingEpisodes && displayedEpisodes.length > 0 && episodesDisplayCount < allEpisodes.length && (
                                <div className="flex justify-center mt-6">
                                    <button
                                        onClick={loadMoreEpisodes}
                                        className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:from-blue-500 hover:to-indigo-500 transition-all duration-200"
                                    >
                                        <Download size={20} />
                                        <span>Load More Episodes ({displayedEpisodes.length}/{allEpisodes.length})</span>
                                    </button>
                                </div>
                            )}

                            {/* No More Episodes Message */}
                            {!loadingEpisodes && episodesDisplayCount >= allEpisodes.length && allEpisodes.length > 0 && (
                                <div className="flex justify-center mt-6">
                                    <p className="text-slate-500 text-sm">All {allEpisodes.length} episodes loaded</p>
                                </div>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="p-4 bg-[#0f172a] border-t border-slate-800 flex justify-end">
                            <button
                                onClick={handleCloseModal}
                                className="px-6 py-2.5 bg-slate-700 hover:bg-slate-600 text-white text-sm font-semibold rounded-lg transition-colors shadow-lg"
                            >
                                Close Window
                            </button>
                        </div>

                    </div>
                </div>
            )}
        </div>
    );
}

