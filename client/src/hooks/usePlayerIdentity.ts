import { useState, useCallback } from 'react';
import type { PlayerIdentity } from '../types/game';

const STORAGE_KEY = 'clue_guest_identity';

export function usePlayerIdentity() {
  const [identity, setIdentity] = useState<PlayerIdentity | null>(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as PlayerIdentity) : null;
    } catch {
      return null;
    }
  });

  const saveName = useCallback((rawName: string): PlayerIdentity => {
    const cleanName = rawName.trim().slice(0, 18);
    const existingId = identity?.id ?? crypto.randomUUID();
    const nextIdentity: PlayerIdentity = {
      id: existingId,
      name: cleanName,
      isGuest: true,
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(nextIdentity));
    setIdentity(nextIdentity);
    return nextIdentity;
  }, [identity]);

  return { identity, saveName };
}