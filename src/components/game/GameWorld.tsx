import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { io, Socket } from 'socket.io-client';
import { PlayerData, BotData, WEAPONS, WeaponType } from '../../types';
import { auth, updateUserCoins } from '../../lib/firebase';
import { soundService } from '../../services/SoundService';
import { motion } from 'motion/react';
import { Target } from 'lucide-react';

interface GameWorldProps {
  playerName: string;
  team: 'counter-terrorist' | 'terrorist';
  hp: number;
  onHPChange: (hp: number) => void;
  onAmmoChange: (ammo: number) => void;
  onWeaponChange: (weapon: WeaponType) => void;
  onEliminated: () => void;
  onKill: (data: any) => void;
  coins: number;
  onCoinsChange: (coins: number) => void;
  quality?: 'low' | 'high';
  isMobile?: boolean;
}

export const GameWorld: React.FC<GameWorldProps> = ({ playerName, team, hp, onHPChange, onAmmoChange, onWeaponChange, onEliminated, onKill, coins, onCoinsChange, quality: propQuality, isMobile }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<PointerLockControls | null>(null);
  
  const playersRef = useRef<Map<string, THREE.Group>>(new Map());
  const botsRef = useRef<Map<string, THREE.Group>>(new Map());
  
  const keys: Record<string, boolean> = {};
  const touchState = useRef({ moveX: 0, moveY: 0, lookX: 0, lookY: 0, shooting: false });
  const [currentWeapon, setCurrentWeapon] = useState<WeaponType>('G22');
  const currentWeaponRef = useRef<WeaponType>('G22');
  const [ammo, setAmmo] = useState(20);
  const ammoRef = useRef(20);
  const [isReloading, setIsReloading] = useState(false);
  const isReloadingRef = useRef(false);
  const [isLocked, setIsLocked] = useState(false);
  const lastShotTimeRef = useRef(0);
  const lastStepTimeRef = useRef(0);
  const weaponGroupRef = useRef<THREE.Group | null>(null);
  const muzzleFlashRef = useRef<THREE.PointLight | null>(null);
  const verticalVelocityRef = useRef(0);
  const isGroundedRef = useRef(true);
  const projectilesRef = useRef<{ mesh: THREE.Mesh, velocity: THREE.Vector3, life: number }[]>([]);
  
  // Graphics Settings state
  const [quality, setQuality] = useState<'low' | 'high'>(() => {
    return (localStorage.getItem('graphics_quality') as any) || 'high';
  });

  useEffect(() => {
    if (!containerRef.current) return;

    // --- Scene Setup ---
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 1.6, 5);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ 
      antialias: false,
      precision: 'mediump',
      powerPreference: 'high-performance'
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio * 0.6); // Pixelated look
    renderer.shadowMap.enabled = quality === 'high';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ReinhardToneMapping;
    renderer.toneMappingExposure = 1.3;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050508); // Dark Space/Night
    scene.fog = new THREE.Fog(0x050508, 10, 150);
    sceneRef.current = scene;

    // --- Lighting ---
    const ambientLight = new THREE.AmbientLight(0x4444ff, 0.3); // Blue-ish night ambiance
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xffaa00, 1.2); // Warm key light
    sunLight.position.set(100, 150, 100);
    sunLight.castShadow = quality === 'high';
    if (quality === 'high') {
      sunLight.shadow.mapSize.width = 2048;
      sunLight.shadow.mapSize.height = 2048;
      sunLight.shadow.camera.left = -100;
      sunLight.shadow.camera.right = 100;
      sunLight.shadow.camera.top = 100;
      sunLight.shadow.camera.bottom = -100;
    }
    scene.add(sunLight);

    // --- Sandstone Map Layout (Dust Style) ---
    const sandstoneMat = new THREE.MeshStandardMaterial({ color: 0xe3d4b6, roughness: 0.8 }); // Primary Sandstone
    const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x8b7d6b, roughness: 0.9 }); // Darker stone/trim
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.7 }); // Wooden crates
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.5 });

    const createProp = (x: number, y: number, z: number, w: number, h: number, d: number, mat = sandstoneMat) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, h/2 + y, z);
      mesh.castShadow = quality === 'high';
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    };

    // Ground
    const groundGeo = new THREE.PlaneGeometry(600, 600);
    const groundMat = new THREE.MeshLambertMaterial({ color: 0xc2a47c }); 
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Map Boundaries - High Reinforced Walls
    createProp(0, 0, -150, 300, 40, 10, darkStoneMat);
    createProp(0, 0, 150, 300, 40, 10, darkStoneMat);
    createProp(-150, 0, 0, 10, 40, 300, darkStoneMat);
    createProp(150, 0, 0, 10, 40, 300, darkStoneMat);

    // Complex Hub Structures
    // Mid Main Building
    createProp(0, 0, 0, 30, 20, 30);
    createProp(0, 20, 0, 35, 1, 35, trimMat); // Large overhang
    // Columns
    for(let i=0; i<4; i++) {
       const ang = i * Math.PI/2 + Math.PI/4;
       createProp(Math.cos(ang)*22, 0, Math.sin(ang)*22, 3, 20, 3);
    }

    // A SITE - The Fortress
    createProp(90, 0, -90, 60, 5, 60, darkStoneMat);
    createProp(90, 5, -90, 20, 15, 20, sandstoneMat);
    createProp(90, 20, -90, 25, 1, 25, trimMat);

    // B SITE - The Silo
    createProp(-90, 0, -90, 50, 2, 50, darkStoneMat);
    const silo = new THREE.CylinderGeometry(15, 15, 25, 16);
    const siloMesh = new THREE.Mesh(silo, sandstoneMat);
    siloMesh.position.set(-90, 12, -90);
    siloMesh.castShadow = true;
    scene.add(siloMesh);

    // Dense Crate Piles
    for (let i = 0; i < 30; i++) {
      const rx = (Math.random() - 0.5) * 260;
      const rz = (Math.random() - 0.5) * 260;
      if (Math.abs(rx) > 40 || Math.abs(rz) > 40) {
        const size = 3;
        const count = Math.floor(Math.random() * 4) + 1;
        for(let j=0; j<count; j++) {
           createProp(rx + (Math.random()-0.5)*0.5, j*size, rz + (Math.random()-0.5)*0.5, size, size, size, crateMat);
        }
      }
    }

    // Helper for Name Tags
    function createNameTag(name: string, color: string) {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      if (!context) return new THREE.Sprite();

      canvas.width = 256;
      canvas.height = 64;
      context.fillStyle = 'rgba(0, 0, 0, 0.5)';
      context.fillRect(0, 0, 256, 64);
      context.font = 'Bold 32px Arial';
      context.textAlign = 'center';
      context.fillStyle = color;
      context.fillText(name, 128, 44);

      const texture = new THREE.CanvasTexture(canvas);
      const spriteMaterial = new THREE.SpriteMaterial({ map: texture, transparent: true });
      const sprite = new THREE.Sprite(spriteMaterial);
      sprite.scale.set(1.5, 0.375, 1);
      sprite.position.y = 1.0;
      return sprite;
    }

    // --- Weapon View Model ---
    const weaponGroup = new THREE.Group();
    const weaponLight = new THREE.PointLight(0xffffff, 1, 2);
    weaponLight.position.set(0.2, 0.2, 0.2);
    weaponGroup.add(weaponLight);
    
    const muzzleFlash = new THREE.PointLight(0xffaa00, 0, 5);
    muzzleFlash.position.set(0.4, -0.4, -1.2);
    weaponGroup.add(muzzleFlash);
    muzzleFlashRef.current = muzzleFlash;

    const weaponAmbient = new THREE.AmbientLight(0xffffff, 0.5);
    weaponGroup.add(weaponAmbient);

    camera.add(weaponGroup);
    weaponGroupRef.current = weaponGroup;
    scene.add(camera);

    const updateWeaponMesh = (type: WeaponType) => {
      // Remove existing mesh
      const existing = weaponGroup.children.find(c => c.name === 'weapon-mesh');
      if (existing) weaponGroup.remove(existing);
      
      const stats = WEAPONS[type];
      let meshGroup = new THREE.Group();
      meshGroup.name = 'weapon-mesh';
      
      const metalMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.9, roughness: 0.1 });
      const tacticalMat = new THREE.MeshStandardMaterial({ color: 0x050505 });
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a3728, roughness: 0.8 });
      const accentMat = new THREE.MeshStandardMaterial({ color: 0x333333 });

      if (type === 'KNIFE') {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.45, 0.08), metalMat);
        blade.position.z = -0.18;
        const glow = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.3, 0.02), new THREE.MeshStandardMaterial({ color: 0x00ff00, emissive: 0x00ff00 }));
        glow.position.z = -0.18;
        const serrations = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.02), metalMat);
        serrations.position.set(0, 0.1, -0.2);
        const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.08), metalMat);
        crossguard.position.z = 0.05;
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.06), tacticalMat);
        handle.rotation.x = Math.PI / 2;
        handle.position.z = 0.18;
        meshGroup.add(blade, glow, serrations, crossguard, handle);
      } else if (type === 'G22') {
        const slide = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.45), metalMat);
        const core = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.1), new THREE.MeshStandardMaterial({ color: 0x00ffff, emissive: 0x00ffff }));
        core.position.set(0, 0, 0);
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.15), metalMat);
        barrel.rotation.x = Math.PI/2;
        barrel.position.z = -0.25;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.2, 0.18), tacticalMat);
        frame.position.set(0, -0.12, 0.18);
        frame.rotation.x = -0.25;
        const laser = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.1), tacticalMat);
        laser.position.set(0, -0.06, -0.15);
        const laserDot = new THREE.Mesh(new THREE.CircleGeometry(0.01, 8), new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000 }));
        laserDot.position.z = -0.051;
        laser.add(laserDot);
        meshGroup.add(slide, core, frame, barrel, laser);
      } else if (type === 'AK47') {
        const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.7), metalMat);
        const woodGrip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.15, 0.4), woodMat);
        woodGrip.position.set(0, -0.05, -0.35);
        
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.8), metalMat);
        barrel.rotation.x = Math.PI/2;
        barrel.position.set(0, 0.04, -0.75);
        
        const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1), metalMat);
        muzzle.rotation.x = Math.PI/2;
        muzzle.position.set(0, 0.04, -1.15);

        const stock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.25, 0.5), woodMat);
        stock.position.z = 0.6;
        
        const mag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.25), tacticalMat);
        mag.position.set(0, -0.35, -0.1);
        mag.rotation.x = 0.4;
        
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.4), metalMat);
        rail.position.y = 0.1;
        const sights = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.02), metalMat);
        sights.position.set(0, 0.12, -0.2);

        meshGroup.add(receiver, woodGrip, barrel, muzzle, stock, mag, rail, sights);
      } else { // M4A4
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.85), tacticalMat);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.8), accentMat);
        rail.position.y = 0.1;
        
        const holo = new THREE.Group();
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.2), metalMat);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.01), new THREE.MeshStandardMaterial({ color: 0x00ffff, transparent: true, opacity: 0.5 }));
        glass.position.set(0, 0.06, -0.08);
        holo.add(base, glass);
        holo.position.set(0, 0.15, 0.1);
        
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.6), metalMat);
        barrel.rotation.x = Math.PI/2;
        barrel.position.z = -0.7;
        
        const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.15, 0.5), tacticalMat);
        handguard.position.set(0, -0.02, -0.35);

        const stock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.45), tacticalMat);
        stock.position.z = 0.65;
        
        const mag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.15), tacticalMat);
        mag.position.set(0, -0.25, 0);

        meshGroup.add(body, rail, holo, barrel, handguard, stock, mag);
      }
      
      meshGroup.position.set(0.4, -0.5, -0.8);
      weaponGroup.add(meshGroup);
    };

    updateWeaponMesh('G22');

    // --- Multi-Weapon Logic ---
    const changeWeapon = (type: WeaponType) => {
      if (isReloadingRef.current) return;
      setCurrentWeapon(type);
      currentWeaponRef.current = type;
      const stats = WEAPONS[type];
      setAmmo(stats.ammoMax);
      ammoRef.current = stats.ammoMax;
      onAmmoChange(stats.ammoMax);
      onWeaponChange(type);
      updateWeaponMesh(type);
      
      if (socketRef.current) {
        socketRef.current.emit('changeWeapon', { weapon: type, ammo: stats.ammoMax });
      }
    };

    const reload = () => {
      const stats = WEAPONS[currentWeaponRef.current];
      if (stats.type === 'knife' || ammoRef.current === stats.ammoMax || isReloadingRef.current) return;

      setIsReloading(true);
      isReloadingRef.current = true;
      
      // Animate weapon down
      if (weaponGroupRef.current) {
        weaponGroupRef.current.rotation.x = 0.5;
      }

      setTimeout(() => {
        setIsReloading(false);
        isReloadingRef.current = false;
        ammoRef.current = stats.ammoMax;
        setAmmo(stats.ammoMax);
        onAmmoChange(stats.ammoMax);
        soundService.playReload();
        if (weaponGroupRef.current) {
          weaponGroupRef.current.rotation.x = 0;
        }
      }, 1500); // 1.5s reload time
    };

    // --- Controls ---
    const controls = new PointerLockControls(camera, document.body);
    controlsRef.current = controls;

    const onLock = () => setIsLocked(true);
    const onUnlock = () => setIsLocked(false);
    controls.addEventListener('lock', onLock);
    controls.addEventListener('unlock', onUnlock);

    // Update handleClick to use latest hp
    const handleClick = () => {
      if (!controls.isLocked && hp > 0) {
        controls.lock();
      }
    };
    document.addEventListener('mousedown', handleClick);

    // --- Movement Logic ---
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => { 
      keys[e.code] = true; 
      if (e.code === 'Digit1') changeWeapon('AK47');
      if (e.code === 'Digit2') changeWeapon('G22');
      if (e.code === 'Digit3') changeWeapon('KNIFE');
      if (e.code === 'KeyR') reload();
      if (e.code === 'Space' && isGroundedRef.current) {
        verticalVelocityRef.current = 0.15;
        isGroundedRef.current = false;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => { keys[e.code] = false; };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // --- Socket Setup ---
    const socket = io();
    socketRef.current = socket;

    socket.on('init', ({ players, bots }: { players: Record<string, PlayerData>, bots: Record<string, BotData> }) => {
      Object.values(players).forEach(p => {
        if (p.id !== socket.id) createPlayerMesh(p);
      });
      Object.values(bots).forEach(b => createBotMesh(b));
      
      socket.emit('join', {
        name: playerName,
        team: team,
        position: camera.position,
        rotation: { x: camera.rotation.x, y: camera.rotation.y },
        currentWeapon: 'G22',
        ammo: 20
      });
    });

    socket.on('playerJoined', (data: PlayerData) => {
      if (data.id !== socket.id) createPlayerMesh(data);
    });

    socket.on('playerMoved', (data: { id: string, position: any, rotation: any }) => {
      const p = playersRef.current.get(data.id);
      if (p) {
        p.position.set(data.position.x, data.position.y - 1.6, data.position.z);
        p.rotation.y = data.rotation.y;
        const head = p.getObjectByName('head');
        if (head && data.rotation.x !== undefined) head.rotation.x = data.rotation.x;
      }
    });

    socket.on('playerChangedWeapon', (data: { id: string, weapon: WeaponType }) => {
        const p = playersRef.current.get(data.id);
        if (p) updateRemoteWeapon(p, data.weapon);
    });

    socket.on('playerShot', (data: { id: string, origin?: any, direction?: any }) => {
      const p = playersRef.current.get(data.id);
      if (p) {
        triggerRemoteMuzzleFlash(p);
        if (data.origin && data.direction) {
          createProjectile(new THREE.Vector3(data.origin.x, data.origin.y, data.origin.z), 
                           new THREE.Vector3(data.direction.x, data.direction.y, data.direction.z));
        }
      }
    });

    socket.on('botMoved', (data: { id: string, position: any, rotation: any }) => {
      const b = botsRef.current.get(data.id);
      if (b) {
        b.position.set(data.position.x, 0.5, data.position.z);
        b.rotation.y = data.rotation.y;
      }
    });

    function triggerRemoteMuzzleFlash(entity: THREE.Group) {
      const flash = entity.getObjectByName('remoteMuzzleFlash') as THREE.PointLight;
      if (flash) {
        flash.intensity = 15;
        setTimeout(() => { if (flash) flash.intensity = 0; }, 40);
      }
    }

    function createProjectile(startPos: THREE.Vector3, direction: THREE.Vector3) {
      const geo = new THREE.SphereGeometry(0.05, 8, 8);
      const mat = new THREE.MeshBasicMaterial({ color: 0xffff00 });
      const bullet = new THREE.Mesh(geo, mat);
      bullet.position.copy(startPos);
      scene.add(bullet);
      
      projectilesRef.current.push({
        mesh: bullet,
        velocity: direction.clone().multiplyScalar(2.5),
        life: 100
      });
    }

    socket.on('playerLeft', (id: string) => {
      const p = playersRef.current.get(id);
      if (p) {
        scene.remove(p);
        playersRef.current.delete(id);
      }
      const b = botsRef.current.get(id);
      if (b) {
        scene.remove(b);
        botsRef.current.delete(id);
      }
    });

    socket.on('playerHit', (data: { id: string, hp: number, isBot: boolean }) => {
      if (!data.isBot && data.id === socket.id) {
        onHPChange(data.hp);
      }
    });

    socket.on('botShot', (data: { id: string, targetId: string, origin?: any, direction?: any }) => {
       const bot = botsRef.current.get(data.id);
       if (bot) {
         triggerRemoteMuzzleFlash(bot);
         if (data.origin && data.direction) {
           createProjectile(new THREE.Vector3(data.origin.x, data.origin.y, data.origin.z), 
                            new THREE.Vector3(data.direction.x, data.direction.y, data.direction.z));
         }
       }
       if (bot && cameraRef.current) {
         const dist = bot.position.distanceTo(cameraRef.current.position);
         const vol = Math.max(0, 1 - dist / 50) * 0.3;
         if (vol > 0.01) soundService.playShot(vol);
       }
    });

    socket.on('eliminated', (data: { id: string, isBot: boolean, killerId: string, killerName: string, victimName: string, killerTeam: string, victimTeam: string }) => {
      onKill(data);
      soundService.playDeath();

      if (!data.isBot && data.id === socket.id) {
        onHPChange(0);
        onEliminated();
        controls.unlock();
      }
      
      const mesh = data.isBot ? botsRef.current.get(data.id) : playersRef.current.get(data.id);
      if (mesh) {
        mesh.userData.isDead = true;
        mesh.rotation.z = Math.PI / 2;
        mesh.position.y = mesh.position.y - 0.5;
        setTimeout(() => { if (mesh) mesh.visible = false; }, 4000);
      }
    });

    socket.on('respawn', (data: { id: string, position: any, isBot: boolean }) => {
      if (!data.isBot && data.id === socket.id) {
        camera.position.set(data.position.x, 1.6, data.position.z);
        onHPChange(100);
        setIsLocked(true); 
        controls.lock();
        
        setAmmo(WEAPONS[currentWeaponRef.current].ammoMax);
        ammoRef.current = WEAPONS[currentWeaponRef.current].ammoMax;
      }
      const mesh = data.isBot ? botsRef.current.get(data.id) : playersRef.current.get(data.id);
      if (mesh) {
        mesh.visible = true;
        mesh.userData.isDead = false;
        mesh.rotation.z = 0;
        mesh.position.set(data.position.x, data.isBot ? 0.5 : 0, data.position.z);
      }
    });

    // Helper to create a limb (upper and lower)
    function createLimb(height: number, width: number, material: any, name: string) {
      const group = new THREE.Group();
      group.name = name;
      const upper = new THREE.Mesh(new THREE.BoxGeometry(width, height * 0.5, width), material);
      upper.position.y = -height * 0.25;
      const lower = new THREE.Mesh(new THREE.BoxGeometry(width * 0.9, height * 0.5, width * 0.9), material);
      lower.position.y = -height * 0.75;
      group.add(upper, lower);
      return group;
    }

    function createPlayerMesh(data: PlayerData) {
      const group = new THREE.Group();
      group.userData = { 
        lastPos: new THREE.Vector3(data.position.x, data.position.y, data.position.z),
        team: data.team,
        isDead: false,
        currentWeapon: data.currentWeapon || 'G22'
      };
      
      const isCT = data.team === 'counter-terrorist';
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xffdbac });
      const clothesMat = new THREE.MeshStandardMaterial({ 
        color: isCT ? 0x2b3d4f : 0x7a6b5d, // Blue Camo vs Tan/Earth
        roughness: 0.9 
      });
      const tacticalMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
      const metalMat = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.8 });

      // Torso
      const torso = new THREE.Group();
      const lowerTorso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.35, 0.2), clothesMat);
      lowerTorso.position.y = 0.85;
      const upperTorso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.28), clothesMat);
      upperTorso.position.y = 1.25;
      torso.add(lowerTorso, upperTorso);
      group.add(torso);

      // Gear Differentiation
      if (isCT) {
        // Heavy Tactical Vest
        const vest = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.32), tacticalMat);
        vest.position.y = 1.25;
        group.add(vest);
        
        // Pouches
        const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.15, 0.05), tacticalMat);
        pouch.position.set(0.15, 1.1, 0.15);
        group.add(pouch);
        const pouch2 = pouch.clone();
        pouch2.position.set(-0.15, 1.1, 0.15);
        group.add(pouch2);
      } else {
        // Bandolier
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.05), tacticalMat);
        strap.rotation.z = 0.5;
        strap.position.set(0, 1.25, 0.15);
        group.add(strap);
      }

      // Arms
      const leftArm = createLimb(0.65, 0.14, clothesMat, 'leftArm');
      leftArm.position.set(-0.4, 1.45, 0);
      group.add(leftArm);
      
      const rightArm = createLimb(0.65, 0.14, clothesMat, 'rightArm');
      rightArm.position.set(0.4, 1.45, 0);
      group.add(rightArm);

      // Weapon Attachment Point on Right Arm
      const weaponPivot = new THREE.Group();
      weaponPivot.name = 'remoteWeaponPivot';
      weaponPivot.position.y = -0.55; // End of arm
      rightArm.add(weaponPivot);
      
      // Legs
      const leftLeg = createLimb(0.8, 0.2, clothesMat, 'leftLeg');
      leftLeg.position.set(-0.18, 0.75, 0);
      group.add(leftLeg);
      
      const rightLeg = createLimb(0.8, 0.2, clothesMat, 'rightLeg');
      rightLeg.position.set(0.18, 0.75, 0);
      group.add(rightLeg);

      // Head / Helmet
      const headGroup = new THREE.Group();
      headGroup.name = 'head';
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), skinMat);
      skull.position.y = 1.6;
      headGroup.add(skull);
      
      if (isCT) {
        // Advanced Helmet with Goggles
        const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.3), darkStoneMat);
        helmet.position.set(0, 1.68, 0);
        headGroup.add(helmet);
        
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.12), new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 1 }));
        visor.position.set(0, 1.63, 0.14);
        headGroup.add(visor);
      } else {
        // Bandana / Face Mask
        const bandana = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), new THREE.MeshStandardMaterial({ color: 0x4a1111 }));
        bandana.position.set(0, 1.66, 0);
        headGroup.add(bandana);
        
        const mask = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0x333333 }));
        mask.position.set(0, 1.55, 0.1);
        headGroup.add(mask);
      }
      
      group.add(headGroup);

      // Team Light
      const teamLight = new THREE.PointLight(isCT ? 0x3b82f6 : 0xef4444, 0.8, 4);
      teamLight.position.y = 1.2;
      group.add(teamLight);

      // Name Tag
      const tag = createNameTag(data.name, isCT ? '#3b82f6' : '#ef4444');
      tag.position.y = 2.2;
      group.add(tag);
      
      group.position.set(data.position.x, data.position.y - 1.6, data.position.z);
      scene.add(group);
      playersRef.current.set(data.id, group);

      updateRemoteWeapon(group, data.currentWeapon || 'G22');
    }

    function createBotMesh(data: BotData) {
      const group = new THREE.Group();
      group.userData = { 
        lastPos: new THREE.Vector3(data.position.x, data.position.y, data.position.z),
        team: data.team,
        isDead: false,
        currentWeapon: 'AK47' // Bots usually have rifles
      };
      const botClothesMat = new THREE.MeshStandardMaterial({ color: data.team === 'terrorist' ? 0x662222 : 0x222266 });
      const chromeMat = new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 1, roughness: 0.1 });
      const lightMat = new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000 });

      // Body
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.3), botClothesMat);
      body.position.y = 1.1;
      group.add(body);
      
      const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.1), chromeMat);
      chestPlate.position.set(0, 1.3, 0.15);
      group.add(chestPlate);

      const leftArm = createLimb(0.65, 0.15, botClothesMat, 'leftArm');
      leftArm.position.set(-0.4, 1.45, 0);
      group.add(leftArm);
      
      const rightArm = createLimb(0.65, 0.15, botClothesMat, 'rightArm');
      rightArm.position.set(0.4, 1.45, 0);
      group.add(rightArm);

      const weaponPivot = new THREE.Group();
      weaponPivot.name = 'remoteWeaponPivot';
      weaponPivot.position.y = -0.55;
      rightArm.add(weaponPivot);

      const leftLeg = createLimb(0.75, 0.22, botClothesMat, 'leftLeg');
      leftLeg.position.set(-0.2, 0.75, 0);
      group.add(leftLeg);
      
      const rightLeg = createLimb(0.75, 0.22, botClothesMat, 'rightLeg');
      rightLeg.position.set(0.2, 0.75, 0);
      group.add(rightLeg);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), chromeMat);
      head.position.y = 1.6;
      group.add(head);

      const scanEye = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.04, 0.1), lightMat);
      scanEye.position.set(0, 1.62, 0.16);
      group.add(scanEye);

      const botLight = new THREE.PointLight(data.team === 'terrorist' ? 0xef4444 : 0x3b82f6, 0.8, 4);
      botLight.position.y = 1.2;
      group.add(botLight);

      const tag = createNameTag(data.name || "BOT UNIT", data.team === 'terrorist' ? '#ef4444' : '#3b82f6');
      tag.position.y = 2.2;
      group.add(tag);
      
      group.position.set(data.position.x, 0.5, data.position.z);
      scene.add(group);
      botsRef.current.set(data.id, group);

      updateRemoteWeapon(group, 'AK47');
    }

    function updateRemoteWeapon(entity: THREE.Group, type: WeaponType) {
      const pivot = entity.getObjectByName('remoteWeaponPivot');
      if (!pivot) return;

      // Clear old weapon
      pivot.children.forEach(c => pivot.remove(c));

      const metalMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a3728 });
      const flashLight = new THREE.PointLight(0xffaa00, 0, 5);
      flashLight.name = 'remoteMuzzleFlash';
      flashLight.position.z = -0.5;
      pivot.add(flashLight);

      if (type === 'KNIFE') {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.08), metalMat);
        blade.position.z = -0.15;
        pivot.add(blade);
      } else if (type === 'G22') {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.3), metalMat);
        frame.position.z = -0.1;
        pivot.add(frame);
      } else {
        const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.7), metalMat);
        barrel.position.z = -0.3;
        pivot.add(barrel);
        if (type === 'AK47') {
          const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.3), woodMat);
          stock.position.z = 0.2;
          pivot.add(stock);
        }
      }
      
      entity.userData.currentWeapon = type;
    }


    function shoot() {
      if (isReloadingRef.current) return;
      const weaponStats = WEAPONS[currentWeaponRef.current];
      
      const dir = camera.getWorldDirection(new THREE.Vector3());
      const origin = camera.position.clone().add(dir.clone().multiplyScalar(0.5));
      createProjectile(origin, dir);

      if (socketRef.current) {
        socketRef.current.emit('shot', { origin, direction: dir });
      }

      // Ammo check
      if (weaponStats.type !== 'knife') {
        if (ammoRef.current <= 0) return;
        ammoRef.current -= 1;
        setAmmo(ammoRef.current);
        onAmmoChange(ammoRef.current);
        soundService.playShot();
      }

      // Muzzle Flash and Recoil Animation
      if (muzzleFlashRef.current) muzzleFlashRef.current.intensity = 15;
      if (weaponGroupRef.current) {
        weaponGroupRef.current.position.z += 0.12;
        weaponGroupRef.current.rotation.x -= 0.06;
      }
      setTimeout(() => {
        if (muzzleFlashRef.current) muzzleFlashRef.current.intensity = 0;
        if (weaponGroupRef.current) {
          weaponGroupRef.current.position.z = 0;
          weaponGroupRef.current.rotation.x = 0;
        }
      }, 40);

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      
      const flash = new THREE.PointLight(0xffaa44, 5, 2);
      flash.position.copy(camera.position).add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(0.5));
      scene.add(flash);
      setTimeout(() => scene.remove(flash), 50);

      const intersectableObjects: THREE.Object3D[] = [];
      playersRef.current.forEach(p => intersectableObjects.push(p));
      botsRef.current.forEach(b => intersectableObjects.push(b));

      const intersects = raycaster.intersectObjects(intersectableObjects, true);
      if (intersects.length > 0) {
        let hitTargetId: string | null = null;
        let isBot = false;
        const hitObject = intersects[0].object;
        let parent = hitObject.parent;
        while(parent && !(parent instanceof THREE.Group)) parent = parent.parent;

        if (parent) {
          playersRef.current.forEach((group, id) => { if (group === parent) hitTargetId = id; });
          botsRef.current.forEach((group, id) => { if (group === parent) { hitTargetId = id; isBot = true; } });
        }

        if (hitTargetId) {
          socket.emit('hit', { targetId: hitTargetId, damage: weaponStats.damage, isBot });
        }
      }

      socket.emit('shoot', {
        origin: camera.position,
        direction: camera.getWorldDirection(new THREE.Vector3())
      });
    }

    // --- Game Loop ---
    let lastUpdate = 0;
    const animate = (time: number) => {
      requestAnimationFrame(animate);
      
      if (controls.isLocked || isMobile) {
        // --- Movement ---
        const isCrouching = keys['ShiftLeft'];
        const isSprinting = keys['CapsLock']; // Or another key if Shift is crouch
        const velocity = isCrouching ? 0.07 : (isSprinting ? 0.22 : 0.14);
        const targetHeight = isCrouching ? 1.0 : 1.6;
        
        // Smoothly adjust camera height
        camera.position.y += (targetHeight - camera.position.y) * 0.15;

        const moveVector = new THREE.Vector3();
        
        if (keys['KeyW'] || keys['ArrowUp'] || touchState.current.moveY < -0.2) moveVector.z -= 1;
        if (keys['KeyS'] || keys['ArrowDown'] || touchState.current.moveY > 0.2) moveVector.z += 1;
        if (keys['KeyA'] || keys['ArrowLeft'] || touchState.current.moveX < -0.2) moveVector.x -= 1;
        if (keys['KeyD'] || keys['ArrowRight'] || touchState.current.moveX > 0.2) moveVector.x += 1;

        moveVector.normalize().multiplyScalar(velocity).applyQuaternion(camera.quaternion);
        // Ensure moveVector doesn't have vertical component from look direction
        const currentY = camera.position.y;
        moveVector.y = 0;
        camera.position.add(moveVector);
        camera.position.y = currentY;

        // Footsteps
        if (moveVector.lengthSq() > 0.001 && isGroundedRef.current && !isCrouching) {
          const stepInterval = isSprinting ? 250 : 350;
          if (time - lastStepTimeRef.current > stepInterval) {
            soundService.playFootstep();
            lastStepTimeRef.current = time;
          }
        }

        // Auto-fire / Mobile-fire
        const weaponStats = WEAPONS[currentWeaponRef.current];
        const canShoot = performance.now() - lastShotTimeRef.current > (weaponStats.rpm || 200);
        
        if (touchState.current.shooting && canShoot) {
          shoot();
          lastShotTimeRef.current = performance.now();
        }

        // --- Remote Entities Animation ---
        const animateEntity = (entity: THREE.Group, time: number) => {
          if (entity.userData.isDead) return;

          const lastPos = entity.userData.lastPos || entity.position.clone();
          const dist = entity.position.distanceTo(lastPos);
          entity.userData.lastPos = entity.position.clone();

          const isMoving = dist > 0.01;
          const swingSpeed = 12;
          const swingAmount = 0.6;

          const leftLeg = entity.getObjectByName('leftLeg');
          const rightLeg = entity.getObjectByName('rightLeg');
          const leftArm = entity.getObjectByName('leftArm');
          const rightArm = entity.getObjectByName('rightArm');
          const head = entity.getObjectByName('head');

          if (isMoving) {
            const swing = Math.sin(time * 0.01 * swingSpeed) * swingAmount;
            if (leftLeg) leftLeg.rotation.x = swing;
            if (rightLeg) rightLeg.rotation.x = -swing;
            
            // Aiming pose for arms
            if (leftArm) leftArm.rotation.x = -1;
            if (rightArm) rightArm.rotation.x = -1.2;
          } else {
            if (leftLeg) leftLeg.rotation.x = 0;
            if (rightLeg) rightLeg.rotation.x = 0;
            
            // Relaxed aiming pose
            if (leftArm) leftArm.rotation.x = -0.8;
            if (rightArm) rightArm.rotation.x = -1.0;
          }

          // Heads move slightly
          if (head) {
             head.rotation.y = Math.sin(time * 0.001) * 0.1;
          }
        };

        playersRef.current.forEach(p => animateEntity(p, time));
        botsRef.current.forEach(b => animateEntity(b, time));

        // Send updates
        if (time - lastUpdate > 50) {
          socket.emit('move', {
            position: camera.position,
            rotation: { x: camera.rotation.x, y: camera.rotation.y }
          });
          lastUpdate = time;
        }
      }

      // --- Projectiles Update ---
      projectilesRef.current.forEach((proj, index) => {
        proj.mesh.position.add(proj.velocity);
        proj.life -= 1;
        if (proj.life <= 0) {
          scene.remove(proj.mesh);
          projectilesRef.current.splice(index, 1);
        }
      });

      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);

    // Continuous fire listener
    let fireInterval: any = null;
    const handleMouseDown = () => {
        if (!controls.isLocked) return;
        const weaponStats = WEAPONS[currentWeaponRef.current];
        if (weaponStats.fireRate > 0) {
            shoot();
            fireInterval = setInterval(() => {
                shoot();
            }, weaponStats.fireRate);
        } else {
            shoot();
        }
    };
    const handleMouseUp = () => {
        if (fireInterval) {
            clearInterval(fireInterval);
            fireInterval = null;
        }
    };
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);

    socket.on("reward", (data) => {
      const user = auth.currentUser;
      if (user) {
        updateUserCoins(user.uid, data.amount);
      }
    });

    socket.on("coinsUpdate", (amount: number) => {
      onCoinsChange(amount);
    });

    return () => {
      renderer.dispose();
      document.removeEventListener('mousedown', handleClick);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      socket.disconnect();
    };
  }, [playerName, team, hp]);

  return (
    <>
      {/* CRT / Retro Vignette Overlay */}
      <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.4)_100%)] shadow-[inset_0_0_100px_rgba(0,0,0,0.8)]" />
        <div className="absolute inset-0 scanline opacity-10" />
      </div>

      <div ref={containerRef} className="w-full h-full bg-black relative">
        {/* Custom HUD Elements can go here if needed per component */}
      </div>
       {/* Crosshair */}
       <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-40">
          <div className="relative w-6 h-6 md:w-8 md:h-8 flex items-center justify-center">
             <div className="absolute w-[1px] h-2 bg-brand-accent top-0" />
             <div className="absolute w-[1px] h-2 bg-brand-accent bottom-0" />
             <div className="absolute w-2 h-[1px] bg-brand-accent left-0" />
             <div className="absolute w-2 h-[1px] bg-brand-accent right-0" />
             <div className="w-[2px] h-[2px] bg-brand-accent rounded-full" />
          </div>
       </div>

       {isMobile && !isLocked && hp > 0 && (
         <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 pointer-events-auto">
            <button 
              onClick={() => {
                if (hp > 0) {
                  setIsLocked(true);
                  if (containerRef.current?.requestPointerLock) {
                    containerRef.current.requestPointerLock();
                  }
                }
              }}
              className="bg-brand-accent text-black px-10 py-5 rounded-2xl font-black uppercase italic tracking-tighter shadow-[0_0_50px_rgba(255,165,0,0.3)] animate-pulse active:scale-95 transition-transform"
            >
              Start Operation
            </button>
         </div>
       )}

       {isMobile && isLocked && (
         <>
           {/* Crouch Button (Mobile) */}
           <div 
             className="absolute bottom-56 left-12 w-20 h-20 bg-white/10 backdrop-blur-md rounded-xl border border-white/20 pointer-events-auto touch-none z-[100] flex items-center justify-center text-white/80 font-black text-[10px] uppercase tracking-tighter"
             onTouchStart={() => { (keys as any)['ShiftLeft'] = true; }}
             onTouchEnd={() => { (keys as any)['ShiftLeft'] = false; }}
           >
             Crouch
           </div>

           {/* Joystick Area */}
           <div 
             className="absolute bottom-12 left-12 w-40 h-40 bg-white/5 backdrop-blur-md rounded-full border-2 border-white/10 touch-none pointer-events-auto z-[100]"
             onTouchMove={(e) => {
               const touch = e.touches[0];
               const rect = e.currentTarget.getBoundingClientRect();
               const centerX = rect.left + rect.width / 2;
               const centerY = rect.top + rect.height / 2;
               const dx = touch.clientX - centerX;
               const dy = touch.clientY - centerY;
               const maxDist = 60;
               const dist = Math.min(Math.sqrt(dx*dx + dy*dy), maxDist);
               const angle = Math.atan2(dy, dx);
               touchState.current.moveX = (Math.cos(angle) * dist) / maxDist;
               touchState.current.moveY = (Math.sin(angle) * dist) / maxDist;
             }}
             onTouchEnd={() => {
               touchState.current.moveX = 0;
               touchState.current.moveY = 0;
             }}
           >
             <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 bg-white/20 rounded-full border border-white/20" />
             <motion.div 
               animate={{ x: touchState.current.moveX * 40, y: touchState.current.moveY * 40 }}
               className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-white rounded-full shadow-2xl"
             />
           </div>

           {/* Fire Button */}
           <div 
             className="absolute bottom-12 right-12 w-28 h-28 bg-red-600/20 backdrop-blur-md rounded-full border-4 border-red-600/40 pointer-events-auto touch-none z-[100] flex items-center justify-center p-2"
             onTouchStart={() => { touchState.current.shooting = true; }}
             onTouchEnd={() => { touchState.current.shooting = false; }}
           >
             <div className="w-full h-full bg-red-600 rounded-full flex items-center justify-center text-white shadow-[0_0_30px_rgba(220,38,38,0.5)]">
                <Target size={32} />
             </div>
           </div>

           {/* Touch Look Area */}
           <div 
             className="absolute inset-0 z-[90] pointer-events-auto touch-none"
             onTouchMove={(e) => {
                if (e.touches.length > 0) {
                  const touch = e.touches[e.touches.length - 1]; // Use last touch for looking
                  if (touch.clientX > window.innerWidth / 2) {
                    // Logic implemented in animation frame for look if we had delta
                    // For now, let's use the touch movement directly to rotate camera
                    const lastX = (window as any)._lastTouchX || touch.clientX;
                    const lastY = (window as any)._lastTouchY || touch.clientY;
                    const dx = touch.clientX - lastX;
                    const dy = touch.clientY - lastY;
                    
                    cameraRef.current!.rotation.y -= dx * 0.005;
                    cameraRef.current!.rotation.x -= dy * 0.005;
                    cameraRef.current!.rotation.x = Math.max(-Math.PI/2, Math.min(Math.PI/2, cameraRef.current!.rotation.x));
                    
                    (window as any)._lastTouchX = touch.clientX;
                    (window as any)._lastTouchY = touch.clientY;
                  }
                }
             }}
             onTouchStart={(e) => {
                const touch = e.touches[e.touches.length - 1];
                (window as any)._lastTouchX = touch.clientX;
                (window as any)._lastTouchY = touch.clientY;
             }}
           />
         </>
       )}

       {!isLocked && hp > 0 && !isMobile && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-md z-50">
          <div className="bg-brand-surface border border-white/5 p-10 rounded-2xl text-white text-center tactical-clip shadow-2xl">
            <h2 className="text-4xl font-black mb-6 uppercase italic tracking-tighter font-display">Neural Connection Lost</h2>
            <p className="text-brand-text-dim text-sm mb-10 tracking-[0.2em] font-bold">CLICK TO RESYNC MODIFIED OPERATOR</p>
            <div className="grid grid-cols-2 gap-4 text-[10px] items-center justify-center font-black uppercase tracking-widest">
               <div className="p-3 border border-white/5 bg-white/5 rounded">WASD / ARROWS - Move/Run</div>
               <div className="p-3 border border-white/5 bg-white/5 rounded">SPACE - Jump</div>
               <div className="p-3 border border-white/5 bg-white/5 rounded">SHIFT - Crouch</div>
               <div className="p-3 border border-white/5 bg-white/5 rounded">R - Reload Ammo</div>
               <div className="p-3 border border-white/5 bg-white/5 rounded">1 / 2 / 3 - Weapons</div>
               <div className="p-3 border border-white/5 bg-white/5 rounded col-span-2">Enter - Toggle Chat</div>
               <div className="p-3 border border-white/5 bg-white/5 rounded col-span-2">Mouse - Look / Shoot</div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
