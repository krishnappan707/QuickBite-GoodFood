import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://wuxkuvuwymnvgmchekay.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_gvghIE1Vq96ZGypMmWaveQ_b9bOdIi7";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
