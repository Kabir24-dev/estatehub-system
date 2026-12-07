export interface StrapiImage {
  id: number;
  documentId: string;
  name: string;
  url: string; // relative, e.g. /uploads/photo_abc.jpg
  formats?: {
    thumbnail?: { url: string };
    small?: { url: string };
    medium?: { url: string };
  };
}

export interface StrapiFile {
  id: number;
  name: string;
  url: string;
  mime: string;
}

export interface Category {
  id: number;
  documentId: string;
  name: string;
  slug: string;
}

export interface City {
  id: number;
  documentId: string;
  name: string;
  state?: string | null;
}

export interface Location {
  id: number;
  documentId: string;
  area: string;
  address?: string | null;
  city?: City | null;
}

export interface AgentSummary {
  id: number;
  documentId: string;
  fullName: string;
  phone?: string | null;
  bio?: string | null;
  experienceYears?: number | null;
}

export interface Property {
  id: number;
  documentId: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  listingType: 'sale' | 'rent';
  propertyStatus: string;
  bedrooms?: number | null;
  bathrooms?: number | null;
  areaSqft: number;
  featured: boolean;
  category?: Category | null;
  location?: Location | null;
  images?: StrapiImage[] | null;
  documents?: StrapiFile[] | null;
  agent?: AgentSummary | null;
}

export interface Pagination {
  page: number;
  pageSize: number;
  pageCount: number;
  total: number;
}

export interface PropertyPayload {
  title: string;
  description: string;
  price: number;
  listingType: 'sale' | 'rent';
  areaSqft: number;
  bedrooms: number | null;
  bathrooms: number | null;
  category: string; // documentId
  location: string; // documentId
  images?: number[]; // file ids; on edit this replaces the whole list
}