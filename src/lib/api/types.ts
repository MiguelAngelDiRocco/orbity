export type MediaType = 'game' | 'movie' | 'tv';

export type MediaSearchResult = {
  externalId: number;
  title: string;
  year: string | null;
  posterUrl: string | null;
  mediaType: MediaType;
  overview: string | null;
  metadata: {
    rating?: number;
    genres?: string[];
    [key: string]: unknown;
  };
};
