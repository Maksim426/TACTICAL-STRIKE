import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import path from "path";

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
    },
  });

  const PORT = 3000;

  // Game state
  const SPAWN_CT = { x: 100, z: 100 };
  const SPAWN_T = { x: -100, z: -100 };

  const getSpawn = (team: string) => {
    const base = team === 'counter-terrorist' ? SPAWN_CT : SPAWN_T;
    return {
      x: base.x + (Math.random() - 0.5) * 10,
      y: 0.5,
      z: base.z + (Math.random() - 0.5) * 10
    };
  };

  const players: Record<string, any> = {};
  const bots: Record<string, any> = {};
  
  // Initialize more bots
  for (let i = 0; i < 15; i++) {
    const id = `bot_${i}`;
    const team = i % 2 === 0 ? 'counter-terrorist' : 'terrorist';
    bots[id] = {
      id,
      position: getSpawn(team),
      rotation: { y: Math.random() * Math.PI * 2 },
      team,
      hp: 100,
      isBot: true,
      name: `BOT ${i + 1}`,
      targetRotation: Math.random() * Math.PI * 2,
      lastWanderTime: Date.now(),
      strafeDir: Math.random() > 0.5 ? 1 : -1,
      lastStrafeSwitch: Date.now(),
      targetId: null,
      lastHitBy: null,
      lastHitTime: 0,
      state: 'wander' // wander, engage, retreat
    };
  }

  // Cover points based on map layout
  const coverPoints = [
    { x: 35, z: 35 }, { x: -35, z: 35 }, { x: 35, z: -35 }, { x: -35, z: -35 },
    { x: 90, z: -90 }, { x: -90, z: -90 }, { x: 0, z: 50 }, { x: 0, z: -50 },
    { x: 50, z: 0 }, { x: -50, z: 0 }
  ];

  io.on("connection", (socket) => {
    console.log("Player connected:", socket.id);

    // Send initial state
    socket.emit("init", {
      players,
      bots
    });

    socket.on("join", (data) => {
      const team = data.team || 'counter-terrorist';
      const spawn = getSpawn(team);
      players[socket.id] = {
        id: socket.id,
        position: { ...spawn, y: 1.6 },
        rotation: data.rotation || { x: 0, y: 0 },
        team: team,
        hp: 100,
        coins: 5000,
        name: data.name || `Player_${socket.id.substring(0, 4)}`,
        currentWeapon: data.currentWeapon || 'G22',
        ammo: data.ammo || 20
      };
      socket.emit("coinsUpdate", 5000); // Send initial coins
      socket.broadcast.emit("playerJoined", players[socket.id]);
    });

    socket.on("changeWeapon", (data) => {
      if (players[socket.id]) {
        players[socket.id].currentWeapon = data.weapon;
        players[socket.id].ammo = data.ammo;
        socket.broadcast.emit("playerChangedWeapon", {
          id: socket.id,
          weapon: data.weapon
        });
      }
    });

    socket.on("move", (data) => {
      if (players[socket.id]) {
        players[socket.id].position = data.position;
        players[socket.id].rotation = data.rotation;
        socket.broadcast.emit("playerMoved", {
          id: socket.id,
          position: data.position,
          rotation: data.rotation
        });
      }
    });

    socket.on("shoot", (data) => {
      // Hit detection could be server-side for security, but for a prototype 
      // we'll rely on client-side hit reporting or simple broadcast
      socket.broadcast.emit("playerShot", {
        id: socket.id,
        origin: data.origin,
        direction: data.direction
      });
    });

    socket.on("hit", (data) => {
      const { targetId, damage, isBot } = data;
      let target = isBot ? bots[targetId] : players[targetId];
      let killer = players[socket.id];
      
      if (target && killer) {
        target.hp -= damage;
        if (isBot) {
          target.lastHitBy = socket.id;
          target.lastHitTime = Date.now();
        }
        if (target.hp <= 0) {
          const oldTargetHp = target.hp + damage; // check if it was already dead
          if (oldTargetHp > 0) {
            target.hp = 0;
            io.emit("eliminated", { 
              id: targetId, 
              isBot, 
              killerId: socket.id, 
              killerName: killer.name,
              victimName: target.name,
              killerTeam: killer.team,
              victimTeam: target.team
            });
            
            // Reward killer
            const reward = isBot ? 100 : 300;
            killer.coins = (killer.coins || 0) + reward;
            socket.emit("reward", { amount: reward });
            socket.emit("coinsUpdate", killer.coins);
            
            // Respawn logic
            setTimeout(() => {
              if (target) {
                target.hp = 100;
                const rx = Math.random() * 80 - 40;
                const rz = Math.random() * 80 - 40;
                target.position = { x: rx, y: isBot ? 0.5 : 1.6, z: rz };
                io.emit("respawn", { id: targetId, position: target.position, isBot });
              }
            }, 5000);
          }
        } else {
          io.emit("playerHit", { id: targetId, hp: target.hp, isBot });
        }
      }
    });

    socket.on("disconnect", () => {
      console.log("Player disconnected:", socket.id);
      delete players[socket.id];
      io.emit("playerLeft", socket.id);
    });
  });

  // Bot Logic (Advanced: Move, Aim, Shoot)
  setInterval(() => {
    Object.values(bots).forEach((bot: any) => {
      if (bot.hp > 0) {
        // Find nearest opponent or react to attacker
        let nearestTarget: any = null;
        let minDist = 40; // Vision range

        // Priority target: the one who hit us recently
        if (bot.lastHitBy && Date.now() - bot.lastHitTime < 5000) {
          const attacker = players[bot.lastHitBy] || bots[bot.lastHitBy];
          if (attacker && attacker.hp > 0 && attacker.team !== bot.team) {
            const dx = attacker.position.x - bot.position.x;
            const dz = attacker.position.z - bot.position.z;
            minDist = Math.sqrt(dx * dx + dz * dz);
            nearestTarget = { ...attacker, isBot: !!attacker.isBot };
          }
        }

        if (!nearestTarget) {
          // Check players
          Object.values(players).forEach((player: any) => {
            if (player.hp > 0 && player.team !== bot.team) {
              const dx = player.position.x - bot.position.x;
              const dz = player.position.z - bot.position.z;
              const dist = Math.sqrt(dx * dx + dz * dz);
              if (dist < minDist) {
                minDist = dist;
                nearestTarget = { ...player, isBot: false };
              }
            }
          });

          // Check other bots
          Object.values(bots).forEach((otherBot: any) => {
            if (otherBot.id !== bot.id && otherBot.hp > 0 && otherBot.team !== bot.team) {
              const dx = otherBot.position.x - bot.position.x;
              const dz = otherBot.position.z - bot.position.z;
              const dist = Math.sqrt(dx * dx + dz * dz);
              if (dist < minDist) {
                minDist = dist;
                nearestTarget = { ...otherBot, isBot: true };
              }
            }
          });
        }

    // State machine
    if (bot.hp < 40 && bot.state !== 'recover') {
      bot.state = 'seekCover';
    } else if (nearestTarget && bot.state !== 'recover' && bot.state !== 'seekCover') {
      bot.state = 'engage';
    } else if (!nearestTarget && bot.state !== 'recover' && bot.state !== 'seekCover') {
      bot.state = 'wander';
    }

    if (bot.state === 'engage' && nearestTarget) {
      // Aim at target
      const dx = nearestTarget.position.x - bot.position.x;
      const dz = nearestTarget.position.z - bot.position.z;
      bot.rotation.y = Math.atan2(dx, dz);

      // In combat, check if we should seek cover even before 40HP if being suppressed
      if (bot.hp < 60 && Math.random() < 0.05) {
        bot.state = 'seekCover';
      }

      // Move towards target if too far, or strafe if in range
      if (minDist > 15) {
        bot.position.x += Math.sin(bot.rotation.y) * 0.22;
        bot.position.z += Math.cos(bot.rotation.y) * 0.22;
      } else {
        // Strafing logic
        if (Date.now() - bot.lastStrafeSwitch > 2000) {
          bot.strafeDir *= -1;
          bot.lastStrafeSwitch = Date.now();
        }
        const perpX = -dz / minDist;
        const perpZ = dx / minDist;
        bot.position.x += perpX * 0.18 * bot.strafeDir;
        bot.position.z += perpZ * 0.18 * bot.strafeDir;
        
        // Maintain distance
        if (minDist < 8) {
          bot.position.x -= Math.sin(bot.rotation.y) * 0.12;
          bot.position.z -= Math.cos(bot.rotation.y) * 0.12;
        }
      }

      // Shoot with dynamic accuracy based on distance
      const shotChance = minDist < 15 ? 0.4 : 0.2;
      if (minDist < 45 && Math.random() < shotChance) {
        const dir = {
          x: (nearestTarget.position.x - bot.position.x) / minDist,
          y: ( (nearestTarget.isBot ? 0.5 : 1.6) - 1.2 ) / minDist,
          z: (nearestTarget.position.z - bot.position.z) / minDist
        };
        const origin = { x: bot.position.x, y: 1.2, z: bot.position.z };

        io.emit("botShot", { 
          id: bot.id, 
          targetId: nearestTarget.id,
          origin,
          direction: dir
        });
        
        // Hit chance
        const hitProb = minDist < 12 ? 0.4 : 0.18;
        if (Math.random() < hitProb) {
          const damage = 20;
          const targetEntity = nearestTarget.isBot ? bots[nearestTarget.id] : players[nearestTarget.id];
          if (targetEntity) {
            targetEntity.hp -= damage;
            
            if (targetEntity.hp <= 0 && (targetEntity.hp + damage > 0)) {
              targetEntity.hp = 0;
              io.emit("eliminated", { 
                id: nearestTarget.id, 
                isBot: nearestTarget.isBot, 
                killerId: bot.id,
                killerName: bot.name,
                victimName: targetEntity.name,
                killerTeam: bot.team,
                victimTeam: targetEntity.team
              });

              // Respawn logic
              setTimeout(() => {
                if (targetEntity) {
                  targetEntity.hp = 100;
                  const spawn = getSpawn(targetEntity.team);
                  targetEntity.position = { ...spawn, y: nearestTarget.isBot ? 0.5 : 1.6 };
                  io.emit("respawn", { id: nearestTarget.id, position: targetEntity.position, isBot: nearestTarget.isBot });
                }
              }, 5000);
            } else if (targetEntity.hp > 0) {
              io.emit("playerHit", { id: nearestTarget.id, hp: targetEntity.hp, isBot: nearestTarget.isBot });
            }
          }
        }
      }
    } else if (bot.state === 'seekCover') {
       // Find nearest cover point that is ideally away from the target
       let bestCover = coverPoints[0];
       let bestScore = -Infinity;

       coverPoints.forEach(cp => {
         const distToBot = Math.sqrt(Math.pow(cp.x - bot.position.x, 2) + Math.pow(cp.z - bot.position.z, 2));
         let score = -distToBot; // Prefer closer points

         if (nearestTarget) {
            const distToTarget = Math.sqrt(Math.pow(cp.x - nearestTarget.position.x, 2) + Math.pow(cp.z - nearestTarget.position.z, 2));
            score += distToTarget * 0.5; // Also prefer points further from target
         }
         
         if (score > bestScore) {
           bestScore = score;
           bestCover = cp;
         }
       });
       
       const distToCover = Math.sqrt(Math.pow(bestCover.x - bot.position.x, 2) + Math.pow(bestCover.z - bot.position.z, 2));

       if (distToCover > 2) {
         const angle = Math.atan2(bestCover.x - bot.position.x, bestCover.z - bot.position.z);
         bot.rotation.y = angle;
         bot.position.x += Math.sin(angle) * 0.28;
         bot.position.z += Math.cos(angle) * 0.28;
       } else {
         bot.state = 'recover';
       }
    } else if (bot.state === 'recover') {
       // Heal while staying low
       bot.hp += 0.5;
       if (bot.hp >= 95) {
         bot.hp = 100;
         bot.state = 'wander';
       }
       // Occasionally look around
       if (Math.random() < 0.02) {
          bot.rotation.y += (Math.random() - 0.5) * 2;
       }
    } else {
           // Wander logic
           if (Date.now() - bot.lastWanderTime > 3000) {
              bot.targetRotation = Math.random() * Math.PI * 2;
              bot.lastWanderTime = Date.now();
           }
           // Smoothly rotate
           const rotDiff = bot.targetRotation - bot.rotation.y;
           bot.rotation.y += rotDiff * 0.05;
           
           // Move forward
           bot.position.x += Math.sin(bot.rotation.y) * 0.1;
           bot.position.z += Math.cos(bot.rotation.y) * 0.1;

           // Keep within bounds
           if (Math.abs(bot.position.x) > 140) bot.targetRotation = Math.PI - bot.targetRotation;
           if (Math.abs(bot.position.z) > 140) bot.targetRotation = -bot.targetRotation;
        }
        
        io.emit("botMoved", {
          id: bot.id,
          position: bot.position,
          rotation: bot.rotation
        });
      }
    });
  }, 100);

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
