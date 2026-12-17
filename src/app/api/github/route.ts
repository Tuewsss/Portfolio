import { getGitHub } from "@/lib/live/github";
import { respond } from "@/lib/live/respond";

export const GET = () => respond(getGitHub);
