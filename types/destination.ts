export type DestinationCard = {
  id: string;
  slug: string;
  name: string;
  description: string;
  region: string;
  imageUrl: string | null;
  latitude: number;
  longitude: number;
  tags: string[];
  featured: boolean;
  familyFriendly: boolean;
  estimatedVisitDuration: string | null;
  verificationStatus: "VERIFIED" | "PENDING_VERIFICATION" | "DRAFT";
  mapsUrl: string | null;
  popularity: number;
  category: { slug: string; name: string; icon: string | null };
};
