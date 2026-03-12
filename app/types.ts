export interface Book {
  id: string;
  title: string;
  authors: string[];
  description: string;
  coverUrl: string;
  publishedDate: string;
  publicDomain: boolean;
  downloadLink?: string;
}

export interface SearchResponse {
  items: any[];
  totalItems: number;
}
