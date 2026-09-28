import { useEffect, useState } from 'react';

import { useAuth } from '@/hooks/use-auth';
import { supabase } from '@/lib/supabase';
import type { ProfileRow } from '@/types/profile';

type SaveProfileResult = { error: string | null };

export function useProfile() {
  const { session, isLoading: isAuthLoading } = useAuth();
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthLoading || !session) {
      return;
    }

    supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data, error: fetchError }) => {
        if (fetchError) {
          setError(fetchError.message);
        } else {
          setProfile(data);
        }
        setIsFetching(false);
      });
  }, [session, isAuthLoading]);

  async function saveProfile(input: Omit<ProfileRow, 'id'>): Promise<SaveProfileResult> {
    if (!session) {
      return { error: 'Not signed in' };
    }

    const { error: saveError } = await supabase
      .from('profiles')
      .upsert({ id: session.user.id, ...input });

    if (saveError) {
      return { error: saveError.message };
    }

    setProfile({ id: session.user.id, ...input });
    return { error: null };
  }

  return {
    profile: session ? profile : null,
    isLoading: isAuthLoading || (session ? isFetching : false),
    error,
    saveProfile,
  };
}
