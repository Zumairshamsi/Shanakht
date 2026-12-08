import React, { createContext, useContext, useEffect, useState } from 'react';
import { ReferenceImage, UserProfile } from '../types/forensics';
import { computeSha256 } from '../services/mediaInspector';
import { referencePortrait } from '../data/portraits';

interface AuthContextValue {
  user: UserProfile | null;
  referenceImages: ReferenceImage[];
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  loginDemo: () => void;
  logout: () => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
  addReferenceImages: (files: FileList | File[]) => Promise<void>;
  loadSampleReferences: () => void;
  removeReferenceImage: (id: string) => void;
}

const AUTH_STORAGE_KEY = 'shanakht_auth_user_v1';
const REF_STORAGE_KEY = 'shanakht_reference_images_v1';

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
    try {
      localStorage.setItem(REF_STORAGE_KEY, JSON.stringify(referenceImages));
    } catch {
      // ignore storage quota errors
    }
  }, [referenceImages]);

  const login = async (email: string, _password: string) => {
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
  };

  const register = async (fullName: string, email: string, _password: string) => {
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
  };

  const loginDemo = () => {
    setUser(DEFAULT_DEMO_USER);
  };

  const logout = () => {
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
        login,
        register,
        loginDemo,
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
