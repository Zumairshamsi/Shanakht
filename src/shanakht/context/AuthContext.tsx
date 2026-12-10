import React, { createContext, useContext, useEffect, useState } from 'react';
import { ReferenceImage, UserProfile } from '../types/forensics';
import { computeSha256 } from '../services/mediaInspector';
import { referencePortrait } from '../data/portraits';
import { getBrowserSupabase } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';

interface AuthContextValue {
  user: UserProfile | null;
  referenceImages: ReferenceImage[];
  isAuthenticated: boolean;
  authReady: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  register: (fullName: string, username: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => void;
  addReferenceImages: (files: FileList | File[]) => Promise<void>;
  loadSampleReferences: () => void;
  removeReferenceImage: (id: string) => void;
}

const AUTH_STORAGE_KEY = 'shanakht_auth_user_v1';
const REF_STORAGE_KEY = 'shanakht_reference_images_v1';

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function cleanUsername(value: string): string {
  return value.trim().replace(/^@+/, '').toLowerCase();
}

function mapUser(
  id: string,
  email: string | null,
  meta: Record<string, unknown>,
  createdAt?: string,
): UserProfile {
  const username = typeof meta.username === 'string' ? cleanUsername(meta.username) : undefined;
  const fullName =
    (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta.name === 'string' && meta.name.trim()) ||
    username ||
    (email ? email.split('@')[0].replace(/[._-]/g, ' ') : 'Shanakht User');
  return {
    id,
    fullName,
    email: email ?? '',
    username: username || undefined,
    role: 'Member',
    organization: 'Personal Account',
    bio: '',
    strictThreshold: true,
    emailAlerts: true,
    createdAt: createdAt ?? new Date().toISOString(),
  };
}

async function fileToThumbnailDataUrl(file: File): Promise<{ dataUrl: string; width?: number; height?: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const rawUrl = String(reader.result);
      const img = new Image();
      img.onload = () => {
        const maxDim = 480;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          resolve({
            dataUrl: canvas.toDataURL('image/jpeg', 0.85),
            width: img.naturalWidth,
            height: img.naturalHeight,
          });
        } else {
          resolve({ dataUrl: rawUrl, width: img.naturalWidth, height: img.naturalHeight });
        }
      };
      img.onerror = () => resolve({ dataUrl: rawUrl });
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as UserProfile) : null;
    } catch {
      return null;
    }
  });
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured());

  const [referenceImages, setReferenceImages] = useState<ReferenceImage[]>(() => {
    try {
      const raw = localStorage.getItem(REF_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as ReferenceImage[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  }, [user]);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = getBrowserSupabase();
    if (!supabase) return;

    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const sUser = data.session?.user;
      if (sUser) {
        setUser(mapUser(sUser.id, sUser.email ?? null, (sUser.user_metadata ?? {}) as Record<string, unknown>, sUser.created_at));
      } else {
        setUser(null);
      }
      setAuthReady(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const sUser = session?.user;
      if (sUser) {
        setUser(mapUser(sUser.id, sUser.email ?? null, (sUser.user_metadata ?? {}) as Record<string, unknown>, sUser.created_at));
      } else {
        setUser(null);
      }
      setAuthReady(true);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(REF_STORAGE_KEY, JSON.stringify(referenceImages));
    } catch {
      // ignore storage quota errors
    }
  }, [referenceImages]);

  const login = async (identifier: string, password: string) => {
    const supabase = getBrowserSupabase();
    if (!supabase) throw new Error('Supabase is not configured.');
    const raw = identifier.trim();
    if (!raw) throw new Error('Enter your email or username.');

    let email = raw;
    if (!isEmail(raw)) {
      const username = cleanUsername(raw);
      const { data, error } = await supabase.rpc('get_email_for_username', { p_username: username });
      if (error || !data) throw new Error('No account found for that username.');
      email = String(data);
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const register = async (fullName: string, username: string, email: string, password: string) => {
    const supabase = getBrowserSupabase();
    if (!supabase) throw new Error('Supabase is not configured.');
    const uname = cleanUsername(username);
    if (!uname) throw new Error('Choose a username.');
    if (!/^[a-z0-9_]{3,24}$/.test(uname)) {
      throw new Error('Username must be 3-24 characters (letters, numbers, underscore).');
    }
    const emailRedirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent('/app')}`;
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo,
        data: { full_name: fullName.trim(), username: uname },
      },
    });
    if (error) throw error;
    // If email confirmations are enabled there is no session yet; surface a clear message.
    if (data.user && !data.session) {
      throw new Error('Check your email to confirm your account, then sign in.');
    }
  };

  const loginWithGoogle = async () => {
    const supabase = getBrowserSupabase();
    if (!supabase) throw new Error('Supabase is not configured.');
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent('/app')}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) throw error;
  };

  const logout = async () => {
    const supabase = getBrowserSupabase();
    if (supabase) await supabase.auth.signOut();
    setUser(null);
  };

  const updateProfile = (updates: Partial<UserProfile>) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : null));
  };

  const addReferenceImages = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/'));
    const created: ReferenceImage[] = [];

    for (const file of list.slice(0, 6)) {
      const [thumb, sha256] = await Promise.all([fileToThumbnailDataUrl(file), computeSha256(file)]);
      created.push({
        id: `ref_${Date.now()}_${sha256.slice(0, 6)}`,
        name: file.name,
        dataUrl: thumb.dataUrl,
        width: thumb.width,
        height: thumb.height,
        sizeBytes: file.size,
        sha256,
        addedAt: new Date().toISOString(),
      });
    }

    if (created.length > 0) {
      setReferenceImages((prev) => [...created, ...prev].slice(0, 8));
    }
  };

  const loadSampleReferences = () => {
    const samples: ReferenceImage[] = [
      {
        id: 'ref_sample_1',
        name: 'reference_front_studio.jpg',
        dataUrl: referencePortrait('front'),
        width: 1024,
        height: 1024,
        sizeBytes: 342100,
        sha256: 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90',
        addedAt: new Date().toISOString(),
      },
      {
        id: 'ref_sample_2',
        name: 'reference_profile_daylight.jpg',
        dataUrl: referencePortrait('daylight'),
        width: 1200,
        height: 1200,
        sizeBytes: 418900,
        sha256: 'f0e1d2c3b4a5968778695a4b3c2d1e0ff0e1d2c3b4a5968778695a4b3c2d1e0f',
        addedAt: new Date().toISOString(),
      },
    ];
    setReferenceImages(samples);
  };

  const removeReferenceImage = (id: string) => {
    setReferenceImages((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        referenceImages,
        isAuthenticated: Boolean(user),
        authReady,
        login,
        register,
        loginWithGoogle,
        logout,
        updateProfile,
        addReferenceImages,
        loadSampleReferences,
        removeReferenceImage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
