import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://yzkshvvggurhunonjpch.supabase.co";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_qZSFwUnrs30e-DbLHRguPg_-82GRlw-";

export const createClient = () =>
  createBrowserClient(
    supabaseUrl,
    supabaseKey
  );
