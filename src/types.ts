export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export type WeaponType = 'AK47' | 'M4A1' | 'G22' | 'KNIFE';

export interface WeaponStats {
  name: string;
  damage: number;
  fireRate: number; // ms between shots
  ammoMax: number;
  type: 'primary' | 'secondary' | 'knife';
}

export const WEAPONS: Record<WeaponType, WeaponStats> = {
  AK47: { name: 'AK-47', damage: 34, fireRate: 100, ammoMax: 30, type: 'primary' },
  M4A1: { name: 'M4A1', damage: 30, fireRate: 90, ammoMax: 30, type: 'primary' },
  G22: { name: 'G22', damage: 20, fireRate: 150, ammoMax: 20, type: 'secondary' },
  KNIFE: { name: 'KNIFE', damage: 50, fireRate: 400, ammoMax: 0, type: 'knife' },
};

export interface PlayerData {
  id: string;
  position: Vector3;
  rotation: { x: number; y: number };
  team: 'counter-terrorist' | 'terrorist';
  hp: number;
  name: string;
  currentWeapon: WeaponType;
  ammo: number;
}

export interface BotData {
  id: string;
  position: Vector3;
  rotation: { y: number };
  team: string;
  hp: number;
  isBot: boolean;
}
