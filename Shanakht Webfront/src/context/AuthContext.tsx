import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { ReferenceImage, UserProfile } from '../types/forensics';
import { computeSha256 } from '../services/mediaInspector';
import { deleteSample, listSamples, uploadSample } from '../lib/api';
import {
  demoCredentials,
  getSupabase,
  isDemoLoginAvailable,
  isSupabaseConfigured,
} from '../lib/supabase';

interface AuthContextValue {
  user: UserProfile | null;
  referenceImages: ReferenceImage[];
  isAuthenticated: boolean;
  /** False while the initial Supabase session is being restored. */
  authReady: boolean;
  /** True when real Supabase credentials are present in the build. */
  isConfigured: boolean;
  demoAvailable: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    fullName: string,
    email: string,
    password: string,
  ) => Promise<{ needsConfirmation: boolean }>;
  signInWithGoogle: () => Promise<void>;
  loginDemo: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  addReferenceImages: (files: FileList | File[]) => Promise<void>;
  removeReferenceImage: (id: string) => Promise<void>;
  refreshReferences: () => Promise<void>;
}

const AUTH_STORAGE_KEY = 'shanakht_auth_user_v1';
const REF_STORAGE_KEY = 'shanakht_reference_images_v1';
const MAX_REFERENCES = 8;
const MAX_REFERENCE_BYTES = 8 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const DEFAULT_DEMO_USER: UserProfile = {
  id: 'usr_shanakht_demo',
  fullName: 'Amina Tariq',
  email: 'amina.tariq@shanakht.ai',
  role: 'Trust & Safety Analyst',
  organization: 'Shanakht Verification Lab',
  bio: 'Investigating synthetic media, identity impersonation, and voice-cloning fraud.',
  strictThreshold: true,
  emailAlerts: true,
  createdAt: '2025-01-15T10:00:00.000Z',
};

const configured = isSupabaseConfigured();

function readStoredUser(): UserProfile | null {
  if (configured) return null;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

function readStoredReferences(): ReferenceImage[] {
  if (configured) return [];
  try {
    const raw = localStorage.getItem(REF_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ReferenceImage[]) : [];
  } catch {
    return [];
  }
}

function mapUser(user: User): UserProfile {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const name =
    (typeof meta.full_name === 'string' && meta.full_name) ||
    (typeof meta.name === 'string' && meta.name) ||
    user.email?.split('@')[0] ||
    'Shanakht User';

  return {
    id: user.id,
    fullName: name,
    email: user.email ?? '',
    role: typeof meta.role === 'string' && meta.role ? meta.role : 'Member',
    organization:
      typeof meta.organization === 'string' && meta.organization
        ? meta.organization
        : 'Personal Account',
    bio: typeof meta.bio === 'string' ? meta.bio : '',
    strictThreshold: meta.strict_threshold !== false,
    emailAlerts: meta.email_alerts !== false,
    createdAt: user.created_at || new Date().toISOString(),
  };
}

function metadataFor(profile: Partial<UserProfile>): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  if (profile.fullName !== undefined) data.full_name = profile.fullName;
  if (profile.role !== undefined) data.role = profile.role;
  if (profile.organization !== undefined) data.organization = profile.organization;
  if (profile.bio !== undefined) data.bio = profile.bio;
  if (profile.strictThreshold !== undefined) data.strict_threshold = profile.strictThreshold;
  if (profile.emailAlerts !== undefined) data.email_alerts = profile.emailAlerts;
  return data;
}

function origin(): string {
  return typeof window === 'undefined' ? '' : window.location.origin;
}

async function fileToThumbnailDataUrl(
  file: File,
): Promise<{ dataUrl: string; width?: number; height?: number }> {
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

function validateReferenceFile(file: File): void {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error(`${file.name}: use a JPEG, PNG, or WebP image.`);
  }
  if (file.size > MAX_REFERENCE_BYTES) {
    throw new Error(`${file.name}: references must be 8 MB or smaller.`);
  }
}

