// Declarations de types pour Next.js, Supabase SSR et Node.js
declare namespace NodeJS {
  interface ProcessEnv {
    NEXT_PUBLIC_SUPABASE_URL?: string;
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?: string;
    SUPABASE_URL?: string;
    SUPABASE_ANON_KEY?: string;
    [key: string]: string | undefined;
  }
  interface Process {
    env: ProcessEnv;
  }
}

declare var process: NodeJS.Process;

declare module "@supabase/ssr" {
  export interface CookieMethods {
    getAll(): { name: string; value: string }[] | Promise<{ name: string; value: string }[]>;
    setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>): void;
  }

  export interface CookieOptions {
    cookies: CookieMethods;
  }

  export function createBrowserClient<T = any>(
    supabaseUrl: string,
    supabaseKey: string,
    options?: any
  ): any;

  export function createServerClient<T = any>(
    supabaseUrl: string,
    supabaseKey: string,
    options: CookieOptions
  ): any;
}

declare module "next/headers" {
  export interface CookieStore {
    getAll(): Array<{ name: string; value: string }>;
    set(name: string, value: string, options?: any): void;
    get(name: string): { name: string; value: string } | undefined;
  }
  export function cookies(): Promise<CookieStore> | CookieStore;
}

declare module "next/server" {
  export interface NextRequest {
    headers: any;
    cookies: {
      getAll(): Array<{ name: string; value: string }>;
      set(name: string, value: string): void;
      get(name: string): { name: string; value: string } | undefined;
    };
  }

  export class NextResponse {
    static next(options?: any): NextResponse;
    cookies: {
      set(name: string, value: string, options?: any): void;
    };
  }
}
