"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Book, SearchResponse } from "./types";
import { BookCard } from "./components/BookCard";
import { SkeletonCard } from "./components/SkeletonCard";
import { Search, Library, BookOpen, Loader2, Bookmark } from "lucide-react";
import { cn } from "./lib/utils";

export default function App() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Book[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"search" | "library">("search");
  const [savedBooks, setSavedBooks] = useState<Book[]>([]);

  // Load saved books from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("kindle_library");
    if (saved) {
      try {
        setSavedBooks(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse saved books", e);
      }
    }
  }, []);

  // Save to localStorage whenever savedBooks changes
  useEffect(() => {
    localStorage.setItem("kindle_library", JSON.stringify(savedBooks));
  }, [savedBooks]);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setActiveTab("search");

    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      
      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error(errData?.error || "Failed to fetch books");
      }

      const data: SearchResponse = await response.json();
      
      if (!data.items) {
        setResults([]);
        return;
      }

      const books: Book[] = data.items.map((item: any) => {
        const volumeInfo = item.volumeInfo || {};
        const accessInfo = item.accessInfo || {};
        
        // Prioritize epub, then pdf, then webReaderLink
        let downloadLink = "";
        if (accessInfo.epub?.isAvailable && accessInfo.epub?.downloadLink) {
          downloadLink = accessInfo.epub.downloadLink;
        } else if (accessInfo.pdf?.isAvailable && accessInfo.pdf?.downloadLink) {
          downloadLink = accessInfo.pdf.downloadLink;
        } else if (accessInfo.webReaderLink) {
          downloadLink = accessInfo.webReaderLink;
        }

        return {
          id: item.id,
          title: volumeInfo.title || "Untitled",
          authors: volumeInfo.authors || [],
          description: volumeInfo.description || "",
          coverUrl: volumeInfo.imageLinks?.thumbnail?.replace("http:", "https:") || "",
          publishedDate: volumeInfo.publishedDate || "",
          publicDomain: accessInfo.publicDomain || false,
          downloadLink,
        };
      });

      setResults(books);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unknown error occurred");
    } finally {
      setLoading(false);
    }
  };

  const toggleSaveBook = useCallback((book: Book) => {
    setSavedBooks((prev) => {
      const isSaved = prev.some((b) => b.id === book.id);
      if (isSaved) {
        return prev.filter((b) => b.id !== book.id);
      } else {
        return [...prev, book];
      }
    });
  }, []);

  const isBookSaved = useCallback((id: string) => {
    return savedBooks.some((b) => b.id === id);
  }, [savedBooks]);

  return (
    <div className="min-h-screen flex flex-col font-sans">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-[var(--color-kindle-surface)] border-b border-[var(--color-kindle-border)] shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-[var(--color-kindle-ink)]" />
            <h1 className="font-serif font-bold text-xl tracking-tight text-[var(--color-kindle-ink)]">
              Public Domain Books
            </h1>
          </div>
          
          <nav className="flex items-center gap-1 sm:gap-4">
            <button
              onClick={() => setActiveTab("search")}
              className={cn(
                "px-3 py-2 rounded-sm text-sm font-medium transition-colors flex items-center gap-2",
                activeTab === "search" 
                  ? "bg-gray-100 text-[var(--color-kindle-ink)]" 
                  : "text-[var(--color-kindle-ink-light)] hover:bg-gray-50 hover:text-[var(--color-kindle-ink)]"
              )}
            >
              <Search className="w-4 h-4" />
              <span className="hidden sm:inline">Search</span>
            </button>
            <button
              onClick={() => setActiveTab("library")}
              className={cn(
                "px-3 py-2 rounded-sm text-sm font-medium transition-colors flex items-center gap-2",
                activeTab === "library" 
                  ? "bg-gray-100 text-[var(--color-kindle-ink)]" 
                  : "text-[var(--color-kindle-ink-light)] hover:bg-gray-50 hover:text-[var(--color-kindle-ink)]"
              )}
            >
              <Library className="w-4 h-4" />
              <span className="hidden sm:inline">My Library</span>
              {savedBooks.length > 0 && (
                <span className="bg-[var(--color-kindle-ink)] text-white text-xs px-1.5 py-0.5 rounded-full ml-1">
                  {savedBooks.length}
                </span>
              )}
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === "search" ? (
          <div className="space-y-8">
            <div className="max-w-2xl mx-auto text-center space-y-4">
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[var(--color-kindle-ink)]">
                Discover Classic Literature
              </h2>
              <p className="text-[var(--color-kindle-ink-light)] text-lg">
                Search millions of books and download public domain works directly to your device.
              </p>
              
              <form onSubmit={handleSearch} className="relative mt-8 flex items-center">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by title, author, or keyword..."
                  className="block w-full pl-10 pr-24 py-4 border border-[var(--color-kindle-border)] rounded-sm leading-5 bg-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[var(--color-kindle-ink)] focus:border-[var(--color-kindle-ink)] sm:text-lg transition-shadow shadow-sm"
                />
                <button
                  type="submit"
                  disabled={loading || !query.trim()}
                  className="absolute right-2 top-2 bottom-2 bg-[var(--color-kindle-ink)] hover:bg-black text-white px-4 rounded-sm text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-w-[80px]"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Search"}
                </button>
              </form>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-sm text-center">
                {error}
              </div>
            )}

            {!loading && results.length === 0 && query && !error && (
              <div className="text-center py-12 text-[var(--color-kindle-ink-light)]">
                No books found for "{query}". Try a different search term.
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
              {loading
                ? Array.from({ length: 10 }).map((_, i) => <SkeletonCard key={i} />)
                : results.map((book) => (
                    <BookCard
                      key={book.id}
                      book={book}
                      isSaved={isBookSaved(book.id)}
                      onToggleSave={toggleSaveBook}
                    />
                  ))}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-[var(--color-kindle-border)] pb-4">
              <h2 className="font-serif text-2xl font-bold text-[var(--color-kindle-ink)]">
                My Library
              </h2>
              <span className="text-[var(--color-kindle-ink-light)]">
                {savedBooks.length} {savedBooks.length === 1 ? "book" : "books"}
              </span>
            </div>

            {savedBooks.length === 0 ? (
              <div className="text-center py-20 px-4">
                <Bookmark className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="font-serif text-xl text-[var(--color-kindle-ink)] mb-2">Your library is empty</h3>
                <p className="text-[var(--color-kindle-ink-light)] mb-6">
                  Save books you want to read later by clicking the bookmark icon.
                </p>
                <button
                  onClick={() => setActiveTab("search")}
                  className="bg-[var(--color-kindle-ink)] hover:bg-black text-white px-6 py-2 rounded-sm text-sm font-medium transition-colors"
                >
                  Find Books
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
                {savedBooks.map((book) => (
                  <BookCard
                    key={book.id}
                    book={book}
                    isSaved={true}
                    onToggleSave={toggleSaveBook}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>
      
      {/* Footer */}
      <footer className="border-t border-[var(--color-kindle-border)] bg-[var(--color-kindle-surface)] py-8 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm text-[var(--color-kindle-ink-light)]">
          <p>Search powered by Open Library. Downloads provided by Open Library, Internet Archive, and Project Gutenberg.</p>
        </div>
      </footer>
    </div>
  );
}
