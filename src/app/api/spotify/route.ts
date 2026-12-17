import { respond } from "@/lib/live/respond";
import { getSpotify, spotifyConfigured } from "@/lib/live/spotify";

export const GET = () => respond(getSpotify, spotifyConfigured());
