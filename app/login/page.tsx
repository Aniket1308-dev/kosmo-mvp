'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const ROLE_HOME: Record<string, string> = {
  student: '/student',
  teacher: '/teacher',
  hod: '/hod',
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();

    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (signInError || !data.user) {
      setError(signInError?.message ?? 'Sign-in failed');
      setLoading(false);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single();

    const home = profile ? ROLE_HOME[profile.role] : undefined;
    if (profileError || !home) {
      await supabase.auth.signOut();
      setError('Signed in, but no role was found for this account.');
      setLoading(false);
      return;
    }

    router.push(home);
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-kosmo-mist p-4 text-kosmo-navy">
      <div className="w-full max-w-sm">
        <div className="mb-4 flex justify-center">
          <Image
            src="/kosmo-icon.jpeg"
            alt="KOSMO"
            width={110}
            height={110}
            priority
            className="mix-blend-multiply"
          />
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-lg border-t-4 border-kosmo-green bg-white p-6 shadow"
        >
          <h1 className="text-xl font-semibold">Sign in to your account</h1>

          <div className="space-y-1">
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-kosmo-navy focus:border-kosmo-green focus:outline-none focus:ring-2 focus:ring-kosmo-green/40"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-kosmo-navy focus:border-kosmo-green focus:outline-none focus:ring-2 focus:ring-kosmo-green/40"
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded bg-kosmo-green px-3 py-2 font-semibold text-kosmo-navy hover:bg-kosmo-green-dark hover:text-white disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>
    </main>
  );
}