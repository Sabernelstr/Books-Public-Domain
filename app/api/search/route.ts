import { NextResponse } from 'next/server';

// Helper to retry fetch requests on 5xx errors
async function fetchWithRetry(url: string, retries = 3, delay = 1000): Promise<Response> {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url);
      if (response.ok || response.status < 500) {
        return response;
      }
      console.warn(`API returned ${response.status}. Retrying in ${delay}ms... (Attempt ${i + 1} of ${retries})`);
    } catch (error) {
      console.warn(`Fetch failed: ${error}. Retrying in ${delay}ms... (Attempt ${i + 1} of ${retries})`);
    }
    
    if (i < retries - 1) {
      await new Promise(resolve => setTimeout(resolve, delay));
      delay *= 2; // Exponential backoff
    }
  }
  // Final attempt if all retries fail
  return fetch(url);
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q');
    
    if (!q) {
      return NextResponse.json(
        { error: "Query parameter 'q' is required" },
        { status: 400 }
      );
    }

    const baseUrl = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=20`;
    
    let response = await fetchWithRetry(baseUrl);

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      const errorMessage = errorData?.error || response.statusText;
      
      if (response.status === 503) {
        return NextResponse.json(
          { error: "Open Library API is temporarily unavailable (503). Please try again in a few moments." },
          { status: 503 }
        );
      }
      
      return NextResponse.json(
        { error: `Open Library API error: ${response.status} - ${errorMessage}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    
    // Map Open Library response to the expected format
    const items = (data.docs || []).map((doc: any) => {
      return {
        id: doc.key,
        volumeInfo: {
          title: doc.title,
          authors: doc.author_name || [],
          description: doc.first_sentence ? (typeof doc.first_sentence === 'string' ? doc.first_sentence : doc.first_sentence.value) : "",
          imageLinks: {
            thumbnail: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : ""
          },
          publishedDate: doc.first_publish_year ? doc.first_publish_year.toString() : ""
        },
        accessInfo: {
          publicDomain: doc.public_scan_b || false,
          epub: { isAvailable: false },
          pdf: { isAvailable: false }
        }
      };
    });

    return NextResponse.json({ items, totalItems: data.numFound || 0 });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch books" },
      { status: 500 }
    );
  }
}
