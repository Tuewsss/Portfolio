import { respond } from "@/lib/live/respond";
import { getWeather } from "@/lib/live/weather";

export const GET = () => respond(getWeather);