function vaultImageToReference(image: {
  id: string;
  url: string;
  angle?: string;
}): ReferenceImage {
  return {
    id: image.id,
    name: image.angle ? `Reference photo · ${image.angle}` : 'Reference photo',
    dataUrl: image.url,
    sizeBytes: 0,
    sha256: image.id,
    addedAt: new Date().toISOString(),
  };
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(readStoredUser);
  const [authReady, setAuthReady] = useState(!configured);
  const [referenceImages, setReferenceImages] = useState<ReferenceImage[]>(readStoredReferences);

  // Restore the Supabase session once and keep it in sync with auth events.
  useEffect(() => {
    if (!configured) return;
    const supabase = getSupabase();
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setUser(data.session?.user ? mapUser(data.session.user) : null);
        setAuthReady(true);
      })
      .catch(() => {
        if (active) setAuthReady(true);
      });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ? mapUser(session.user) : null);
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  // Demo mode keeps the profile in localStorage so it survives reloads.
  useEffect(() => {
    if (configured) return;
    try {
      if (user) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
      else localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore storage quota errors
    }
  }, [user]);

  useEffect(() => {
    if (configured) return;
    try {
      localStorage.setItem(REF_STORAGE_KEY, JSON.stringify(referenceImages));
    } catch {
      // ignore storage quota errors
    }
  }, [referenceImages]);

  const refreshReferences = useCallback(async () => {
    if (!configured) return;
    try {
      const vault = await listSamples('image');
      setReferenceImages(vault.images.map(vaultImageToReference));
    } catch {
      // 401/503 simply means the vault is unavailable; keep the current list.
    }
  }, []);

  useEffect(() => {
    if (!configured || !user) {
      if (configured) setReferenceImages([]);
      return;
    }
    void refreshReferences();
  }, [user, refreshReferences]);

  const login = useCallback(async (email: string, password: string) => {
    if (!configured) {
      await new Promise((r) => setTimeout(r, 350));
      const nameFromEmail = email.split('@')[0].replace(/[._-]/g, ' ');
      const formattedName = nameFromEmail
        .split(' ')
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');

      setUser({
        ...DEFAULT_DEMO_USER,
        id: `usr_${Date.now()}`,
        fullName: formattedName || 'Shanakht User',
        email,
        createdAt: new Date().toISOString(),
      });
      return;
    }

    const supabase = getSupabase();
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  }, []);

  const register = useCallback(
    async (fullName: string, email: string, password: string) => {
      if (!configured) {
        await new Promise((r) => setTimeout(r, 350));
        setUser({
          ...DEFAULT_DEMO_USER,
          id: `usr_${Date.now()}`,
          fullName: fullName.trim() || 'Shanakht User',
          email,
          role: 'Member',
          organization: 'Personal Account',
          bio: '',
          createdAt: new Date().toISOString(),
        });
        return { needsConfirmation: false };
      }

      const supabase = getSupabase();
      if (!supabase) throw new Error('Supabase is not configured.');

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${origin()}/auth/confirm?next=/app`,
        },
      });
      if (error) throw new Error(error.message);
      return { needsConfirmation: !data.session };
    },
    [],
  );

  const signInWithGoogle = useCallback(async () => {
    if (!configured) {
      throw new Error('Google sign-in needs Supabase credentials in this build.');
    }
    const supabase = getSupabase();
    if (!supabase) throw new Error('Supabase is not configured.');

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${origin()}/auth/callback?next=/app`,
      },
    });
    if (error) throw new Error(error.message);
  }, []);

  const loginDemo = useCallback(async () => {
    if (!configured) {
      setUser(DEFAULT_DEMO_USER);
      return;
    }
    if (!isDemoLoginAvailable()) {
      throw new Error('No demo account is configured for this deployment.');
    }
    await login(demoCredentials.email, demoCredentials.password);
  }, [login]);

  const logout = useCallback(async () => {
    if (configured) {
      const supabase = getSupabase();
      await supabase?.auth.signOut();
    }
    setUser(null);
    setReferenceImages([]);
  }, []);

  const updateProfile = useCallback(
    async (updates: Partial<UserProfile>) => {
      if (configured) {
        const supabase = getSupabase();
        if (supabase) {
          const { error } = await supabase.auth.updateUser({ data: metadataFor(updates) });
          if (error) throw new Error(error.message);
        }
      }
      setUser((prev) => (prev ? { ...prev, ...updates } : null));
    },
    [],
  );

  const addReferenceImages = useCallback(
    async (files: FileList | File[]) => {
      const selected = Array.from(files).filter((file) => file.type.startsWith('image/'));
      if (selected.length === 0) return;

      if (configured) {
        const room = Math.max(0, MAX_REFERENCES - referenceImages.length);
        if (room === 0) throw new Error('You can keep at most 8 reference photos.');
        for (const file of selected.slice(0, room)) {
          validateReferenceFile(file);
          await uploadSample(file, 'image', { angle: 'front' });
        }
        await refreshReferences();
        return;
      }

      const created: ReferenceImage[] = [];
      for (const file of selected.slice(0, 6)) {
        const [thumb, sha256] = await Promise.all([
          fileToThumbnailDataUrl(file),
          computeSha256(file),
        ]);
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
        setReferenceImages((prev) => [...created, ...prev].slice(0, MAX_REFERENCES));
      }
    },
    [referenceImages.length, refreshReferences],
  );

  const removeReferenceImage = useCallback(
    async (id: string) => {
      if (configured) {
        await deleteSample(id);
        setReferenceImages((prev) => prev.filter((item) => item.id !== id));
        return;
      }
      setReferenceImages((prev) => prev.filter((item) => item.id !== id));
    },
    [],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        referenceImages,
        isAuthenticated: Boolean(user),
        authReady,
        isConfigured: configured,
        demoAvailable: isDemoLoginAvailable(),
        login,
        register,
        signInWithGoogle,
        loginDemo,
        logout,
        updateProfile,
        addReferenceImages,
        removeReferenceImage,
        refreshReferences,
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
